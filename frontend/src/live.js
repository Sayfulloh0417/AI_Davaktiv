import { createContext, useContext, useEffect, useRef, useState } from "react";
import { WS_URL } from "./config";
import { useToast, personName } from "./components/ui";
import { useT } from "./i18n";

const Ctx = createContext({ events: [], tick: 0, online: false });
export const useLive = () => useContext(Ctx);

export function LiveProvider({ children }) {
  const [events, setEvents] = useState([]);
  const [tick, setTick] = useState(0);
  const [online, setOnline] = useState(false);
  const toast = useToast();
  const { t } = useT();
  const tRef = useRef(t);
  tRef.current = t;
  const clearEvents = () => setEvents([]);

  useEffect(() => {
    let ws, timer, ping, closed = false;
    const connect = () => {
      ws = new WebSocket(WS_URL);
      ws.onopen = () => { setOnline(true); ping = setInterval(() => ws.readyState === 1 && ws.send("ping"), 25000); };
      ws.onclose = () => { setOnline(false); clearInterval(ping); if (!closed) timer = setTimeout(connect, 3000); };
      ws.onmessage = (m) => {
        try {
          const d = JSON.parse(m.data);
          if (d.type === "attendance") {
            setEvents((e) => [d, ...e].slice(0, 30));
            setTick((n) => n + 1);
            const tt = tRef.current;
            const name = personName(tt, d.name, d.is_known);
            const act = d.direction === "entry" ? tt("dir.arrived") : tt("dir.left");
            toast(`${name} ${act}`, d.is_known === false ? "err" : d.status === "late" ? "warn" : "ok");
          }
        } catch {}
      };
    };
    connect();
    return () => { closed = true; clearTimeout(timer); clearInterval(ping); ws && ws.close(); };
    // eslint-disable-next-line
  }, []);

  return <Ctx.Provider value={{ events, tick, online, clearEvents }}>{children}</Ctx.Provider>;
}
