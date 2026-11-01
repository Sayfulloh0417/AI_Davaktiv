import { useEffect, useState } from "react";
import api, { fileUrl } from "../api";
import { Avatar, Badge, Empty, fmtDT, today, personName } from "../components/ui";
import LogModal from "../components/LogModal";
import ClearLogsButton from "../components/ClearLogsButton";
import { useT } from "../i18n";

export default function Attendance() {
  const { t } = useT();
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [emp, setEmp] = useState("");
  const [onlyLate, setOnlyLate] = useState(false);
  const [emps, setEmps] = useState([]);
  const [rows, setRows] = useState(null);
  const [img, setImg] = useState(null);
  const [ver, setVer] = useState(0);

  useEffect(() => { api.get("/api/employees").then((r) => setEmps(r.data)); }, []);
  useEffect(() => {
    setRows(null);
    const params = { date_from: from, date_to: to, limit: 500 };
    const req = onlyLate ? api.get("/api/attendance/late", { params }) : api.get("/api/attendance", { params: { ...params, employee_id: emp || undefined } });
    req.then((r) => setRows(emp && onlyLate ? r.data.filter((x) => String(x.employee_id) === emp) : r.data));
  }, [from, to, emp, onlyLate, ver]);

  return (
    <div className="card">
      <div className="row" style={{ marginBottom: 16 }}>
        <label className="f">{t("rep.from")}<input className="inp" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="f">{t("rep.to")}<input className="inp" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <label className="f">{t("emp.name")}
          <select className="inp" value={emp} onChange={(e) => setEmp(e.target.value)}>
            <option value="">{t("common.all")}</option>
            {emps.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
          </select>
        </label>
        <div style={{ marginTop: 20, marginLeft: "auto" }}><ClearLogsButton onDone={() => setVer((v) => v + 1)} /></div>
        <div className="tabs" style={{ marginTop: 20 }}>
          <button className={!onlyLate ? "on" : ""} onClick={() => setOnlyLate(false)}>{t("common.all")}</button>
          <button className={onlyLate ? "on" : ""} onClick={() => setOnlyLate(true)}>{t("att.onlyLate")}</button>
        </div>
      </div>
      <div className="scroll">
        <table className="tbl">
          <thead><tr><th>{t("common.time")}</th><th>{t("emp.name")}</th><th>{t("common.direction")}</th><th>{t("common.status")}</th><th>{t("common.accuracy")}</th><th>{t("common.photo")}</th></tr></thead>
          <tbody>
            {(rows || []).map((l) => {
              const nm = personName(t, l.full_name, l.is_known);
              return (
                <tr key={l.id} className="click" onClick={() => setImg(l)}>
                  <td style={{ whiteSpace: "nowrap" }}>{fmtDT(l.timestamp)}</td>
                  <td><div className="who"><Avatar name={nm || "?"} size={36} /><div><b>{nm}</b><small>{l.position || "—"}</small></div></div></td>
                  <td><Badge k={l.direction} /></td>
                  <td>{l.status ? <Badge k={l.status} /> : "—"}</td>
                  <td>{l.confidence != null ? Math.round(l.confidence * 100) + "%" : "—"}</td>
                  <td>{l.snapshot_path ? <img className="thumb" src={fileUrl(l.snapshot_path)} alt="" onClick={() => setImg(l)} /> : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows && !rows.length && <Empty text={t("att.empty")} />}
        {!rows && <div className="skel" style={{ margin: 20 }} />}
      </div>
      {img && <LogModal logs={[img]} name={img.full_name} onClose={() => setImg(null)} />}
    </div>
  );
}
