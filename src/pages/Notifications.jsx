import { useEffect, useState } from "react";
import api from "../api/axios";
import { Bell, Mail, MessageSquare, RefreshCw, Send } from "lucide-react";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setMessage("");

      const response = await api.get("/notifications/");
      setNotifications(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Failed to load notifications:", error);
      setMessage("Failed to load notification logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const emailCount = notifications.filter(
    (item) => String(item.notification_type).toLowerCase() === "email"
  ).length;

  const smsCount = notifications.filter(
    (item) => String(item.notification_type).toLowerCase() === "sms"
  ).length;

  const sentCount = notifications.filter((item) =>
    ["sent", "delivered"].includes(String(item.delivery_status).toLowerCase())
  ).length;

  const failedCount = notifications.filter(
    (item) => String(item.delivery_status).toLowerCase() === "failed"
  ).length;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notification Center</h1>
          <p className="page-subtitle">
            View simulated email and SMS delivery logs for safety alerts.
          </p>
        </div>

        <button onClick={loadNotifications} className="primary-button">
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {message && <div style={styles.messageBox}>{message}</div>}

      <div className="responsive-grid-5">
        <KpiCard
          title="Total Notifications"
          value={notifications.length}
          color="var(--primary-color)"
          icon={<Bell size={22} />}
        />

        <KpiCard
          title="Email Logs"
          value={emailCount}
          color="var(--success-color)"
          icon={<Mail size={22} />}
        />

        <KpiCard
          title="SMS Logs"
          value={smsCount}
          color="var(--orange-color)"
          icon={<MessageSquare size={22} />}
        />

        <KpiCard
          title="Sent / Delivered"
          value={sentCount}
          color="var(--success-color)"
          icon={<Send size={22} />}
        />

        <KpiCard
          title="Failed"
          value={failedCount}
          color="var(--danger-color)"
          icon={<Bell size={22} />}
        />
      </div>

      <section style={styles.panel}>
        <div style={styles.panelHeader}>
          <h2 style={styles.panelTitle}>Notification Delivery Logs</h2>
          <span style={styles.panelCount}>{notifications.length} records</span>
        </div>

        {loading ? (
          <p style={styles.emptyText}>Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <p style={styles.emptyText}>No notification logs found.</p>
        ) : (
          <div style={styles.logList}>
            {notifications.map((item) => {
              const typeColor = getTypeColor(item.notification_type);

              return (
                <div key={item.id} style={styles.logCard}>
                  <div
                    style={{
                      ...styles.typeIcon,
                      background: `${typeColor}22`,
                      color: typeColor,
                    }}
                  >
                    {String(item.notification_type).toLowerCase() ===
                    "email" ? (
                      <Mail size={20} />
                    ) : (
                      <MessageSquare size={20} />
                    )}
                  </div>

                  <div style={styles.logBody}>
                    <div style={styles.logTop}>
                      <h3 style={styles.logTitle}>
                        {formatText(item.notification_type)} Notification
                      </h3>

                      <Badge value={item.delivery_status} />
                    </div>

                    <p style={styles.logMeta}>
                      Alert ID: {item.alert_id} · Recipient:{" "}
                      {item.recipient || "-"}
                    </p>

                    <p style={styles.logMessage}>
                      {item.message || "No message available."}
                    </p>

                    <p style={styles.logTime}>
                      {item.created_at
                        ? new Date(item.created_at).toLocaleString()
                        : "-"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function KpiCard({ title, value, color, icon }) {
  return (
    <div style={{ ...styles.kpiCard, borderColor: color }}>
      <div style={{ ...styles.kpiIcon, color, background: `${color}22` }}>
        {icon}
      </div>

      <div>
        <p style={styles.kpiTitle}>{title}</p>
        <h2 style={styles.kpiValue}>{value}</h2>
      </div>
    </div>
  );
}

function Badge({ value }) {
  const color = getStatusColor(value);

  return (
    <span
      style={{
        ...styles.badge,
        color,
        background: `${color}22`,
        borderColor: `${color}55`,
      }}
    >
      {formatText(value || "unknown")}
    </span>
  );
}

function getTypeColor(type) {
  const value = String(type || "").toLowerCase();

  if (value === "email") return "var(--success-color)";
  if (value === "sms") return "var(--orange-color)";

  return "var(--primary-color)";
}

function getStatusColor(value) {
  const status = String(value || "").toLowerCase();

  if (status === "sent" || status === "delivered") {
    return "var(--success-color)";
  }

  if (status === "pending") {
    return "var(--warning-color)";
  }

  if (status === "failed") {
    return "var(--danger-color)";
  }

  return "var(--text-soft)";
}

function formatText(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const styles = {
  messageBox: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    color: "var(--text-main)",
    padding: "12px",
    borderRadius: "12px",
  },

  panel: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "18px",
    padding: "16px",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  panelHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "14px",
  },

  panelTitle: {
    color: "var(--text-main)",
    margin: 0,
    fontSize: "16px",
  },

  panelCount: {
    color: "var(--primary-color)",
    fontSize: "12px",
    fontWeight: "700",
  },

  logList: {
    display: "grid",
    gap: "10px",
  },

  logCard: {
    display: "flex",
    gap: "12px",
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
    borderRadius: "14px",
    padding: "12px",
  },

  typeIcon: {
    width: "42px",
    height: "42px",
    minWidth: "42px",
    borderRadius: "12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  logBody: {
    flex: 1,
  },

  logTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    alignItems: "center",
  },

  logTitle: {
    color: "var(--text-main)",
    margin: 0,
    fontSize: "14px",
  },

  logMeta: {
    color: "var(--text-muted)",
    marginTop: "5px",
    fontSize: "12px",
  },

  logMessage: {
    color: "var(--text-secondary)",
    marginTop: "6px",
    fontSize: "12px",
    lineHeight: 1.45,
  },

  logTime: {
    color: "var(--text-soft)",
    marginTop: "6px",
    fontSize: "11px",
  },

  badge: {
    border: "1px solid",
    padding: "4px 8px",
    borderRadius: "999px",
    fontSize: "10px",
    fontWeight: "700",
    whiteSpace: "nowrap",
  },

  emptyText: {
    color: "var(--text-muted)",
  },

  kpiCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "16px",
    padding: "14px",
    display: "flex",
    alignItems: "center",
    gap: "10px",
    minHeight: "86px",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  kpiIcon: {
    width: "42px",
    height: "42px",
    borderRadius: "12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  kpiTitle: {
    color: "var(--text-muted)",
    margin: 0,
    fontSize: "11px",
  },

  kpiValue: {
    color: "var(--text-main)",
    margin: "4px 0 0",
    fontSize: "22px",
  },
};

export default Notifications;