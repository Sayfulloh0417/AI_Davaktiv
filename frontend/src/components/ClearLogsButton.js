import { useState } from "react";
import api, { errMsg } from "../api";
import { Icon, Modal, useToast } from "./ui";
import { useT } from "../i18n";

// kind: "all" | "known" (faqat xodimlar) | "unknown" (faqat noma'lumlar)
const KEYS = {
  all: ["log.clear", "log.clear.title", "log.clear.ask"],
  known: ["log.clearKnown", "log.clearKnown.title", "log.clearKnown.ask"],
  unknown: ["log.clearUnknown", "log.clearUnknown.title", "log.clearUnknown.ask"],
};

export default function ClearLogsButton({ kind = "all", onDone }) {
  const toast = useToast();
  const { t } = useT();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [label, title, question] = KEYS[kind] || KEYS.all;

  const clear = async () => {
    setBusy(true);
    try {
      const { data } = await api.delete("/api/attendance/clear", { params: { kind } });
      toast(t("log.clear.done", { n: data.deleted_logs }));
      setAsk(false);
      onDone && onDone();
    } catch (e) { toast(errMsg(e), "err"); }
    setBusy(false);
  };

  return (
    <>
      <button className="btn" style={{ color: "var(--danger)" }} onClick={() => setAsk(true)}>
        <Icon n="trash" size={18} />{t(label)}
      </button>
      {ask && (
        <Modal title={t(title)} onClose={() => setAsk(false)}>
          <p style={{ marginBottom: 18, lineHeight: 1.6 }}>{t(question)}</p>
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
