import { createContext, useContext, useState, useCallback } from "react";
import { dict as base } from "./dict";
import { extra } from "./dict_ui";
import { more } from "./dict_more";
import { more2 } from "./dict_more2";
import { dash } from "./dict_dash";
const dict = Object.fromEntries(Object.keys(base).map((l) => [l, { ...base[l], ...(extra[l] || {}), ...(more[l] || {}), ...(more2[l] || {}), ...(dash[l] || {}) }]));

export const LANGS = { uz: "O'zbekcha", ru: "Русский", en: "English" };
export const LOCALES = { uz: "uz-UZ", ru: "ru-RU", en: "en-GB" };

const Ctx = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(localStorage.getItem("lang") || "uz");
  const setLang = (l) => { localStorage.setItem("lang", l); setLangState(l); };
  const t = useCallback((key, params = {}) => {
    let s = dict[lang]?.[key] ?? dict.uz[key] ?? key;
    Object.entries(params).forEach(([k, v]) => { s = s.split(`{${k}}`).join(v); });
    return s;
  }, [lang]);
  return <Ctx.Provider value={{ lang, setLang, t, locale: LOCALES[lang] }}>{children}</Ctx.Provider>;
}

export const useT = () => useContext(Ctx);

export function LangSwitcher() {
  const { lang, setLang } = useT();
  return (
    <select value={lang} onChange={(e) => setLang(e.target.value)} className="btn" style={{ padding: "6px 10px" }}>
      {Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select>
  );
}

export function LangFloat() {
  const { lang, setLang } = useT();
  const box = {
    position: "fixed", right: 20, bottom: 20, zIndex: 3000,
    display: "flex", gap: 2, padding: 3, borderRadius: 12,
    background: "rgba(124,92,240,.12)", border: "1px solid rgba(124,92,240,.35)",
    backdropFilter: "blur(6px)",
  };
  const btn = (active) => ({
    border: "none", cursor: "pointer", padding: "6px 12px", borderRadius: 9,
    fontWeight: 700, fontSize: 13,
    background: active ? "#7c5cf0" : "transparent",
    color: active ? "var(--text-on-color)" : "inherit",
  });
  return (
    <div style={box}>
      {Object.keys(LANGS).map((k) => (
        <button key={k} style={btn(lang === k)} title={LANGS[k]} onClick={() => setLang(k)}>
          {k.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export function LangSeg() {
  const { lang, setLang } = useT();
  return (
    <div className="seg">
      {Object.keys(LANGS).map((k) => (
        <button key={k} title={LANGS[k]} className={lang === k ? "on" : ""} onClick={() => setLang(k)}>{k.toUpperCase()}</button>
      ))}
    </div>
  );
}
