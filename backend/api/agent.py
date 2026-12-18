# agent.py — AI agent API: suhbat (serverda saqlanadi), amallarni tasdiqlash, fayllar
import json
import re
from datetime import datetime, timedelta
from typing import Optional

import io

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from core.database import get_db
from core.dependencies import get_current_user
from models.agent import AgentConversation, AgentMessage, AgentPendingAction
from models.user import User
from services import agent_tools, gemini

router = APIRouter(prefix="/api/agent", tags=["Agent"])

HISTORY_FOR_MODEL = 24        # modelga yuboriladigan oxirgi xabarlar
HISTORY_FOR_UI = 200          # oynada ko'rsatiladigan oxirgi xabarlar
ACTION_TTL = timedelta(minutes=30)


class ChatIn(BaseModel):
    message: str
    lang: str = "uz"


class RenameIn(BaseModel):
    title: str


_stop_flags: dict = {}      # conversation_id -> True (foydalanuvchi to'xtatdi)


def _role(user: User) -> str:
    return str(getattr(user.role, "value", user.role)).lower()


def can_write(user: User) -> bool:
    return _role(user) in ("admin", "super_admin")


def active_conversation(db: Session, user: Optional[User] = None, tg_chat_id: Optional[str] = None,
                        create: bool = True) -> Optional[AgentConversation]:
    q = db.query(AgentConversation).filter(AgentConversation.is_active == True)
    q = q.filter(AgentConversation.user_id == user.id) if user else q.filter(AgentConversation.tg_chat_id == tg_chat_id)
    conv = q.order_by(AgentConversation.id.desc()).first()
    if conv is None and create:
        conv = AgentConversation(user_id=user.id if user else None, tg_chat_id=tg_chat_id)
        db.add(conv)
        db.commit()
        db.refresh(conv)
    return conv


def _msg_out(m: AgentMessage, actions_state: dict) -> dict:
    meta = json.loads(m.meta) if m.meta else {}
    for a in meta.get("actions", []):
        a["status"] = actions_state.get(a["id"], a.get("status"))
        a.pop("payload", None)
    return {"id": m.id, "role": m.role, "text": m.text,
            "created_at": m.created_at.isoformat() if m.created_at else None, **meta}


def _expire_old(db: Session):
    old = datetime.now() - ACTION_TTL
    (db.query(AgentPendingAction)
     .filter(AgentPendingAction.status == "pending", AgentPendingAction.created_at < old)
     .update({"status": "expired"}, synchronize_session=False))
    db.commit()


def conversation_payload(db: Session, conv: AgentConversation) -> dict:
    _expire_old(db)
    msgs = (db.query(AgentMessage).filter(AgentMessage.conversation_id == conv.id)
            .order_by(AgentMessage.id.desc()).limit(HISTORY_FOR_UI).all())[::-1]
    states = {a.id: a.status for a in db.query(AgentPendingAction)
              .filter(AgentPendingAction.conversation_id == conv.id).all()}
    results = {a.id: json.loads(a.result) if a.result else None for a in db.query(AgentPendingAction)
               .filter(AgentPendingAction.conversation_id == conv.id).all()}
    out = []
    for m in msgs:
        mo = _msg_out(m, states)
        for a in mo.get("actions", []):
            if results.get(a["id"]):
                a["result"] = results[a["id"]]
        out.append(mo)
    return {"conversation_id": conv.id, "created_at": conv.created_at.isoformat() if conv.created_at else None,
            "messages": out}


def history_for_model(db: Session, conv: AgentConversation) -> list:
    msgs = (db.query(AgentMessage).filter(AgentMessage.conversation_id == conv.id)
            .order_by(AgentMessage.id.desc()).limit(HISTORY_FOR_MODEL).all())[::-1]
    return [{"role": m.role, "text": m.text} for m in msgs]


def save_message(db: Session, conv: AgentConversation, role: str, text: str, meta: Optional[dict] = None) -> AgentMessage:
    m = AgentMessage(conversation_id=conv.id, role=role, text=text,
                     meta=json.dumps(meta, ensure_ascii=False, default=str) if meta else None)
    db.add(m)
    if role == "user" and not conv.title:
        conv.title = text[:80]
    conv.updated_at = datetime.now()
    db.commit()
    db.refresh(m)
    return m


# ── Endpointlar ──────────────────────────────────────────────────────────────
@router.get("/conversation")
def get_conversation(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    conv = active_conversation(db, user)
    return {**conversation_payload(db, conv), "can_write": can_write(user)}


@router.post("/conversation/new")
def new_conversation(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    cur = active_conversation(db, user, create=False)
    if cur and not db.query(AgentMessage).filter(AgentMessage.conversation_id == cur.id).first():
        return {**conversation_payload(db, cur), "can_write": can_write(user)}   # bo'sh suhbat qayta ishlatiladi
    (db.query(AgentConversation)
     .filter(AgentConversation.user_id == user.id, AgentConversation.is_active == True)
     .update({"is_active": False}, synchronize_session=False))
    (db.query(AgentPendingAction)
     .filter(AgentPendingAction.user_id == user.id, AgentPendingAction.status == "pending")
     .update({"status": "cancelled"}, synchronize_session=False))
    db.commit()
    conv = active_conversation(db, user)
    return {**conversation_payload(db, conv), "can_write": can_write(user)}


@router.post("/chat")
async def chat(body: ChatIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    message = body.message.strip()[:4000]
    if not message:
        raise HTTPException(400, "Savol yozilmadi")
    conv = active_conversation(db, user)
    history = history_for_model(db, conv)
    save_message(db, conv, "user", message)

    ctx = agent_tools.ToolContext(db=db, user=user, conversation_id=conv.id, can_write=can_write(user))
    error = False
    _stop_flags.pop(conv.id, None)
    try:
        reply = await gemini.run_agent(history, message, ctx, lang=body.lang[:2].lower(),
                                       should_stop=lambda: _stop_flags.get(conv.id, False))
    except gemini.AgentUnavailable as e:
        reply, error = str(e), True
    except gemini.AgentStopped:
        _stop_flags.pop(conv.id, None)
        m = save_message(db, conv, "assistant", "⏹ To'xtatildi.", {"stopped": True})
        return {"conversation_id": conv.id, "reply": m.text, "message": _msg_out(m, {})}

    meta = {}
    if ctx.actions:
        meta["actions"] = ctx.actions
    if ctx.files:
        meta["files"] = ctx.files
    if error:
        meta["error"] = True
    m = save_message(db, conv, "assistant", reply, meta or None)
    return {"conversation_id": conv.id, "reply": reply, "message": _msg_out(m, {})}


@router.post("/stop")
def stop(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    conv = active_conversation(db, user, create=False)
    if conv:
        _stop_flags[conv.id] = True
    return {"ok": True}


# ── Suhbatlar ro'yxati (yon panel) ───────────────────────────────────────────
def _own_conv(db: Session, conv_id: int, user: User) -> AgentConversation:
    conv = db.get(AgentConversation, conv_id)
    if not conv or conv.user_id != user.id:
        raise HTTPException(404, "Suhbat topilmadi")
    return conv


@router.get("/conversations")
def list_conversations(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    from sqlalchemy import func
    counts = dict(db.query(AgentMessage.conversation_id, func.count(AgentMessage.id))
                  .join(AgentConversation, AgentConversation.id == AgentMessage.conversation_id)
                  .filter(AgentConversation.user_id == user.id)
                  .group_by(AgentMessage.conversation_id).all())
    convs = (db.query(AgentConversation).filter(AgentConversation.user_id == user.id)
             .order_by(AgentConversation.updated_at.desc(), AgentConversation.id.desc()).limit(200).all())
    return {"conversations": [{
        "id": c.id, "title": c.title or "Yangi suhbat", "current": bool(c.is_active),
        "messages": counts.get(c.id, 0),
        "updated_at": c.updated_at.isoformat() if c.updated_at else None,
    } for c in convs if counts.get(c.id, 0) > 0 or c.is_active]}


@router.post("/conversations/{conv_id}/open")
def open_conversation(conv_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    conv = _own_conv(db, conv_id, user)
    (db.query(AgentConversation)
     .filter(AgentConversation.user_id == user.id, AgentConversation.is_active == True,
             AgentConversation.id != conv.id)
     .update({"is_active": False}, synchronize_session=False))
    conv.is_active = True
    db.commit()
    return {**conversation_payload(db, conv), "can_write": can_write(user)}


@router.patch("/conversations/{conv_id}")
def rename_conversation(conv_id: int, body: RenameIn, db: Session = Depends(get_db),
                        user: User = Depends(get_current_user)):
    conv = _own_conv(db, conv_id, user)
    title = body.title.strip()[:120]
    if not title:
        raise HTTPException(400, "Nom bo'sh bo'lmasin")
    conv.title = title
    db.commit()
    return {"ok": True, "id": conv.id, "title": conv.title}


@router.delete("/conversations/{conv_id}")
def delete_conversation(conv_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    conv = _own_conv(db, conv_id, user)
    was_current = bool(conv.is_active)
    db.query(AgentMessage).filter(AgentMessage.conversation_id == conv.id).delete(synchronize_session=False)
    db.query(AgentPendingAction).filter(AgentPendingAction.conversation_id == conv.id).delete(synchronize_session=False)
    db.delete(conv)
    db.commit()
    return {"ok": True, "was_current": was_current}


def _get_action(db: Session, action_id: int, user: User) -> AgentPendingAction:
    a = db.get(AgentPendingAction, action_id)
    if not a or a.user_id != user.id:
        raise HTTPException(404, "Amal topilmadi")
    if a.status == "pending" and a.created_at and datetime.now() - a.created_at > ACTION_TTL:
        a.status = "expired"
        db.commit()
    if a.status != "pending":
        raise HTTPException(409, f"Bu amal allaqachon yopilgan ({a.status})")
    return a


def _execute(db: Session, a: AgentPendingAction, user: User, photo=None) -> dict:
    from api import employees as emp_api
    p = json.loads(a.payload)
    if a.action == "add_employee":
        # Yuz rasmi majburiy: rasmsiz xodimni kamera taniy olmaydi
        if not photo:
            raise HTTPException(400, "Xodimning yuz rasmini tanlang: rasmsiz kamera uni taniy olmaydi")
        data = emp_api.EmployeeIn(**{k: v for k, v in p.items() if k in emp_api.EmployeeIn.model_fields})
        emp = emp_api.create_employee(data, db, user)
        try:
            emp_api.upload_photo(emp.id, UploadFile(file=io.BytesIO(photo[0]), filename=photo[1]), db, user)
        except Exception as e:
            # Rasmda yuz topilmasa, xodim qo'shilmagan hisoblanadi
            db.rollback()
            emp = db.get(emp_api.Employee, emp.id)
            if emp:
                emp.is_active = False
                db.commit()
            detail = e.detail if isinstance(e, HTTPException) else "Rasmni saqlab bo'lmadi"
            raise HTTPException(400, f"Rasm qabul qilinmadi: {detail}. Boshqa, yuz aniq ko'rinadigan rasm tanlang.")
        return {"employee_id": emp.id, "full_name": emp.full_name, "photo": True}
    if a.action == "update_employee":
        emp = emp_api._get_or_404(db, p["employee_id"])
        if not emp.is_active:
            raise HTTPException(404, "Xodim topilmadi")
        current = emp_api.EmployeeIn.model_validate(emp, from_attributes=True).model_dump()
        current.update({k: v for k, v in p.items() if k in current})
        emp = emp_api.update_employee(emp.id, emp_api.EmployeeIn(**current), db, user)
        return {"employee_id": emp.id, "full_name": emp.full_name}
    if a.action == "delete_employee":
        emp = emp_api._get_or_404(db, p["employee_id"])
        if not emp.is_active:
            raise HTTPException(404, "Xodim allaqachon o'chirilgan")
        name = emp.full_name
        emp_api.delete_employee(emp.id, db, user)
        return {"employee_id": p["employee_id"], "full_name": name}
    raise HTTPException(400, "Noma'lum amal")


DONE_TEXT = {
    "add_employee": "✅ Xodim qo'shildi: {full_name} (#{employee_id}). Yuz rasmi saqlandi, kamera endi uni taniydi.",
    "update_employee": "✅ Xodim ma'lumoti yangilandi: {full_name} (#{employee_id}).",
    "delete_employee": "🗑️ Xodim o'chirildi: {full_name} (#{employee_id}).",
}


@router.post("/actions/{action_id}/confirm")
def confirm_action(action_id: int, photo: Optional[UploadFile] = File(None),
                   db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not can_write(user):
        raise HTTPException(403, "Bu amalni faqat admin tasdiqlay oladi")
    a = _get_action(db, action_id, user)
    photo_data = None
    if photo is not None:
        raw = photo.file.read()
        if raw:
            photo_data = (raw, photo.filename or "face.jpg")
    if a.action == "add_employee" and not photo_data:
        # Amal ochiq qoladi: foydalanuvchi rasm tanlab qayta tasdiqlaydi
        raise HTTPException(400, "Xodimning yuz rasmini tanlang: rasmsiz kamera uni taniy olmaydi")
    try:
        result = _execute(db, a, user, photo_data)
    except HTTPException as e:
        if a.action == "add_employee" and e.status_code == 400 and str(e.detail).startswith("Rasm qabul"):
            raise   # rasm yaroqsiz: amal ochiq qoladi, boshqa rasm bilan qayta urinish mumkin
        db.rollback()
        a = db.get(AgentPendingAction, action_id)
        a.status, a.result = "failed", json.dumps({"error": e.detail}, ensure_ascii=False)
        db.commit()
        conv = db.get(AgentConversation, a.conversation_id)
        save_message(db, conv, "assistant", f"❌ Amal bajarilmadi: {e.detail}", {"error": True})
        raise
    a.status, a.result = "done", json.dumps(result, ensure_ascii=False)
    db.commit()
    conv = db.get(AgentConversation, a.conversation_id)
    text = DONE_TEXT[a.action].format(**{k: v for k, v in result.items() if k != "photo"})
    meta = {"done_action": {"id": a.id, "action": a.action, **result}}
    m = save_message(db, conv, "assistant", text, meta)
    return {"ok": True, "result": result, "message": _msg_out(m, {})}


@router.post("/actions/{action_id}/cancel")
def cancel_action(action_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    a = _get_action(db, action_id, user)
    a.status = "cancelled"
    db.commit()
    conv = db.get(AgentConversation, a.conversation_id)
    m = save_message(db, conv, "assistant", "Amal bekor qilindi.")
    return {"ok": True, "message": _msg_out(m, {})}


@router.get("/files/{name}")
def download_file(name: str, user: User = Depends(get_current_user)):
    if not re.fullmatch(r"davomat_[0-9]{8}-[0-9]{8}_[0-9a-f]{8}\.(xlsx|csv)", name):
        raise HTTPException(404, "Fayl topilmadi")
    path = agent_tools.REPORTS_DIR / name
    if not path.exists():
        raise HTTPException(404, "Fayl topilmadi")
    media = ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
             if name.endswith(".xlsx") else "text/csv")
    return FileResponse(path, media_type=media, filename=name)
