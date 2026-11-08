import { useEffect, useState } from "react";
import api, { errMsg, fileUrl } from "../api";
import { Avatar, Badge, Empty, fmtTime, fmtDT, personName } from "../components/ui";
import CameraPanel from "../components/CameraPanel";
import LogModal from "../components/LogModal";
import { useLive } from "../live";
import { useT } from "../i18n";

function Stat({ label, value, color, active, onClick }) {
  return (
    <div
      className="card click"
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

export default function Dashboard() {
  const { t } = useT();
  const { tick, online } = useLive();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState(null);

  // Tarjima kaliti bo'lmasa, zaxira matnni ko'rsatadi
  const L = (k, fb) => {
    const v = t(k);
    return v && v !== k ? v : fb;
  };

  const load = () =>
    api
      .get("/api/attendance/today")
      .then((r) => { setData(r.data); setErr(""); })
      .catch((e) => setErr(errMsg(e)));

  // Birinchi yuklash, har yangi hodisada va har 60 soniyada yangilash
  useEffect(() => { load(); }, [tick]);
  useEffect(() => {
    const i = setInterval(load, 60000);
    return () => clearInterval(i);
  }, []);

  const employees = data?.employees || [];
  const shown = filter === "all" ? employees : employees.filter((e) => e.state === filter);
  const unknown = data?.unknown || [];

  const openEmp = (e) => {
    const logs = [e.log, e.out_log].filter(Boolean);
    if (logs.length) setModal({ logs, name: e.full_name });
  };
  const openUnknown = (l) =>
    setModal({ logs: [l], name: personName(t, l.full_name, l.is_known) });

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {err && (
        <div className="card" style={{ borderLeft: "4px solid #ef4444" }}>
          {err}
        </div>
      )}

      {/* Statistika kartalari */}
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))" }}>
        <Stat label={L("dash.total", "Jami xodimlar")} value={data?.total} color="#3b82f6"
          active={filter === "all"} onClick={() => setFilter("all")} />
        <Stat label={L("dash.present", "Vaqtida kelgan")} value={data?.present} color="#22c55e"
          active={filter === "present"} onClick={() => setFilter("present")} />
        <Stat label={L("dash.late", "Kechikkan")} value={data?.late} color="#f59e0b"
          active={filter === "late"} onClick={() => setFilter("late")} />
        <Stat label={L("dash.absent", "Kelmagan")} value={data?.absent} color="#ef4444"
          active={filter === "absent"} onClick={() => setFilter("absent")} />
        <Stat label={L("dash.unknown", "Noma'lum shaxslar")} value={data?.unknown_count} color="#8b5cf6" />
      </div>

      {/* Kamera + Noma'lum shaxslar */}
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit,minmax(360px,1fr))" }}>
        <div className="card">
          <div className="row" style={{ marginBottom: 12, justifyContent: "space-between" }}>
            <b>{L("dash.cameras", "Kameralar")}</b>
            <small style={{ opacity: 0.7 }}>{online ? t("live.on") : t("live.off")}</small>
          </div>
          <CameraPanel />
        </div>

        <div className="card">
          <b>{L("dash.unknownToday", "Bugungi noma'lum shaxslar")}</b>
          <div className="scroll" style={{ marginTop: 12, maxHeight: 360 }}>
            {!data && <div className="skel" />}
            {data && !unknown.length && <Empty text={L("dash.noUnknown", "Noma'lum shaxs yo'q")} />}
            {unknown.slice(0, 20).map((l) => (
              <div key={l.id} className="who click" style={{ padding: "8px 0", cursor: "pointer" }}
                onClick={() => openUnknown(l)}>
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

      {/* Xodimlar jadvali */}
      <div className="card">
        <div className="row" style={{ marginBottom: 12, justifyContent: "space-between" }}>
          <b>{L("dash.today", "Bugungi davomat")} {data?.date ? `(${data.date})` : ""}</b>
          <div className="tabs">
            {[
              ["all", t("common.all")],
              ["present", L("dash.present", "Vaqtida")],
              ["late", L("dash.late", "Kechikkan")],
              ["absent", L("dash.absent", "Kelmagan")],
            ].map(([k, label]) => (
              <button key={k} className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{label}</button>
            ))}
          </div>
        </div>
        <div className="scroll">
          <table className="tbl">
            <thead>
              <tr>
                <th>{t("emp.name")}</th>
                <th>{t("common.status")}</th>
                <th>{L("dash.arrived", "Kelgan vaqti")}</th>
                <th>{L("dash.left", "Ketgan vaqti")}</th>
                <th>{L("dash.expected", "Kutilgan vaqt")}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((e) => (
                <tr key={e.employee_id} className="click" onClick={() => openEmp(e)}>
                  <td>
                    <div className="who">
                      <Avatar name={e.full_name} size={36} />
                      <div><b>{e.full_name}</b><small>{e.position || "—"}</small></div>
                    </div>
                  </td>
                  <td><Badge k={e.state} /></td>
                  <td>{e.arrived_at ? fmtTime(e.arrived_at) : "—"}</td>
                  <td>{e.left_at ? fmtTime(e.left_at) : "—"}</td>
                  <td>{e.expected_arrival_time || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data && !shown.length && <Empty text={t("common.empty")} />}
          {!data && !err && <div className="skel" style={{ margin: 20 }} />}
        </div>
      </div>

      {modal && <LogModal logs={modal.logs} name={modal.name} onClose={() => setModal(null)} />}
    </div>
  );
}
