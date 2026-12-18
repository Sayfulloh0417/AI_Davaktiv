import { useState, useRef, useEffect, useCallback } from "react";

import api, { errMsg } from "../api";

const SUGGESTIONS = [
  "Bugun nechta xodim keldi?",
  "Bugun kimlar kechikdi?",
  "Bugun kelmaganlar ro'yxati",
  "So'nggi kirish-chiqish hodisalari",
];

const T = {
  light: "#46b4f5",
  mid: "#1f8ee0",
  dark: "#0e5fa6",
  eye: "#5ce1ff",
  bg1: "#165c97",
  bg2: "#0f3f6b",
  bg3: "#0a2747",
};

export function Robot({ thinking = false }) {
  const edge = "#b3c2cc";
  return (
    <svg
      className={"da-robot" + (thinking ? " da-thinking" : "")}
      viewBox="0 0 160 252"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="daW" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dbe5ea" />
        </linearGradient>
        <radialGradient id="daH" cx=".4" cy=".3" r=".8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".55" stopColor="#f0f5f7" />
          <stop offset="1" stopColor="#d3dee4" />
        </radialGradient>
        <linearGradient id="daG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={T.light} />
          <stop offset="1" stopColor={T.mid} />
        </linearGradient>
        <linearGradient id="daV" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141c20" />
          <stop offset="1" stopColor="#040607" />
        </linearGradient>
        <filter id="daGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <clipPath id="daHeadClip">
          <ellipse cx="80" cy="52" rx="49" ry="46" />
        </clipPath>
      </defs>

      <ellipse cx="80" cy="245" rx="36" ry="4" fill="rgba(0,0,0,.28)" />

      <g className="da-bob">
        <g fill="url(#daG)">
          <rect x="53" y="162" width="14" height="26" rx="6" />
          <rect x="93" y="162" width="14" height="26" rx="6" />
        </g>
        <g fill="#5b6764">
          <rect x="51" y="183" width="18" height="11" rx="5" />
          <rect x="91" y="183" width="18" height="11" rx="5" />
        </g>
        <g fill="url(#daW)" stroke={edge} strokeWidth=".9">
          <rect x="46" y="191" width="28" height="36" rx="13" />
          <rect x="86" y="191" width="28" height="36" rx="13" />
          <rect x="43" y="221" width="34" height="19" rx="9.5" />
          <rect x="83" y="221" width="34" height="19" rx="9.5" />
        </g>
        <rect x="46" y="236" width="28" height="3.6" rx="1.8" fill="url(#daG)" />
        <rect x="86" y="236" width="28" height="3.6" rx="1.8" fill="url(#daG)" />

        <path
          d="M52 98 Q80 94 108 98 Q114 100 113 108 L107 150 Q105 168 88 169 H72 Q55 168 53 150 L47 108 Q46 100 52 98Z"
          fill="url(#daW)"
          stroke={edge}
          strokeWidth=".9"
        />
        <path d="M54 147 Q80 161 106 147 Q106 165 88 169 H72 Q54 165 54 147Z" fill="url(#daG)" />
        <path
          d="M59 98 H101 Q103 98 103 101 L101 122 Q98 138 80 143 Q62 138 59 122 L57 101 Q57 98 59 98Z"
          fill="url(#daG)"
        />
        <circle cx="80" cy="108" r="2.4" fill="#fff" />
        <path
          d="M74 114 L80 121 L86 114"
          fill="none"
          stroke="#fff"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <g transform="rotate(2 118 136)">
          <rect x="108" y="112" width="21" height="48" rx="4" fill={T.mid} />
          <rect x="108" y="112" width="4.5" height="48" rx="2" fill={T.dark} />
          <rect x="125.5" y="116" width="1.6" height="40" rx=".8" fill="#fff" opacity=".55" />
        </g>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M112 108 L146 132 L131 158" stroke={edge} strokeWidth="13.4" />
          <path d="M112 108 L146 132 L131 158" stroke="#fff" strokeWidth="12" />
        </g>
        <path d="M140.8 141.1 L137 147.6" fill="none" stroke={T.mid} strokeWidth="12.6" />
        <ellipse cx="130" cy="161" rx="6.5" ry="6" fill="url(#daW)" stroke={edge} strokeWidth=".9" />
        <path
          d="M125.5 158 L133 162 M126 162 L132.5 165.5"
          fill="none"
          stroke={edge}
          strokeWidth=".8"
          strokeLinecap="round"
        />

        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M48 108 L20 128" stroke={edge} strokeWidth="13.4" />
          <path d="M48 108 L20 128" stroke="#fff" strokeWidth="12" />
        </g>
        <g className="da-wave">
          <g fill="none" strokeLinecap="round">
            <path d="M20 128 L23 106" stroke={edge} strokeWidth="12.4" />
            <path d="M20 128 L23 106" stroke="#fff" strokeWidth="11" />
          </g>
          <path d="M21.4 118.1 L22.1 112.6" fill="none" stroke={T.mid} strokeWidth="11.8" />
          <circle cx="20" cy="128" r="3.6" fill="#5b6764" />
          <g fill="none" strokeLinecap="round">
            <path d="M19 94 L17 86 M24 92 L24 83 M29 94 L31 87" stroke={edge} strokeWidth="5.4" />
            <path d="M19 94 L17 86 M24 92 L24 83 M29 94 L31 87" stroke="#fff" strokeWidth="3.8" />
          </g>
          <ellipse cx="24" cy="99" rx="6.5" ry="7.5" fill="url(#daW)" stroke={edge} strokeWidth=".9" />
        </g>

        <circle cx="47" cy="107" r="7" fill="#5b6764" />
        <circle cx="47" cy="107" r="3.4" fill="#aab6b2" />
        <circle cx="113" cy="107" r="7" fill="#5b6764" />
        <circle cx="113" cy="107" r="3.4" fill="#aab6b2" />

        <g className="da-head">
          <ellipse cx="80" cy="52" rx="49" ry="46" fill="url(#daH)" stroke={edge} strokeWidth=".9" />
          <g clipPath="url(#daHeadClip)">
            <path d="M56 0 H104 V22 Q80 36 56 22 Z" fill="url(#daG)" />
          </g>
          <rect x="26" y="39" width="9" height="28" rx="4.5" fill="url(#daG)" />
          <rect x="125" y="39" width="9" height="28" rx="4.5" fill="url(#daG)" />
          <rect x="43" y="41" width="74" height="47" rx="22" fill="url(#daV)" stroke={T.dark} strokeWidth="1.6" />
          <path d="M52 52 Q57 46 68 45" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="2.4" strokeLinecap="round" />
          <g className="da-face">
            <g className="da-eyes">
              <g filter="url(#daGlow)" opacity=".85">
                <ellipse cx="63" cy="65" rx="7.8" ry="11" fill={T.eye} />
                <ellipse cx="97" cy="65" rx="7.8" ry="11" fill={T.eye} />
              </g>
              <ellipse cx="63" cy="65" rx="6.2" ry="9" fill={T.eye} />
              <ellipse cx="97" cy="65" rx="6.2" ry="9" fill={T.eye} />
            </g>
            <path d="M57 52 Q62 48 68 51 M92 51 Q98 48 103 52" fill="none" stroke={T.eye} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M74 79 Q80 84 86 79" fill="none" stroke={T.eye} strokeWidth="2" strokeLinecap="round" />
          </g>
        </g>
      </g>
    </svg>
  );
}

function RichText({ text }) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.length > 4 && p.startsWith("**") && p.endsWith("**") ? (
          <strong key={i}>{p.slice(2, -2)}</strong>
        ) : p.length > 2 && p.startsWith("*") && p.endsWith("*") ? (
          <em key={i}>{p.slice(1, -1)}</em>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </>
  );
}

const SUGGESTIONS_EXTRA = [
  "Shu oy hisobotini Excelda ber",
  "Telegramga oxirgi yuborilgan xabar qaysi?",
  "Yangi xodim qo'shmoqchiman",
];

const ACTION_STATUS = {
  done: "✓ Bajarildi",
  cancelled: "Bekor qilindi",
  failed: "✗ Bajarilmadi",
  expired: "Muddati o'tdi",
};

let tmpId = -1;
const errMsgOf = (e) => errMsg(e) || "Xatolik yuz berdi";

export default function AgentWidget() {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState(null);
  const [photo, setPhoto] = useState({});
  const [pick, setPick] = useState({});
  const [waitSec, setWaitSec] = useState(0);
  const [convs, setConvs] = useState([]);
  const [sideOpen, setSideOpen] = useState(() => window.innerWidth > 900);
  const [editing, setEditing] = useState(null); // {id, title}
  const abortRef = useRef(null); // {actionId: {file, url}} tasdiqdan oldin tanlangan yuz rasmi
  const inputRef = useRef(null);
  const endRef = useRef(null);
  const fileRef = useRef(null);
  const photoTarget = useRef(null);

  const errorMessage = (text) => ({ id: tmpId--, role: "assistant", text, error: true });

  const close = useCallback(() => {
    setClosing(true);
    setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, 420);
  }, []);

  // Suhbat serverda saqlanadi: oyna yopilib ochilsa ham, sahifa yangilansa ham davom etadi
  const loadConvs = useCallback(async () => {
    try {
      const { data } = await api.get("/api/agent/conversations");
      setConvs(data.conversations || []);
    } catch (e) {
      /* ro'yxat yuklanmasa ham chat ishlayveradi */
    }
  }, []);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/api/agent/conversation");
      setMessages(data.messages || []);
      setLoaded(true);
      loadConvs();
    } catch (e) {
      setMessages([errorMessage("Suhbatni yuklab bo'lmadi: " + errMsgOf(e))]);
    }
  }, [loadConvs]);

  useEffect(() => {
    if (!loading) return setWaitSec(0);
    const t0 = Date.now();
    const iv = setInterval(() => setWaitSec(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(iv);
  }, [loading]);

  useEffect(() => {
    if (open && !loaded) load();
  }, [open, loaded, load]);

  const send = useCallback(
    async (raw) => {
      const text = (raw || "").trim();
      if (!text || loading) return;
      setMessages((m) => [...m, { id: tmpId--, role: "user", text }]);
      setInput("");
      setLoading(true);
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const lang = localStorage.getItem("lang") || "uz";
        const { data } = await api.post("/api/agent/chat", { message: text, lang }, { signal: ctrl.signal });
        setMessages((m) => [...m, data.message]);
      } catch (e) {
        if (ctrl.signal.aborted) {
          setMessages((m) => [...m, { id: tmpId--, role: "assistant", text: "⏹ To'xtatildi.", stopped: true }]);
        } else {
          setMessages((m) => [...m, errorMessage(e.response ? errMsgOf(e) : "Serverga ulanib bo'lmadi. Internet aloqasini yoki server holatini tekshiring.")]);
        }
      }
      abortRef.current = null;
      setLoading(false);
      loadConvs();
    },
    [loading, loadConvs]
  );

  const stop = () => {
    if (!abortRef.current) return;
    abortRef.current.abort();
    api.post("/api/agent/stop").catch(() => {});
  };

  const openConv = async (id) => {
    if (loading || editing) return;
    try {
      const { data } = await api.post(`/api/agent/conversations/${id}/open`);
      setMessages(data.messages || []);
      setPhoto({});
      setPick({});
      if (window.innerWidth <= 900) setSideOpen(false);
      loadConvs();
    } catch (e) {
      setMessages((m) => [...m, errorMessage(errMsgOf(e))]);
    }
  };

  const saveTitle = async () => {
    if (!editing) return;
    const { id, title } = editing;
    setEditing(null);
    if (!title.trim()) return;
    try {
      await api.patch(`/api/agent/conversations/${id}`, { title });
      loadConvs();
    } catch (e) {
      setMessages((m) => [...m, errorMessage(errMsgOf(e))]);
    }
  };

  const deleteConv = async (c) => {
    if (loading) return;
    if (!window.confirm(`"${c.title}" suhbatini o'chirasizmi? Uni qaytarib bo'lmaydi.`)) return;
    try {
      const { data } = await api.delete(`/api/agent/conversations/${c.id}`);
      if (data.was_current) {
        const r = await api.get("/api/agent/conversation");
        setMessages(r.data.messages || []);
      }
      loadConvs();
    } catch (e) {
      setMessages((m) => [...m, errorMessage(errMsgOf(e))]);
    }
  };

  const newChat = async () => {
    if (loading) return;
    try {
      const { data } = await api.post("/api/agent/conversation/new");
      setMessages(data.messages || []);
      setPhoto({});
      setPick({});
      loadConvs();
      if (window.innerWidth <= 900) setSideOpen(false);
      inputRef.current && inputRef.current.focus();
    } catch (e) {
      setMessages((m) => [...m, errorMessage(errMsgOf(e))]);
    }
  };

  const patchAction = (msgId, actionId, patch) =>
    setMessages((ms) =>
      ms.map((m) =>
        m.id === msgId ? { ...m, actions: (m.actions || []).map((a) => (a.id === actionId ? { ...a, ...patch } : a)) } : m
      )
    );

  const actOn = async (msgId, a, kind) => {
    setBusyAction(a.id);
    try {
      let body;
      if (kind === "confirm" && a.action === "add_employee") {
        body = new FormData();
        body.append("photo", pick[a.id].file);
      }
      const { data } = await api.post(`/api/agent/actions/${a.id}/${kind}`, body);
      patchAction(msgId, a.id, { status: kind === "confirm" ? "done" : "cancelled" });
      setMessages((m) => [...m, data.message]);
      if (kind === "confirm") window.dispatchEvent(new CustomEvent("davaktiv:data-changed"));
    } catch (e) {
      const msg = errMsgOf(e);
      if (a.action === "add_employee" && e.response && e.response.status === 400 && /rasm/i.test(msg)) {
        // Rasm yaroqsiz: amal ochiq qoladi, boshqa rasm tanlab qayta tasdiqlash mumkin
        setPick((p) => ({ ...p, [a.id]: { ...(p[a.id] || {}), error: msg } }));
      } else {
        patchAction(msgId, a.id, { status: "failed", result: { error: msg } });
        setMessages((m) => [...m, errorMessage("❌ " + msg)]);
      }
    }
    setBusyAction(null);
  };

  const download = async (f) => {
    try {
      const res = await api.get(f.url, { responseType: "blob" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(res.data);
      a.download = f.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) {
      setMessages((m) => [...m, errorMessage("Faylni yuklab bo'lmadi: " + errMsgOf(e))]);
    }
  };

  const onPhoto = async (e) => {
    const file = e.target.files && e.target.files[0];
    const id = photoTarget.current;
    e.target.value = "";
    if (!file || id == null) return;
    if (typeof id === "string" && id.startsWith("action:")) {
      const aid = Number(id.slice(7));
      setPick((p) => {
        if (p[aid] && p[aid].url) URL.revokeObjectURL(p[aid].url);
        return { ...p, [aid]: { file, url: URL.createObjectURL(file) } };
      });
      return;
    }
    setPhoto((p) => ({ ...p, [id]: "uploading" }));
    try {
      const fd = new FormData();
      fd.append("file", file);
      await api.post(`/api/employees/${id}/photo`, fd);
      setPhoto((p) => ({ ...p, [id]: "ok" }));
      window.dispatchEvent(new CustomEvent("davaktiv:data-changed"));
    } catch (err) {
      setPhoto((p) => ({ ...p, [id]: errMsgOf(err) }));
    }
  };

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const t = setTimeout(() => inputRef.current && inputRef.current.focus(), 450);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [open, close]);

  useEffect(() => {
    if (endRef.current) endRef.current.scrollIntoView({ behavior: loaded ? "smooth" : "auto", block: "end" });
  }, [messages, loading, loaded]);

  useEffect(() => {
    if (open && !loading && inputRef.current) inputRef.current.focus();
  }, [loading, open]);

  const renderAction = (m, a) => (
    <div key={a.id} className={"da-action" + (a.action === "delete_employee" ? " danger" : "")}>
      <div className="da-action-text">{a.summary}</div>
      {a.status === "pending" && a.action === "add_employee" && (
        <div className="da-photo-pick">
          {pick[a.id] && pick[a.id].url ? (
            <img src={pick[a.id].url} alt="Yuz rasmi" className="da-photo-prev" />
          ) : (
            <div className="da-photo-prev empty">📷</div>
          )}
          <div>
            <button
              className="da-btn"
              disabled={busyAction !== null}
              onClick={() => {
                photoTarget.current = "action:" + a.id;
                fileRef.current && fileRef.current.click();
              }}
            >
              {pick[a.id] && pick[a.id].file ? "Boshqa rasm tanlash" : "📷 Rasm tanlash (majburiy)"}
            </button>
            <div className="da-photo-hint">Yuz aniq, to'g'ridan ko'rinadigan JPG/PNG rasm</div>
            {pick[a.id] && pick[a.id].error && <div className="da-err-inline">{pick[a.id].error}</div>}
          </div>
        </div>
      )}
      {a.status === "pending" ? (
        <div className="da-action-btns">
          <button
            className="da-btn ok"
            disabled={busyAction !== null || (a.action === "add_employee" && !(pick[a.id] && pick[a.id].file))}
            onClick={() => actOn(m.id, a, "confirm")}
          >
            {busyAction === a.id ? "..." : "Tasdiqlash"}
          </button>
          <button className="da-btn" disabled={busyAction !== null} onClick={() => actOn(m.id, a, "cancel")}>
            Bekor qilish
          </button>
        </div>
      ) : (
        <div className={"da-action-st " + a.status}>
          {ACTION_STATUS[a.status] || a.status}
          {a.status === "failed" && a.result && a.result.error ? ": " + a.result.error : ""}
        </div>
      )}
    </div>
  );

  const renderPhoto = (empId) => {
    const st = photo[empId];
    if (st === "ok") return <div className="da-action-st done">✓ Rasm saqlandi, yuz bazaga qo'shildi</div>;
    return (
      <div className="da-action-btns">
        <button
          className="da-btn ok"
          disabled={st === "uploading"}
          onClick={() => {
            photoTarget.current = empId;
            fileRef.current && fileRef.current.click();
          }}
        >
          {st === "uploading" ? "Yuklanmoqda..." : "📷 Yuz rasmini yuklash"}
        </button>
        {st && st !== "uploading" && <span className="da-err-inline">{st}</span>}
      </div>
    );
  };

  return (
    <div className="da-root">
      <style>{CSS}</style>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png" style={{ display: "none" }} onChange={onPhoto} />
      {!open && (
        <button className="da-fab" onClick={() => setOpen(true)} aria-label="AI yordamchini ochish">
          <Robot />
        </button>
      )}
      {open && (
        <div className={"da-overlay" + (closing ? " da-closing" : "")} role="dialog" aria-modal="true" aria-label="DavAktiv yordamchisi">
          <div className="da-top da-in" style={{ animationDelay: ".18s" }}>
            <div className="da-left">
              <button
                className="da-icon-btn"
                onClick={() => setSideOpen((v) => !v)}
                aria-label="Suhbatlar ro'yxati"
                title="Suhbatlar ro'yxati"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M3 4.5h12M3 9h12M3 13.5h12" />
                </svg>
              </button>
              <button className="da-new" onClick={newChat} disabled={loading}>
                + Yangi suhbat
              </button>
            </div>
            <div className="da-pill">
              <span className="da-dot" />
              DavAktiv yordamchisi
            </div>
            <button className="da-close" onClick={close} aria-label="Yopish">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M3 3l12 12M15 3L3 15" />
              </svg>
            </button>
          </div>
          <div className="da-body">
          <aside className={"da-side" + (sideOpen ? " open" : "")}>
            <div className="da-side-title">Suhbatlar</div>
            <div className="da-side-list">
              {convs.length === 0 && <div className="da-side-empty">Hali suhbat yo'q</div>}
              {convs.map((c) => (
                <div
                  key={c.id}
                  className={"da-conv" + (c.current ? " current" : "")}
                  onClick={() => !c.current && openConv(c.id)}
                  title={c.title}
                >
                  {editing && editing.id === c.id ? (
                    <input
                      className="da-conv-edit"
                      autoFocus
                      value={editing.title}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setEditing({ id: c.id, title: e.target.value })}
                      onBlur={saveTitle}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveTitle();
                        if (e.key === "Escape") {
                          e.stopPropagation();
                          setEditing(null);
                        }
                      }}
                    />
                  ) : (
                    <>
                      <div className="da-conv-main">
                        <div className="da-conv-title">{c.title}</div>
                        <div className="da-conv-date">
                          {c.updated_at ? new Date(c.updated_at).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : ""}
                        </div>
                      </div>
                      <div className="da-conv-tools">
                        <button
                          title="Nomini o'zgartirish"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditing({ id: c.id, title: c.title });
                          }}
                        >
                          ✎
                        </button>
                        <button
                          title="O'chirish"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteConv(c);
                          }}
                        >
                          🗑
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </aside>
          <div className="da-main">
          <div className="da-scroll da-in" style={{ animationDelay: ".26s" }}>
            <div className="da-wrap da-scroll-inner">
              {loaded && messages.length === 0 && (
                <div className="da-intro">
                  <h2 className="da-hello">Salom! Men DavAktiv yordamchisiman 👋</h2>
                  <p className="da-sub">
                    Davomat haqida so'rang, hisobot so'rang yoki xodim qo'shish, o'zgartirish, o'chirishni buyuring.
                  </p>
                  <div className="da-chips">
                    {SUGGESTIONS.concat(SUGGESTIONS_EXTRA).map((s, i) => (
                      <button key={s} className="da-chip da-in" style={{ animationDelay: 0.32 + i * 0.05 + "s" }} onClick={() => send(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((m) => (
                <div key={m.id} className={"da-msg da-pop " + (m.role === "user" ? "user" : "bot") + (m.error ? " err" : "")}>
                  <RichText text={m.text} />
                  {(m.actions || []).map((a) => renderAction(m, a))}
                  {(m.files || []).map((f) => (
                    <button key={f.name} className="da-file" onClick={() => download(f)}>
                      <span>📊 {f.title}</span>
                      <span className="da-file-dl">Yuklab olish ↓</span>
                    </button>
                  ))}
                  {m.done_action && m.done_action.action === "add_employee" && !m.done_action.photo && renderPhoto(m.done_action.employee_id)}
                </div>
              ))}
              {loading && (
                <div className="da-msg bot" aria-label="Yozmoqda">
                  <div className="da-typing">
                    <i />
                    <i />
                    <i />
                    {waitSec >= 3 && (
                      <span className="da-wait">
                        {waitSec < 8 ? "O'ylayapman..." : waitSec < 18 ? "Ma'lumotlarni tekshiryapman..." : "Biroz ko'proq vaqt ketyapti..."}
                      </span>
                    )}
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>
          </div>
          <div className="da-wrap da-foot da-in" style={{ animationDelay: ".34s" }}>
            <form
              className="da-bar"
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Savolingizni yozing..."
                aria-label="Savol"
                autoComplete="off"
              />
              {loading ? (
                <button className="da-send da-stop" type="button" onClick={stop} aria-label="To'xtatish" title="To'xtatish">
                  <svg width="14" height="14" viewBox="0 0 14 14">
                    <rect x="1" y="1" width="12" height="12" rx="2.5" fill="currentColor" />
                  </svg>
                </button>
              ) : (
                <button className="da-send" type="submit" disabled={!input.trim()} aria-label="Yuborish">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 2L11 13" />
                    <path d="M22 2l-7 20-4-9-9-4 20-7z" />
                  </svg>
                </button>
              )}
            </form>
          </div>
          </div>
          </div>
          <div className="da-chat-robot da-robot-in">
            <Robot thinking={loading} />
          </div>
        </div>
      )}
    </div>
  );
}

const CSS = `
@import url("https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&display=swap");
.da-root{font-family:"Onest",system-ui,-apple-system,"Segoe UI",sans-serif}
.da-root *{box-sizing:border-box}
.da-robot{display:block;width:100%;height:auto}
.da-bob,.da-head,.da-wave,.da-eyes{transform-box:view-box}
.da-bob{animation:da-bob 3.2s ease-in-out infinite}
.da-head{transform-origin:80px 100px;animation:da-sway 6s ease-in-out infinite}
.da-wave{transform-origin:20px 128px;animation:da-wave 5s ease-in-out infinite}
.da-eyes{transform-origin:80px 65px;animation:da-blink 4.5s infinite}
.da-face{animation:da-look 9s ease-in-out infinite}
.da-thinking .da-wave{animation:none}
.da-thinking .da-head{animation:da-think 1.8s ease-in-out infinite}
.da-thinking .da-face{animation:da-think-eyes 1.8s ease-in-out infinite}
@keyframes da-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes da-sway{0%,100%{transform:rotate(0)}30%{transform:rotate(-4deg)}65%{transform:rotate(3.5deg)}}
@keyframes da-wave{
  0%,40%,100%{transform:rotate(0)}
  6%{transform:rotate(-16deg)}12%{transform:rotate(12deg)}
  18%{transform:rotate(-16deg)}24%{transform:rotate(12deg)}
  30%{transform:rotate(-16deg)}36%{transform:rotate(0)}
}
@keyframes da-blink{0%,90%,100%{transform:scaleY(1)}94%{transform:scaleY(.08)}}
@keyframes da-look{0%,38%,100%{transform:translateX(0)}44%,58%{transform:translateX(-5px)}64%{transform:translateX(0)}78%,88%{transform:translateX(4px)}}
@keyframes da-think{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(-9deg)}}
@keyframes da-think-eyes{0%,100%{transform:translate(-4px,-3px)}50%{transform:translate(-6px,-4px)}}
.da-fab{position:fixed;right:20px;bottom:10px;z-index:9998;width:80px;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .2s ease}
.da-fab:hover{transform:scale(1.07)}
.da-fab:focus-visible{outline:3px solid ${T.light};outline-offset:4px;border-radius:16px}
.da-overlay{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;color:#eef6fb;
  background:linear-gradient(180deg,${T.bg1} 0%,${T.bg2} 52%,${T.bg3} 100%);
  animation:da-reveal .55s cubic-bezier(.2,.8,.2,1)}
@keyframes da-reveal{
  from{clip-path:circle(0 at calc(100% - 60px) calc(100% - 70px))}
  to{clip-path:circle(150% at calc(100% - 60px) calc(100% - 70px))}
}
.da-top{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:16px 20px;min-height:72px}
.da-left{justify-self:start}
.da-pill{display:flex;align-items:center;gap:8px;padding:9px 18px;border-radius:999px;background:rgba(255,255,255,.1);font-size:14px;font-weight:600}
.da-dot{width:8px;height:8px;border-radius:50%;background:${T.eye}}
.da-close{justify-self:end;width:44px;height:44px;border-radius:12px;border:0;background:rgba(255,255,255,.12);color:#fff;cursor:pointer;display:grid;place-items:center;transition:background .15s}
.da-close:hover{background:rgba(255,255,255,.22)}
.da-new{padding:9px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:none;color:#fff;font:inherit;font-size:14px;cursor:pointer;transition:background .15s}
.da-new:hover{background:rgba(255,255,255,.12)}
.da-wrap{width:min(910px,calc(100% - 32px));margin:0 auto}
.da-scroll{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column}
.da-scroll-inner{margin:auto auto 0;padding:24px 0 16px;display:flex;flex-direction:column}
.da-foot{padding-bottom:32px}
.da-hello{margin:0 0 6px;font-size:21px;font-weight:700;line-height:1.3}
.da-sub{margin:0 0 16px;font-size:16px;color:rgba(255,255,255,.72)}
.da-chips{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:6px}
.da-chip{padding:9px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.24);background:rgba(255,255,255,.07);color:#fff;font:inherit;font-size:14.5px;cursor:pointer;transition:background .15s}
.da-chip:hover{background:rgba(255,255,255,.17)}
.da-msg{margin:0 0 18px;font-size:16px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
.da-msg.user{align-self:flex-end;max-width:78%;padding:10px 16px;border-radius:18px 18px 4px 18px;background:rgba(255,255,255,.15)}
.da-msg.bot{align-self:flex-start;max-width:90%;color:rgba(255,255,255,.96)}
.da-typing{display:flex;gap:5px;padding:8px 0}
.da-typing i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.75);animation:da-dot 1s infinite ease-in-out}
.da-typing i:nth-child(2){animation-delay:.15s}
.da-typing i:nth-child(3){animation-delay:.3s}
@keyframes da-dot{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}
.da-bar{display:flex;align-items:center;gap:10px;padding:8px 10px 8px 22px;border-radius:28px;border:1px solid rgba(255,255,255,.24);background:rgba(255,255,255,.1);transition:border-color .15s}
.da-bar:focus-within{border-color:${T.eye}}
.da-bar input{flex:1;min-width:0;padding:10px 0;border:0;outline:none;background:none;color:#fff;font:inherit;font-size:16px}
.da-bar input::placeholder{color:rgba(255,255,255,.52)}
.da-send{flex:none;width:42px;height:42px;border-radius:50%;border:0;background:${T.mid};color:#fff;display:grid;place-items:center;cursor:pointer;transition:background .15s,opacity .15s}
.da-send:hover:not(:disabled){background:${T.light}}
.da-send:disabled{opacity:.4;cursor:default}
.da-chat-robot{position:absolute;bottom:22px;left:calc(50% + 483px);width:92px;pointer-events:none}
@media (max-width:1260px){.da-chat-robot{display:none}}
@media (max-width:520px){.da-pill{display:none}.da-top{grid-template-columns:1fr auto}}
.da-overlay.da-closing{animation:da-unreveal .42s cubic-bezier(.6,0,.8,.2) forwards}
@keyframes da-unreveal{
  from{clip-path:circle(150% at calc(100% - 60px) calc(100% - 70px))}
  to{clip-path:circle(0 at calc(100% - 60px) calc(100% - 70px))}
}
.da-in{opacity:0;animation:da-fade-up .5s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes da-fade-up{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.da-pop{animation:da-pop .28s ease-out}
@keyframes da-pop{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}
.da-robot-in{animation:da-robot-fly .7s cubic-bezier(.2,1.3,.4,1) both;animation-delay:.2s}
@keyframes da-robot-fly{from{opacity:0;transform:translate(160px,140px) rotate(25deg) scale(.6)}to{opacity:1;transform:none}}
.da-fab{animation:da-fab-in .5s cubic-bezier(.2,1.3,.4,1)}
@keyframes da-fab-in{from{opacity:0;transform:scale(.4) translateY(30px)}to{opacity:1;transform:none}}
.da-fab:active{transform:scale(.92)}
.da-msg.err{color:#ffc2c2}
.da-action{margin-top:10px;padding:12px 14px;border-radius:14px;border:1px solid rgba(92,225,255,.4);background:rgba(92,225,255,.08);font-size:15px}
.da-action.danger{border-color:rgba(255,120,120,.5);background:rgba(255,90,90,.1)}
.da-action-text{white-space:pre-wrap}
.da-action-btns{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px}
.da-btn{padding:8px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:none;color:#fff;font:inherit;font-size:14px;cursor:pointer;transition:background .15s,opacity .15s}
.da-btn:hover:not(:disabled){background:rgba(255,255,255,.14)}
.da-btn.ok{background:${T.mid};border-color:${T.mid};font-weight:600}
.da-btn.ok:hover:not(:disabled){background:${T.light}}
.da-action.danger .da-btn.ok{background:#e0524f;border-color:#e0524f}
.da-btn:disabled{opacity:.5;cursor:default}
.da-action-st{margin-top:8px;font-size:14px;font-weight:600;color:rgba(255,255,255,.7)}
.da-action-st.done{color:${T.eye}}
.da-action-st.failed{color:#ffb0b0}
.da-photo-pick{display:flex;align-items:center;gap:14px;margin-top:12px}
.da-photo-prev{width:64px;height:64px;border-radius:12px;object-fit:cover;border:1px solid rgba(255,255,255,.3);flex:none}
.da-photo-prev.empty{display:grid;place-items:center;font-size:26px;background:rgba(255,255,255,.08)}
.da-photo-hint{margin-top:4px;font-size:12.5px;color:rgba(255,255,255,.6)}
.da-typing{align-items:center}
.da-wait{margin-left:8px;font-size:14px;color:rgba(255,255,255,.65);animation:da-pop .3s ease-out}
.da-left{display:flex;align-items:center;gap:10px}
.da-icon-btn{width:40px;height:40px;border-radius:12px;border:0;background:rgba(255,255,255,.12);color:#fff;cursor:pointer;display:grid;place-items:center;transition:background .15s}
.da-icon-btn:hover{background:rgba(255,255,255,.22)}
.da-new:disabled{opacity:.5;cursor:default}
.da-body{flex:1;min-height:0;display:flex;position:relative}
.da-main{flex:1;min-width:0;display:flex;flex-direction:column}
.da-side{width:0;overflow:hidden;flex:none;display:flex;flex-direction:column;border-right:1px solid transparent;transition:width .3s cubic-bezier(.2,.8,.2,1),border-color .3s}
.da-side.open{width:280px;border-right-color:rgba(255,255,255,.12)}
.da-side-title{padding:6px 20px 10px;font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:rgba(255,255,255,.55);white-space:nowrap}
.da-side-list{flex:1;overflow-y:auto;padding:0 10px 16px;min-width:280px}
.da-side-empty{padding:8px 10px;font-size:14px;color:rgba(255,255,255,.5)}
.da-conv{display:flex;align-items:center;gap:6px;padding:9px 10px;border-radius:12px;cursor:pointer;transition:background .15s;margin-bottom:2px}
.da-conv:hover{background:rgba(255,255,255,.09)}
.da-conv.current{background:rgba(92,225,255,.16);cursor:default}
.da-conv-main{flex:1;min-width:0}
.da-conv-title{font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.da-conv-date{font-size:12px;color:rgba(255,255,255,.5);margin-top:2px}
.da-conv-tools{display:flex;gap:2px;opacity:0;transition:opacity .15s}
.da-conv:hover .da-conv-tools,.da-conv.current .da-conv-tools{opacity:1}
.da-conv-tools button{width:28px;height:28px;border:0;border-radius:8px;background:none;color:#fff;cursor:pointer;font-size:14px}
.da-conv-tools button:hover{background:rgba(255,255,255,.15)}
.da-conv-edit{width:100%;padding:6px 8px;border-radius:8px;border:1px solid ${T.eye};background:rgba(0,0,0,.2);color:#fff;font:inherit;font-size:14px;outline:none}
.da-stop{background:#e0524f;animation:da-pop .2s ease-out}
.da-stop:hover{background:#f06663!important}
@media (max-width:900px){.da-side.open{position:absolute;left:0;top:0;bottom:0;z-index:2;background:${T.bg2};box-shadow:8px 0 30px rgba(0,0,0,.35)}}
.da-err-inline{font-size:13px;color:#ffb0b0}
.da-file{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;margin-top:10px;padding:12px 16px;border-radius:14px;border:1px solid rgba(92,225,255,.4);background:rgba(92,225,255,.1);color:#fff;font:inherit;font-size:15px;cursor:pointer;text-align:left}
.da-file:hover{background:rgba(92,225,255,.2)}
.da-file-dl{flex:none;color:${T.eye};font-weight:600}
@media (prefers-reduced-motion:reduce){.da-root *{animation:none!important;transition:none!important}}
`;
