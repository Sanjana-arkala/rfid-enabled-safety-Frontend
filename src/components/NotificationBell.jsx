import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Mail, MessageSquare } from "lucide-react";
import api from "../api/axios";

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const navigate = useNavigate();

  const loadNotifications = async () => {
    try {
      const response = await api.get("/notifications/");
      setNotifications(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const latest = notifications.slice(0, 3);

  return (
    <div style={styles.wrapper}>
      <button
        type="button"
        style={styles.bellButton}
        onClick={() => setOpen(!open)}
      >
        <Bell size={20} />

        {notifications.length > 0 && (
          <span style={styles.badge}>{notifications.length}</span>
        )}
      </button>

      {open && (
        <div style={styles.dropdown}>
          <div style={styles.header}>
            <h3 style={styles.title}>Notifications</h3>

            <button
              type="button"
              style={styles.refreshButton}
              onClick={loadNotifications}
            >
              Refresh
            </button>
          </div>

          {latest.length === 0 ? (
            <p style={styles.emptyText}>No notifications found.</p>
          ) : (
            <div style={styles.list}>
              {latest.map((item) => {
                const type = String(item.notification_type || "").toLowerCase();

                return (
                  <div key={item.id} style={styles.item}>
                    <div style={styles.iconBox}>
                      {type === "email" ? (
                        <Mail size={16} />
                      ) : (
                        <MessageSquare size={16} />
                      )}
                    </div>

                    <div style={{ flex: 1 }}>
                      <p style={styles.itemTitle}>
                        {formatText(item.notification_type)} Notification
                      </p>

                      <p style={styles.itemMessage}>
                        {item.message || "No message available."}
                      </p>

                      <p style={styles.itemTime}>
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

          <button
            type="button"
            style={styles.viewAllButton}
            onClick={() => {
              setOpen(false);
              navigate("/notifications");
            }}
          >
            View All Notifications
          </button>
        </div>
      )}
    </div>
  );
}

function formatText(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const styles = {
  wrapper: {
    position: "relative",
  },

  bellButton: {
    width: "44px",
    height: "44px",
    borderRadius: "14px",
    border: "1px solid var(--border-color)",
    background: "var(--bg-secondary)",
    color: "var(--text-main)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    position: "relative",
    boxShadow: "0 8px 24px var(--shadow-color)",
  },

  badge: {
    position: "absolute",
    top: "-5px",
    right: "-5px",
    minWidth: "19px",
    height: "19px",
    borderRadius: "999px",
    background: "var(--danger-color)",
    color: "white",
    fontSize: "10px",
    fontWeight: "800",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "0 5px",
  },

  dropdown: {
    position: "absolute",
    top: "54px",
    right: 0,
    width: "360px",
    maxHeight: "420px",
    overflowY: "auto",
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "18px",
    padding: "14px",
    zIndex: 99999,
    boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
  },

  title: {
    margin: 0,
    color: "var(--text-main)",
    fontSize: "15px",
  },

  refreshButton: {
    border: "none",
    background: "transparent",
    color: "var(--primary-color)",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "12px",
  },

  list: {
    display: "grid",
    gap: "10px",
  },

  item: {
    display: "flex",
    gap: "10px",
    padding: "10px",
    borderRadius: "14px",
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
  },

  iconBox: {
    width: "34px",
    height: "34px",
    borderRadius: "10px",
    background: "rgba(59,130,246,0.12)",
    color: "var(--primary-color)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  itemTitle: {
    margin: 0,
    color: "var(--text-main)",
    fontSize: "12px",
    fontWeight: "800",
  },

  itemMessage: {
    margin: "5px 0 0",
    color: "var(--text-secondary)",
    fontSize: "12px",
    lineHeight: 1.4,
  },

  itemTime: {
    margin: "5px 0 0",
    color: "var(--text-muted)",
    fontSize: "11px",
  },

  emptyText: {
    color: "var(--text-muted)",
    fontSize: "13px",
  },

  viewAllButton: {
    width: "100%",
    marginTop: "12px",
    padding: "10px",
    borderRadius: "10px",
    border: "1px solid var(--border-color)",
    background: "var(--bg-main)",
    color: "var(--primary-color)",
    fontWeight: "700",
    cursor: "pointer",
  },
};

export default NotificationBell;