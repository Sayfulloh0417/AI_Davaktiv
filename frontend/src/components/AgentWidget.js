import { useState, useRef, useEffect, useCallback } from "react";

const API_URL =
  (typeof process !== "undefined" && process.env && process.env.REACT_APP_API_URL) ||
  "http://localhost:8000";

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
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.length > 4 && p.startsWith("**") && p.endsWith("**") ? (
          <strong key={i}>{p.slice(2, -2)}</strong>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </>
  );
}

export default function AgentWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const endRef = useRef(null);

  const send = useCallback(
    async (raw) => {
      const text = (raw || "").trim();
      if (!text || loading) return;
      setMessages((m) => [...m, { role: "user", text }]);
      setInput("");
      setLoading(true);
      let reply;
      try {
        const res = await fetch(`${API_URL}/api/agent/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text }),
        });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        reply = data.reply || "Javob bo'sh keldi.";
      } catch (e) {
        reply = "Serverga ulanib bo'lmadi. Backend (localhost:8000) ishga tushganini tekshiring.";
      }
      setMessages((m) => [...m, { role: "bot", text: reply }]);
      setLoading(false);
    },
    [loading]
  );

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const t = setTimeout(() => inputRef.current && inputRef.current.focus(), 350);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [open]);

  useEffect(() => {
    if (endRef.current) endRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  useEffect(() => {
    if (open && !loading && inputRef.current) inputRef.current.focus();
  }, [loading, open]);

  return (
    <div className="da-root">
      <style>{CSS}</style>
      {!open && (
        <button className="da-fab" onClick={() => setOpen(true)} aria-label="AI yordamchini ochish">
          <Robot />
        </button>
      )}
      {open && (
        <div className="da-overlay" role="dialog" aria-modal="true" aria-label="DavAktiv yordamchisi">
          <div className="da-top">
            <div className="da-left">
              {messages.length > 0 && (
                <button className="da-new" onClick={() => setMessages([])}>
                  Yangi suhbat
                </button>
              )}
            </div>
            <div className="da-pill">
              <span className="da-dot" />
              DavAktiv yordamchisi
            </div>
            <button className="da-close" onClick={() => setOpen(false)} aria-label="Yopish">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M3 3l12 12M15 3L3 15" />
              </svg>
            </button>
          </div>
          <div className="da-scroll">
            <div className="da-wrap da-scroll-inner">
              {messages.length === 0 && (
                <div className="da-intro">
                  <h2 className="da-hello">Salom! Men DavAktiv yordamchisiman 👋</h2>
                  <p className="da-sub">Xodimlar davomati haqida so'rang — ma'lumotlar bazasidan topib beraman.</p>
                  <div className="da-chips">
                    {SUGGESTIONS.map((s) => (
                      <button key={s} className="da-chip" onClick={() => send(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={"da-msg " + m.role}>
                  <RichText text={m.text} />
                </div>
              ))}
              {loading && (
                <div className="da-msg bot" aria-label="Yozmoqda">
                  <div className="da-typing">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>
          </div>
          <div className="da-wrap da-foot">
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
              <button className="da-send" type="submit" disabled={!input.trim() || loading} aria-label="Yuborish">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 2L11 13" />
                  <path d="M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
            </form>
          </div>
          <div className="da-chat-robot">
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
@media (prefers-reduced-motion:reduce){.da-root *{animation:none!important;transition:none!important}}
`;
