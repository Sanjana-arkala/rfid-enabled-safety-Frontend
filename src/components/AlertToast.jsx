import { AlertTriangle, ShieldAlert } from "lucide-react";

function AlertToast({ alert, onClose }) {
  if (!alert) return null;

  const severity = String(
    alert.severity || "medium"
  ).toLowerCase();

  const isCritical =
    severity === "critical" ||
    severity === "high";

  return (
    <div
      style={{
        ...styles.container,
        borderColor: isCritical
          ? "#ef4444"
          : "#f59e0b",
      }}
    >
      <div
        style={{
          ...styles.iconBox,
          background: isCritical
            ? "rgba(239,68,68,0.15)"
            : "rgba(245,158,11,0.15)",
          color: isCritical
            ? "#ef4444"
            : "#f59e0b",
        }}
      >
        {isCritical ? (
          <ShieldAlert size={20} />
        ) : (
          <AlertTriangle size={20} />
        )}
      </div>

      <div style={styles.content}>
        <h4 style={styles.title}>
          {formatText(
            alert.alert_type || "alert"
          )}
        </h4>

        <p style={styles.message}>
          {alert.message}
        </p>

        <div style={styles.meta}>
          <span>
            Worker:{" "}
            {alert.worker_name || "-"}
          </span>

          <span>
            Zone: {alert.zone_code || "-"}
          </span>
        </div>
      </div>

      <button
        onClick={onClose}
        style={styles.closeButton}
      >
        ×
      </button>
    </div>
  );
}

function formatText(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) =>
      char.toUpperCase()
    );
}

const styles = {
  container: {
    position: "fixed",
    top: "24px",
    right: "24px",
    width: "360px",
    background:
      "linear-gradient(180deg, #0f172a, #020617)",
    border: "1px solid",
    borderRadius: "18px",
    padding: "16px",
    display: "flex",
    gap: "14px",
    zIndex: 99999,
    boxShadow:
      "0 20px 45px rgba(0,0,0,0.45)",
    animation: "slideIn 0.3s ease",
  },

  iconBox: {
    width: "44px",
    height: "44px",
    borderRadius: "12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  content: {
    flex: 1,
  },

  title: {
    color: "white",
    margin: 0,
    marginBottom: "6px",
    fontSize: "15px",
  },

  message: {
    color: "#cbd5e1",
    margin: 0,
    fontSize: "13px",
    lineHeight: 1.5,
  },

  meta: {
    marginTop: "10px",
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
    fontSize: "12px",
    color: "#94a3b8",
  },

  closeButton: {
    background: "transparent",
    border: "none",
    color: "#94a3b8",
    fontSize: "18px",
    cursor: "pointer",
  },
};

export default AlertToast;