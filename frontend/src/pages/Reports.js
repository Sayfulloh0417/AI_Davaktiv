import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from "recharts";
import api, { fileUrl } from "../api";
import { Icon, Avatar, Empty } from "../components/ui";
import { useT } from "../i18n";

const iso = (d) => d.toISOString().slice(0, 10);
const weekdays = (a, b) => { let n = 0; for (let d = new Date(a); d <= new Date(b); d.setDate(d.getDate() + 1)) if (d.getDay() % 6) n++; return n || 1; };

export default function Reports() {
  const { t } = useT();
  const now = new Date();
  const [from, setFrom] = useState(iso(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(iso(now));
  const [data, setData] = useState(null);

  useEffect(() => { setData(null); api.get("/api/attendance/report", { params: { date_from: from, date_to: to } }).then((r) => setData(r.data)); }, [from, to]);

  const wd = weekdays(from, to);
  const rows = (data?.employees || []).map((e) => ({ ...e, rate: Math.min(100, Math.round((e.days_present / wd) * 100)) }));

  const csv = () => {
    const head = t("rep.csvHead") + "\n";
    const body = rows.map((r) => `"${r.full_name}","${r.position || ""}",${r.days_present},${r.days_late},${wd},${r.rate}%`).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + head + body], { type: "text/csv" }));
    a.download = `${t("rep.file")}_${from}_${to}.csv`; a.click();
  };

  return (
    <>
      <div className="row spread" style={{ marginBottom: 18 }}>
        <div className="row">
          <label className="f">{t("rep.from")}<input className="inp" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="f">{t("rep.to")}<input className="inp" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
        <button className="btn primary" onClick={csv} disabled={!rows.length}><Icon n="download" size={18} />{t("rep.csv")}</button>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <h3>{t("rep.chart")}</h3>
        <div style={{ height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={rows} margin={{ left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--line)" />
              <XAxis dataKey="full_name" tick={{ fontSize: 12, fill: "var(--muted)" }} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "var(--muted)" }} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: "var(--hover)" }} contentStyle={{ borderRadius: 12, border: 0 }} />
              <Legend />
              <Bar dataKey="days_present" name={t("rep.came")} fill="#6366f1" radius={[6, 6, 0, 0]} />
              <Bar dataKey="days_late" name={t("rep.late")} fill="#f59e0b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h3>{t("rep.byEmp")} <small>({wd} {t("rep.workDays")})</small></h3>
        <div className="scroll">
          <table className="tbl">
            <thead><tr><th>{t("emp.name")}</th><th>{t("rep.came")}</th><th>{t("rep.late")}</th><th>{t("rep.attendance")}</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.employee_id}>
                  <td><div className="who"><Avatar name={r.full_name} src={r.photo_path ? fileUrl(r.photo_path) : undefined} size={36} /><div><b>{r.full_name}</b><small>{r.position || "—"}</small></div></div></td>
                  <td>{r.days_present} {t("rep.days")}</td>
                  <td>{r.days_late ? <span className="badge warn">{r.days_late} {t("rep.days")}</span> : <span className="badge ok">0</span>}</td>
                  <td><div className="row"><div className="bar"><i style={{ width: r.rate + "%" }} /></div><b>{r.rate}%</b></div></td>
                </tr>
              ))}
            </tbody>
          </table>
          {data && !rows.length && <Empty />}
          {!data && <div className="skel" style={{ margin: 20 }} />}
        </div>
      </div>
    </>
  );
}
