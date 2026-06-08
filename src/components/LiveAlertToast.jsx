import { useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { createDashboardWebSocket } from "../utils/websocket";

function LiveAlertToast() {
  const [alert, setAlert] = useState(null);
  const timerRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    socketRef.current = createDashboardWebSocket({
      onMessage: (data) => {
        if (data?.alert_created) {
          setAlert({
            alert_type: data.alert_type,
            worker_name: data.worker_name,
            zone_name: data.zone_name,
            zone_code: data.zone_code,
            message: `${data.worker_name} triggered ${formatText(
              data.alert_type
            )} in ${data.zone_name}`,
          });

          if (timerRef.current) {
            clearTimeout(timerRef.current);
          }

          timerRef.current = setTimeout(() => {
            setAlert(null);
          }, 5000);
        }
      },
    });

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);

  if (!alert) return null;

  return (
    <div style={styles.toast}>
      <div style={styles.iconBox}>
        <AlertTriangle size={22} />
      </div>

      <div style={{ flex: 1 }}>
        <h3 style={styles.title}>{formatText(alert.alert_type)}</h3>

        <p style={styles.message}>{alert.message}</p>

        <p style={styles.meta}>
          Zone: {alert.zone_name || alert.zone_code || "-"}
        </p>
      </div>

      <button onClick={() => setAlert(null)} style={styles.closeButton}>
        ×
      </button>
    </div>
  );
}

function formatText(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const styles = {
  toast: {
    position: "fixed",
    top: "24px",
    right: "24px",
    width: "360px",
    background: "linear-gradient(180deg, #0f172a, #020617)",
    border: "1px solid #ef4444",
    borderRadius: "18px",
    padding: "16px",
    display: "flex",
    gap: "14px",
    zIndex: 99999,
    boxShadow: "0 20px 45px rgba(0,0,0,0.45)",
  },

  iconBox: {
    width: "46px",
    height: "46px",
    borderRadius: "14px",
    background: "rgba(239,68,68,0.15)",
    color: "#ef4444",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    color: "white",
    margin: 0,
    fontSize: "15px",
  },

  message: {
    color: "#cbd5e1",
    fontSize: "13px",
    marginTop: "6px",
  },

  meta: {
    color: "#94a3b8",
    fontSize: "12px",
    marginTop: "8px",
  },

  closeButton: {
    background: "transparent",
    color: "#94a3b8",
    border: "none",
    fontSize: "20px",
    cursor: "pointer",
  },
};

export default LiveAlertToast;