import { useEffect, useState } from "react";
import api from "../api";
import { Icon } from "./ui";
import { useT } from "../i18n";

function Feed({ cam, title, tag }) {
  const { t } = useT();
  const [url, setUrl] = useState(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    let alive = true, prev = null;
    const loop = async () => {
      while (alive) {
        try {
          const r = await api.get(`/api/camera/snapshot/${cam}`, { responseType: "blob" });
          if (!alive) break;
          const u = URL.createObjectURL(r.data);
          setUrl(u); setErr(false);
          if (prev) URL.revokeObjectURL(prev);
          prev = u;
        } catch { if (alive) setErr(true); await new Promise((r) => setTimeout(r, 1500)); }
        await new Promise((r) => setTimeout(r, 120));
      }
    };
    loop();
    return () => { alive = false; if (prev) URL.revokeObjectURL(prev); };
  }, [cam]);

  return (
    <div className="cam">
      <div className="cam-h"><b>{title}</b><span className={"badge " + (err ? "bad" : "ok")}>{err ? t("cam.signalLost") : t("cam.liveBadge")}</span><span className="badge info">{tag}</span></div>
      <div className="cam-v">
        {url && !err ? <img src={url} alt={title} /> : <div className="empty">{err ? t("cam.noSignal") : t("cam.connecting")}</div>}
      </div>
    </div>
  );
}

export default function CameraPanel() {
  const { t } = useT();
  const [open, setOpen] = useState(false);

  const toggle = async () => {
    if (!open) { try { await api.post("/api/camera/start"); } catch {} }
    setOpen(!open);
  };

  return (
    <div className="card" style={{ marginBottom: 18 }}>
      <div className="row spread">
        <h3 style={{ margin: 0 }}>{t("cam.title")} {open && <small>· {t("cam.live")}</small>}</h3>
        <button className={"btn " + (open ? "" : "primary")} onClick={toggle}>
          <Icon n={open ? "close" : "camera"} size={18} />{open ? t("cam.close") : t("cam.open")}
        </button>
      </div>
      {open && (
        <div className="cams">
          <Feed cam="cam_in" title={t("cam.in")} tag={t("dir.arrived")} />
          <Feed cam="cam_out" title={t("cam.out")} tag={t("dir.left")} />
        </div>
      )}
    </div>
  );
}
