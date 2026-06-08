import {
  ShieldCheck,
  Bell,
  Clock3,
} from "lucide-react";

function Navbar() {
  const currentTime =
    new Date().toLocaleTimeString();

  const currentDate =
    new Date().toLocaleDateString();

  return (
    <header style={styles.navbar}>
      {/* LEFT */}

      <div style={styles.leftSection}>
        <div style={styles.plantSelector}>
          Main Plant - Building A
        </div>

        <div style={styles.systemStatus}>
          <ShieldCheck
            size={16}
            color="#22c55e"
          />

          <span>
            All Systems Operational
          </span>
        </div>
      </div>

      {/* RIGHT */}

      <div style={styles.rightSection}>
        <div style={styles.dateTime}>
          <Clock3 size={16} />

          <div>
            <div style={styles.time}>
              {currentTime}
            </div>

            <div style={styles.date}>
              {currentDate}
            </div>
          </div>
        </div>

        <button style={styles.alertButton}>
          EMERGENCY ROLL-CALL
        </button>

        <div style={styles.notification}>
          <Bell size={18} />

          <span style={styles.badge}>
            6
          </span>
        </div>

        <div style={styles.profile}>
          <div style={styles.avatar}>
            JD
          </div>

          <div>
            <div style={styles.userName}>
              John Smith
            </div>

            <div style={styles.userRole}>
              Safety Director
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

const styles = {
  navbar: {
    height: "78px",

    borderBottom:
      "1px solid #1e293b",

    background:
      "linear-gradient(180deg, rgba(2,6,23,0.95), rgba(15,23,42,0.92))",

    display: "flex",

    justifyContent:
      "space-between",

    alignItems: "center",

    padding: "0 24px",

    flexShrink: 0,
  },

  leftSection: {
    display: "flex",
    alignItems: "center",
    gap: "18px",
  },

  plantSelector: {
    background:
      "rgba(15,23,42,0.95)",

    border:
      "1px solid #1e293b",

    padding: "10px 16px",

    borderRadius: "12px",

    color: "white",

    fontSize: "14px",

    fontWeight: "600",
  },

  systemStatus: {
    display: "flex",

    alignItems: "center",

    gap: "10px",

    background:
      "rgba(15,23,42,0.95)",

    border:
      "1px solid rgba(34,197,94,0.35)",

    padding: "10px 14px",

    borderRadius: "12px",

    color: "#22c55e",

    fontSize: "13px",

    fontWeight: "600",

    boxShadow:
      "0 0 18px rgba(34,197,94,0.12)",
  },

  rightSection: {
    display: "flex",
    alignItems: "center",
    gap: "18px",
  },

  dateTime: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    color: "#cbd5e1",
  },

  time: {
    color: "white",
    fontWeight: "700",
    fontSize: "14px",
  },

  date: {
    color: "#94a3b8",
    fontSize: "12px",
  },

  alertButton: {
    background:
      "linear-gradient(90deg, #dc2626, #ef4444)",

    border: "none",

    color: "white",

    padding: "12px 18px",

    borderRadius: "12px",

    fontWeight: "700",

    cursor: "pointer",

    boxShadow:
      "0 0 22px rgba(239,68,68,0.3)",
  },

  notification: {
    position: "relative",

    width: "42px",
    height: "42px",

    borderRadius: "12px",

    display: "flex",

    alignItems: "center",

    justifyContent: "center",

    background:
      "rgba(15,23,42,0.95)",

    border:
      "1px solid #1e293b",

    color: "white",
  },

  badge: {
    position: "absolute",

    top: "-5px",
    right: "-5px",

    background: "#ef4444",

    width: "20px",
    height: "20px",

    borderRadius: "999px",

    display: "flex",

    alignItems: "center",

    justifyContent: "center",

    fontSize: "11px",

    fontWeight: "700",

    color: "white",
  },

  profile: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },

  avatar: {
    width: "42px",
    height: "42px",

    borderRadius: "12px",

    background:
      "linear-gradient(135deg, #2563eb, #0ea5e9)",

    display: "flex",

    alignItems: "center",

    justifyContent: "center",

    color: "white",

    fontWeight: "700",

    boxShadow:
      "0 0 18px rgba(37,99,235,0.3)",
  },

  userName: {
    color: "white",
    fontSize: "14px",
    fontWeight: "600",
  },

  userRole: {
    color: "#94a3b8",
    fontSize: "12px",
  },
};

export default Navbar;