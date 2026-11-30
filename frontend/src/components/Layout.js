import AgentWidget from "./AgentWidget";
import ImageLightbox from "./ImageLightbox";
import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "./ui";
import { useLive } from "../live";
import { useT, LangSeg } from "../i18n";

// true: sidebar hamma sahifalarda yashirin (chap chetga borganda chiqadi).
// false: faqat bosh sahifada yashirin, boshqa sahifalarda doim ko'rinib turadi.
const HIDE_SIDEBAR_EVERYWHERE = true;

const NAV = [
  { to: "/", n: "dashboard", k: "nav.home" },
  { to: "/employees", n: "users", k: "nav.employees" },
  { to: "/attendance", n: "log", k: "nav.attendance" },
  { to: "/reports", n: "chart", k: "nav.reports" },
];

export default function Layout() {
  const nav = useNavigate();
  const loc = useLocation();
  const { t, locale } = useT();
  const { online } = useLive();
  const [now, setNow] = useState(new Date());
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const name = localStorage.getItem("full_name") || "Admin";
  const role = localStorage.getItem("role") || "";
  const isHome = loc.pathname === "/";
  const autoHide = HIDE_SIDEBAR_EVERYWHERE || isHome;

  useEffect(() => { const i = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(i); }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => setOpen(false), [loc.pathname]);

  const show = () => { clearTimeout(timer.current); setOpen(true); };
  const hide = (ms = 250) => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), ms); };

  const toggle = () => {
    const x = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = x; localStorage.setItem("theme", x); setTheme(x);
  };
  const logout = () => { localStorage.clear(); nav("/login"); };
  const title = NAV.find((x) => (x.to === "/" ? isHome : loc.pathname.startsWith(x.to)));

  return (
    <div className={"app" + (isHome ? " home" : "")}>
      {autoHide && <div className="edge" onMouseEnter={show} onMouseLeave={() => hide(400)} onClick={show} />}
      <aside className={"side" + (autoHide ? " float" + (open ? " open" : "") : "")} onMouseEnter={show} onMouseLeave={() => hide()}>
        <div className="brand"><div className="logo"><Icon n="shield" size={22} /></div><span>FaceGuard</span>
    </div>
        <nav>
          {NAV.map((x) => (
            <NavLink key={x.to} to={x.to} end={x.to === "/"} onClick={() => setOpen(false)} className={({ isActive }) => "nav" + (isActive ? " active" : "")}>
              <Icon n={x.n} /><span>{t(x.k)}</span>
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <div className={"live-pill " + (online ? "on" : "off")}><i />{online ? t("live.on") : t("live.off")}
    </div>
          <div className="me"><div><b>{name}</b><small>{role}</small>
    </div>
            <button className="icon-btn" title={t("nav.logout")} onClick={logout}><Icon n="logout" /></button>
    </div>
    </div>
      </aside>
      <main className="main">
        <header className="top">
          <h1>{title ? t(title.k) : ""}</h1>
          <div className="top-r">
            <LangSeg />
            <div className="clock"><b>{now.toLocaleTimeString(locale)}</b>
              <small>{now.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })}</small>
    </div>
            <button className="icon-btn round" onClick={toggle}><Icon n={theme === "dark" ? "sun" : "moon"} /></button>
          </div>
        </header>
        <div className="page"><Outlet /><ImageLightbox /></div>
      <AgentWidget />
      </main>
    </div>
  );
}
