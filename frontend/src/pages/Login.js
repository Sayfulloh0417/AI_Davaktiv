import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { errMsg } from "../api";
import { Icon } from "../components/ui";
import { useT } from "../i18n";

export default function Login() {
  const { t } = useT();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const { data } = await api.post("/api/auth/login", { email, password });
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("role", data.role || "");
      localStorage.setItem("full_name", data.full_name || "");
      nav("/");
    } catch (e) { setErr(e.response?.status === 401 ? t("login.bad") : errMsg(e)); }
    setBusy(false);
  };

  return (
    <div className="login">
      <div className="login-l">
        <div className="brand"><div className="logo"><Icon n="shield" size={22} /></div><span>FaceGuard</span></div>
        <div>
          <h2>{t("login.title")}</h2>
          <p>{t("login.desc")}</p>
        </div>
        <small style={{ color: "#8b97b6" }}>© FaceGuard</small>
      </div>
      <div className="login-r">
        <form onSubmit={submit}>
          <div><h1>{t("login.welcome")}</h1><small>{t("login.enter")}</small></div>
          {err && <div className="err-box">{err}</div>}
          <label className="f">{t("login.email")}<input className="inp" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@example.uz" /></label>
          <label className="f">{t("login.password")}<input className="inp" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></label>
          <button className="btn primary" style={{ justifyContent: "center", padding: 13 }} disabled={busy}>{busy ? t("login.busy") : t("login.submit")}</button>
        </form>
      </div>
    </div>
  );
}
