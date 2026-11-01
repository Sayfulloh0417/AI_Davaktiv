import { Modal, Badge, Empty, fmtDT, personName } from "./ui";
import { fileUrl } from "../api";
import { useT } from "../i18n";

const CAM = { cam_in: "cam.in", cam_out: "cam.out" };

export default function LogModal({ logs, name, onClose }) {
  const { t } = useT();
  const list = (logs || []).filter(Boolean);
  return (
    <Modal wide title={personName(t, name, true)} onClose={onClose}>
      {list.map((l, i) => (
        <div className="logbox" key={l.id ?? i}>
          <div>
            {l.frame_path ? <img className="big" src={fileUrl(l.frame_path)} alt="" />
              : l.snapshot_path ? <img className="big" src={fileUrl(l.snapshot_path)} alt="" />
              : <Empty text={t("common.noPhoto")} />}
          </div>
          <div>
            {l.snapshot_path && l.frame_path && <img className="face" src={fileUrl(l.snapshot_path)} alt="" onError={(e) => (e.target.style.display = "none")} />}
            <div className="kv"><span>{t("common.person")}</span><b>{l.is_known === false ? t("common.unknown") : t("common.known")}</b></div>
            <div className="kv"><span>{t("common.time")}</span><b>{fmtDT(l.timestamp)}</b></div>
            <div className="kv"><span>{t("common.direction")}</span><Badge k={l.direction} /></div>
            {l.status && <div className="kv"><span>{t("common.status")}</span><Badge k={l.status} /></div>}
            <div className="kv"><span>{t("common.accuracy")}</span><b>{l.confidence != null ? Math.round(l.confidence * 100) + "%" : "—"}</b></div>
            <div className="kv"><span>{t("cam.label")}</span><b>{CAM[l.camera_id] ? t(CAM[l.camera_id]) : (l.camera_id || "—")}</b></div>
          </div>
        </div>
      ))}
      {!list.length && <Empty text={t("log.none")} />}
    </Modal>
  );
}
