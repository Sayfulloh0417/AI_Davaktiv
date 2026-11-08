import { useState } from "react";
import api, { errMsg } from "../api";
import { Icon, Modal, useToast } from "./ui";
import { useT } from "../i18n";

export default function ClearLogsButton({ onDone }) {
  const toast = useToast();
  const { t } = useT();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);

  const clear = async () => {
    setBusy(true);
    try {
      const { data } = await api.delete("/api/attendance/clear");
      toast(t("log.clear.done", { n: data.deleted_logs }));
      setAsk(false);
      onDone && onDone();
    } catch (e) { toast(errMsg(e), "err"); }
    setBusy(false);
  };

  return (
    <>
      <button className="btn" style={{ color: "var(--danger)" }} onClick={() => setAsk(true)}>
        <Icon n="trash" size={18} />{t("log.clear")}
      </button>
      {ask && (
        <Modal title={t("log.clear.title")} onClose={() => setAsk(false)}>
          <p style={{ marginBottom: 18, lineHeight: 1.6 }}>{t("log.clear.ask")}</p>
          <div className="row" style={{ justifyContent: "flex-end" }}>
            <button className="btn" onClick={() => setAsk(false)}>{t("common.no")}</button>
            <button className="btn danger" onClick={clear} disabled={busy}>
              {busy ? t("common.deleting") : t("common.yes_delete")}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
