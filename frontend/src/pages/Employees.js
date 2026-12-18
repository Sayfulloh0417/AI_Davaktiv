import { useEffect, useRef, useState } from "react";
import api, { errMsg, fileUrl } from "../api";
import { Icon, Avatar, Modal, Empty, useToast } from "../components/ui";
import { useT } from "../i18n";

const EMPTY = { full_name: "", employee_id_number: "", position: "", phone: "", expected_arrival_time: "09:00", expected_departure_time: "18:00" };

export default function Employees() {
  const { t } = useT();
  const toast = useToast();
  const [list, setList] = useState(null);
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState(null);   // {id?, ...form}
  const [file, setFile] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const quickId = useRef(null);
  const quickInput = useRef(null);

  const load = () => api.get("/api/employees").then((r) => setList(r.data));
  useEffect(() => { load(); }, []);
  // AI agent xodim qo'shsa/o'chirsa, ro'yxat avtomatik yangilanadi
  useEffect(() => {
    const h = () => load();
    window.addEventListener("davaktiv:data-changed", h);
    return () => window.removeEventListener("davaktiv:data-changed", h);
  }, []);

  const upload = async (id, f) => {
    const fd = new FormData(); fd.append("file", f);
    await api.post(`/api/employees/${id}/photo`, fd);
  };

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    const body = Object.fromEntries(Object.entries(edit).filter(([k]) => k in EMPTY).map(([k, v]) => [k, v === "" ? null : v]));
    try {
      const { data } = edit.id ? await api.put(`/api/employees/${edit.id}`, body) : await api.post("/api/employees", body);
      if (file) {
        try { await upload(data.id, file); } catch (er) { toast(t("emp.savedPhotoErr") + " " + errMsg(er), "warn"); }
      }
      toast(t("emp.saved")); setEdit(null); setFile(null); load();
    } catch (er) { toast(errMsg(er), "err"); }
    setBusy(false);
  };

  const remove = async () => {
    try { await api.delete(`/api/employees/${del.id}`); toast(t("emp.deleted")); setDel(null); load(); }
    catch (er) { toast(errMsg(er), "err"); }
  };

  const quick = async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    try { await upload(quickId.current, f); toast(t("emp.photoUploaded")); load(); }
    catch (er) { toast(errMsg(er), "err"); }
  };

  const f = (k) => ({ value: edit?.[k] ?? "", onChange: (e) => setEdit({ ...edit, [k]: e.target.value }) });
  const shown = (list || []).filter((e) => (e.full_name + (e.position || "")).toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <input ref={quickInput} type="file" accept="image/*" hidden onChange={quick} />
      <div className="row spread" style={{ marginBottom: 18 }}>
        <div className="search"><Icon n="search" size={18} /><input className="inp" placeholder={t("emp.search")} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <button className="btn primary" onClick={() => { setEdit({ ...EMPTY }); setFile(null); }}><Icon n="plus" size={18} />{t("emp.newTitle")}</button>
      </div>

      <div className="emp-grid">
        {shown.map((e) => (
          <div className="card emp" key={e.id}>
            <Avatar name={e.full_name} src={fileUrl(e.photo_path)} size={84} />
            <h4>{e.full_name}</h4>
            <small>{e.position || t("emp.noPosition")}{e.employee_id_number ? ` · #${e.employee_id_number}` : ""}</small>
            <div className="meta"><span>🕘 {e.expected_arrival_time || "—"}</span><span>🏁 {e.expected_departure_time || "—"}</span></div>
            <span className={"badge " + (e.face_update_required ? "warn" : "ok")}>{e.face_update_required ? t("emp.faceNeeded") : t("emp.faceReady")}</span>
            <div className="acts">
              <button className="icon-btn" title={t("emp.upload")} onClick={() => { quickId.current = e.id; quickInput.current.click(); }}><Icon n="camera" /></button>
              <button className="icon-btn" title={t("common.edit")} onClick={() => { setEdit({ ...EMPTY, ...Object.fromEntries(Object.entries(e).map(([k, v]) => [k, v ?? ""])) }); setFile(null); }}><Icon n="edit" /></button>
              <button className="icon-btn" title={t("common.delete")} style={{ color: "var(--danger)" }} onClick={() => setDel(e)}><Icon n="trash" /></button>
            </div>
          </div>
        ))}
      </div>
      {list && !shown.length && <div className="card"><Empty text={t("emp.notFound")} /></div>}

      {edit && (
        <Modal title={edit.id ? t("emp.editTitle") : t("emp.newTitle")} onClose={() => setEdit(null)}>
          <form className="form" onSubmit={save}>
            <label className="f full">{t("emp.fullName")}<input className="inp" required {...f("full_name")} /></label>
            <label className="f">{t("emp.number")}<input className="inp" {...f("employee_id_number")} /></label>
            <label className="f">{t("emp.phone")}<input className="inp" {...f("phone")} /></label>
            <label className="f full">{t("emp.position")}<input className="inp" {...f("position")} /></label>
            <label className="f">{t("emp.workStart")}<input className="inp" type="time" {...f("expected_arrival_time")} /></label>
            <label className="f">{t("emp.workEnd")}<input className="inp" type="time" {...f("expected_departure_time")} /></label>
            <label className="f full">{t("emp.faceImage")}
              <input className="inp" type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0])} />
            </label>
            <div className="full row" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="btn" onClick={() => setEdit(null)}>{t("common.cancel")}</button>
              <button className="btn primary" disabled={busy}>{busy ? t("common.saving") : t("common.save")}</button>
            </div>
          </form>
        </Modal>
      )}

      {del && (
        <Modal title={t("emp.confirmDelete")} onClose={() => setDel(null)}>
          <p style={{ marginBottom: 18 }}><b>{del.full_name}</b> {t("emp.deleteMsg")}</p>
          <div className="row" style={{ justifyContent: "flex-end" }}>
            <button className="btn" onClick={() => setDel(null)}>{t("common.cancel")}</button>
            <button className="btn danger" onClick={remove}>{t("common.delete")}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
