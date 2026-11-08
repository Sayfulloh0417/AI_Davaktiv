import { useEffect, useState } from "react";
import api, { errMsg, fileUrl } from "../api";
import { Avatar, Badge, Empty, Modal, fmtTime, fmtDT, personName } from "../components/ui";
import CameraPanel from "../components/CameraPanel";
import ClearLogsButton from "../components/ClearLogsButton";
import LogModal from "../components/LogModal";
import { useLive } from "../live";
import { useT } from "../i18n";

function Stat({ label, value, color, active, onClick }) {
  return (
    <div
      className="card"
      onClick={onClick}
      style={{
        cursor: onClick ? "pointer" : "default",
        borderTop: `3px solid ${color}`,
        outline: active ? `2px solid ${color}` : "none",
      }}
    >
      <small style={{ opacity: 0.7 }}>{label}</small>
      <div style={{ fontSize: 30, fontWeight: 700, marginTop: 4 }}>{value ?? "—"}</div>
    </div>
  );
}

const st = (s) => String(s || "").toLowerCase();

// Kelmagan xodim haqida to'liq ma'lumot oynasi
function EmployeeModal({ emp, onClose }) {
  const { t } = useT();
  const [last, setLast] = useState(undefined);

  useEffect(() => {
    api.get("/api/attendance", { params: { employee_id: emp.employee_id, limit: 1 } })
      .then((r) => setLast(r.data[0] || null))
      .catch(() => setLast(null));
  }, [emp.employee_id]);

  const rows = [
    [t("dash.empNo"), emp.employee_id_number || "—"],
    [t("dash.position"), emp.position || "—"],
    [t("dash.phone"), emp.phone || "—"],
    [t("dash.workHours"), `${emp.expected_arrival_time || "09:00"} – ${emp.expected_departure_time || "18:00"}`],
    [t("common.status"), <Badge k="absent" />],
    [t("dash.lastSeen"), last === undefined ? "…" : last ? fmtDT(last.timestamp) : t("dash.never")],
  ];

  return (
    <Modal title={emp.full_name} onClose={onClose}>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-start" }}>
        {emp.photo_path
          ? <img src={fileUrl(emp.photo_path)} alt=""
              style={{ width: 170, height: 170, objectFit: "cover", borderRadius: 14 }} />
          : <Avatar name={emp.full_name} size={120} />}
        <div style={{ flex: 1, minWidth: 240 }}>
          {rows.map(([k, v]) => (
            <div key={k} className="row"
              style={{ justifyContent: "space-between", alignItems: "center", padding: "10px 0",
                       borderBottom: "1px solid rgba(127,127,127,.15)" }}>
              <small style={{ opacity: 0.7 }}>{k}</small>
              <b>{v}</b>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

export default function Dashboard() {
  const { t } = useT();
  const { tick, online } = useLive();
  const [data, setData] = useState(null);
  const [logs, setLogs] = useState([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState(null);
  const [empModal, setEmpModal] = useState(null);

  const load = async () => {
    try {
      const r = await api.get("/api/attendance/today");
      setData(r.data);
      const d = r.data.date;
      const ev = await api.get("/api/attendance", { params: { date_from: d, date_to: d, limit: 500 } });
      setLogs(ev.data.filter((l) => l.is_known));
      setErr("");
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  useEffect(() => { load(); }, [tick]);
  useEffect(() => {
    const i = setInterval(load, 60000);
    return () => clearInterval(i);
  }, []);

  // Davomat jurnali: har bir kirish/chiqish alohida qator
  const shown = logs.filter((l) =>
    filter === "all" || filter === "absent" ? true
      : filter === "late" ? st(l.status) === "late"
      : !["late", "early_leave"].includes(st(l.status))
  );
  const unknown = data?.unknown || [];
  const absentList = (data?.employees || []).filter((e) => e.state === "absent");
  const openLog = (l) => setModal({ logs: [l], name: personName(t, l.full_name, l.is_known) });

  const statusBadge = (l) => {
    const s = st(l.status);
    if (s === "late") return <Badge k="late" />;
    if (s === "early_leave") return <Badge k="late">{t("dash.earlyLeave")}</Badge>;
    return s ? <Badge k="present" /> : "—";
  };

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {err && <div className="card" style={{ borderLeft: "4px solid #ef4444" }}>{err}</div>}

      {/* Statistika */}
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))" }}>
        <Stat label={t("dash.total")} value={data?.total} color="#3b82f6"
          active={filter === "all"} onClick={() => setFilter("all")} />
        <Stat label={t("dash.present")} value={data?.present} color="#22c55e"
          active={filter === "present"} onClick={() => setFilter("present")} />
        <Stat label={t("dash.late")} value={data?.late} color="#f59e0b"
          active={filter === "late"} onClick={() => setFilter("late")} />
        <Stat label={t("dash.absent")} value={data?.absent} color="#ef4444"
          active={filter === "absent"} onClick={() => setFilter("absent")} />
        <Stat label={t("dash.unknown")} value={data?.unknown_count} color="#8b5cf6" />
      </div>

      {/* Kameralar + noma'lum shaxslar */}
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit,minmax(360px,1fr))" }}>
        <div className="card">
          <div className="row" style={{ marginBottom: 12, justifyContent: "space-between" }}>
            <b>{t("dash.cameras")}</b>
            <small style={{ opacity: 0.7 }}>{online ? t("live.on") : t("live.off")}</small>
          </div>
          <CameraPanel />
        </div>

        <div className="card">
          <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
            <b>{t("dash.unknownToday")}</b>
            {unknown.length > 0 && <ClearLogsButton kind="unknown" onDone={load} />}
          </div>
          <div className="scroll" style={{ marginTop: 12, maxHeight: 360 }}>
            {!data && <div className="skel" />}
            {data && !unknown.length && <Empty text={t("dash.noUnknown")} />}
            {unknown.slice(0, 30).map((l) => (
              <div key={l.id} className="who click" style={{ padding: "8px 0", cursor: "pointer" }}
                onClick={() => openLog(l)}>
                {l.snapshot_path
                  ? <img className="thumb" src={fileUrl(l.snapshot_path)} alt="" />
                  : <Avatar name="?" size={36} />}
                <div>
                  <b>{personName(t, l.full_name, l.is_known)}</b>
                  <small>{fmtDT(l.timestamp)} · <Badge k={l.direction} /></small>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Davomat jurnali */}
      <div className="card">
        <div className="row" style={{ marginBottom: 12, justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <b>{t("dash.journal")} {data?.date ? `(${data.date})` : ""}</b>
          <div className="row" style={{ gap: 12, alignItems: "center" }}>
            <div className="tabs">
              {[
                ["all", t("common.all")],
                ["present", t("dash.tab.present")],
                ["late", t("dash.tab.late")],
                ["absent", t("dash.tab.absent")],
              ].map(([k, label]) => (
                <button key={k} className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{label}</button>
              ))}
            </div>
            {logs.length > 0 && filter !== "absent" && <ClearLogsButton kind="known" onDone={load} />}
          </div>
        </div>
        <div className="scroll">
          {filter === "absent" && absentList.length > 0 && (
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t("emp.name")}</th>
                  <th>{t("dash.empNo")}</th>
                  <th>{t("dash.phone")}</th>
                  <th>{t("dash.workHours")}</th>
                  <th>{t("common.status")}</th>
                </tr>
              </thead>
              <tbody>
                {absentList.map((e) => (
                  <tr key={e.employee_id} className="click" style={{ cursor: "pointer" }}
                    onClick={() => setEmpModal(e)}>
                    <td>
                      <div className="who">
                        {e.photo_path
                          ? <img className="thumb" src={fileUrl(e.photo_path)} alt="" />
                          : <Avatar name={e.full_name} size={36} />}
                        <div><b>{e.full_name}</b><small>{e.position || "—"}</small></div>
                      </div>
                    </td>
                    <td>{e.employee_id_number || "—"}</td>
                    <td>{e.phone || "—"}</td>
                    <td>{e.expected_arrival_time || "09:00"} – {e.expected_departure_time || "18:00"}</td>
                    <td><Badge k="absent" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {filter === "absent" && data && !absentList.length && <Empty text={t("dash.allArrived")} />}
          {filter !== "absent" && shown.length > 0 && (
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t("emp.name")}</th>
                  <th>{t("dash.direction")}</th>
                  <th>{t("common.status")}</th>
                  <th>{t("dash.time")}</th>
                  <th>{t("dash.accuracy")}</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((l) => (
                  <tr key={l.id} className="click" onClick={() => openLog(l)}>
                    <td>
                      <div className="who">
                        {l.snapshot_path
                          ? <img className="thumb" src={fileUrl(l.snapshot_path)} alt="" />
                          : <Avatar name={l.full_name} size={36} />}
                        <div><b>{l.full_name}</b><small>{l.position || "—"}</small></div>
                      </div>
                    </td>
                    <td><Badge k={l.direction} /></td>
                    <td>{statusBadge(l)}</td>
                    <td><b>{fmtTime(l.timestamp)}</b></td>
                    <td>{Math.round((l.confidence || 0) * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {filter !== "absent" && data && !shown.length && <Empty text={t("dash.noArrivals")} />}
          {!data && !err && <div className="skel" style={{ margin: 20 }} />}
        </div>
      </div>

      {modal && <LogModal logs={modal.logs} name={modal.name} onClose={() => setModal(null)} />}
      {empModal && <EmployeeModal emp={empModal} onClose={() => setEmpModal(null)} />}
    </div>
  );
}
