import { useEffect, useState } from "react";
import api from "../api/axios";

import {
  Activity,
  AlertTriangle,
  Database,
  Radio,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";

function SystemHealth() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadSystemHealth = async () => {
    try {
      setLoading(true);
      setMessage("");

      const response = await api.get("/system-health/");
      setHealth(response.data);
    } catch (error) {
      console.error("System health loading failed:", error);
      setMessage("Failed to load system health.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSystemHealth();
  }, []);

  if (loading) {
    return (
      <div className="page">
        <h2 style={{ color: "var(--text-main)" }}>Loading system health...</h2>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">System Health Center</h1>

          <p className="page-subtitle">
            Monitor backend services, database health, RFID readers, worker
            activity, and alert conditions.
          </p>
        </div>

        <button onClick={loadSystemHealth} className="primary-button">
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {message && <div style={styles.messageBox}>{message}</div>}

      {health && (
        <>
          <section style={styles.statusBanner}>
            <div style={styles.statusLeft}>
              <div
                style={{
                  ...styles.statusIcon,
                  background:
                    health.system_status === "healthy"
                      ? "rgba(34,197,94,0.15)"
                      : "rgba(239,68,68,0.15)",
                  color:
                    health.system_status === "healthy"
                      ? "var(--success-color)"
                      : "var(--danger-color)",
                }}
              >
                <ShieldCheck size={28} />
              </div>

              <div>
                <h2 style={styles.bannerTitle}>Overall System Status</h2>

                <div style={styles.statusRow}>
                  <Badge value={health.system_status} />

                  <span style={styles.checkedAt}>
                    Last Checked:{" "}
                    {health.checked_at
                      ? new Date(health.checked_at).toLocaleString()
                      : "-"}
                  </span>
                </div>
              </div>
            </div>
          </section>

          <div style={styles.kpiGrid}>
            <KpiCard
              title="Database Status"
              value={formatText(health.database_status)}
              color="var(--primary-color)"
              icon={<Database size={28} />}
            />

            <KpiCard
              title="Total Readers"
              value={health.total_readers}
              color="#38bdf8"
              icon={<Radio size={28} />}
            />

            <KpiCard
              title="Online Readers"
              value={health.online_readers}
              color="var(--success-color)"
              icon={<Activity size={28} />}
            />

            <KpiCard
              title="Offline Readers"
              value={health.offline_readers}
              color="var(--danger-color)"
              icon={<AlertTriangle size={28} />}
            />

            <KpiCard
              title="Total Workers"
              value={health.total_workers}
              color="#8b5cf6"
              icon={<Users size={28} />}
            />

            <KpiCard
              title="Active Workers"
              value={health.active_workers}
              color="var(--success-color)"
              icon={<Users size={28} />}
            />

            <KpiCard
              title="Open Alerts"
              value={health.open_alerts}
              color="var(--orange-color)"
              icon={<AlertTriangle size={28} />}
            />

            <KpiCard
              title="Critical Alerts"
              value={health.critical_alerts}
              color="var(--danger-color)"
              icon={<ShieldCheck size={28} />}
            />
            <KpiCard
              title="Escalated Alerts"
              value={health.escalated_alerts}
              color="#f97316"
              icon={<AlertTriangle size={28} />}
            />

            <KpiCard
              title="Man-Down Alerts"
              value={health.man_down_alerts}
              color="#dc2626"
              icon={<ShieldCheck size={28} />}
            />
          </div>

          <div style={styles.bottomGrid}>
            <section style={styles.panel}>
              <div style={styles.panelHeader}>
                <h2 style={styles.panelTitle}>Reader Network Health</h2>
              </div>

              <div style={styles.healthRows}>
                <HealthRow
                  label="Total Readers"
                  value={health.total_readers}
                  color="#38bdf8"
                />

                <HealthRow
                  label="Online Readers"
                  value={health.online_readers}
                  color="var(--success-color)"
                />

                <HealthRow
                  label="Offline Readers"
                  value={health.offline_readers}
                  color="var(--danger-color)"
                />
              </div>
            </section>

            <section style={styles.panel}>
              <div style={styles.panelHeader}>
                <h2 style={styles.panelTitle}>Alert Monitoring</h2>
              </div>

              <div style={styles.healthRows}>
                <HealthRow
                  label="Open Alerts"
                  value={health.open_alerts}
                  color="var(--orange-color)"
                />

                <HealthRow
                  label="Critical Alerts"
                  value={health.critical_alerts}
                  color="var(--danger-color)"
                />

                <HealthRow
                  label="System Status"
                  value={formatText(health.system_status)}
                  color={
                    health.system_status === "healthy"
                      ? "var(--success-color)"
                      : "var(--danger-color)"
                  }
                />
              </div>
            </section>
          </div>

          <section style={styles.panel}>
            <div style={styles.panelHeader}>
              <h2 style={styles.panelTitle}>
                Scheduler & WebSocket Status
              </h2>
            </div>

            <div style={styles.healthRows}>
              <HealthRow
                label="WebSocket"
                value={health.websocket_status}
                color="var(--success-color)"
              />

              <HealthRow
                label="Reader Health Scheduler"
                value={health.schedulers?.reader_health}
                color="var(--success-color)"
              />

              <HealthRow
                label="Retention Cleanup"
                value={health.schedulers?.retention_cleanup}
                color="var(--success-color)"
              />

              <HealthRow
                label="Alert Escalation"
                value={health.schedulers?.alert_escalation}
                color="var(--success-color)"
              />

              <HealthRow
                label="Buffered Event Sync"
                value={health.schedulers?.buffered_event_sync}
                color="var(--success-color)"
              />

              <HealthRow
                label="Man Down Detection"
                value={health.schedulers?.man_down_detection}
                color="var(--success-color)"
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function KpiCard({ title, value, color, icon }) {
  return (
    <div
      style={{
        ...styles.kpiCard,
        borderColor: color,
      }}
    >
      <div
        style={{
          ...styles.kpiIcon,
          background: `${color}22`,
          color,
        }}
      >
        {icon}
      </div>

      <div>
        <p style={styles.kpiTitle}>{title}</p>

        <h2 style={styles.kpiValue}>{value}</h2>
      </div>
    </div>
  );
}

function HealthRow({ label, value, color }) {
  return (
    <div style={styles.healthRow}>
      <div style={styles.healthLeft}>
        <span
          style={{
            ...styles.healthDot,
            background: color,
          }}
        />

        <span style={styles.healthLabel}>{label}</span>
      </div>

      <span
        style={{
          ...styles.healthValue,
          color,
        }}
      >
        {value}
      </span>
    </div>
  );
}

function Badge({ value }) {
  const status = String(value || "unknown").toLowerCase();

  let color = "var(--text-soft)";

  if (status === "healthy" || status === "online") {
    color = "var(--success-color)";
  } else if (status === "warning") {
    color = "var(--warning-color)";
  } else if (status === "critical" || status === "offline") {
    color = "var(--danger-color)";
  }

  return (
    <span
      style={{
        ...styles.badge,
        background: `${color}22`,
        color,
        borderColor: `${color}55`,
      }}
    >
      {formatText(value || "unknown")}
    </span>
  );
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

  statusBanner: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "18px",
    padding: "16px",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  statusLeft: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
  },

  statusIcon: {
    width: "62px",
    height: "62px",
    borderRadius: "18px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  bannerTitle: {
    color: "var(--text-main)",
    margin: 0,
    fontSize: "16px",
  },

  statusRow: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    marginTop: "10px",
    flexWrap: "wrap",
  },

  checkedAt: {
    color: "var(--text-muted)",
    fontSize: "11px",
  },

  badge: {
    border: "1px solid",
    padding: "4px 10px",
    borderRadius: "999px",
    fontSize: "10px",
    fontWeight: "700",
  },

  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(200px, 1fr))",
    gap: "14px",
  },

  kpiCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "18px",
    padding: "16px",
    display: "flex",
    alignItems: "center",
    gap: "14px",
    minHeight: "110px",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  kpiIcon: {
    width: "58px",
    height: "58px",
    borderRadius: "16px",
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
    fontSize: "20px",
  },

  bottomGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "16px",
  },

  panel: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "18px",
    padding: "14px",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  panelHeader: {
    marginBottom: "16px",
  },

  panelTitle: {
    color: "var(--text-main)",
    margin: 0,
    fontSize: "18px",
  },

  healthRows: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },

  healthRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
    borderRadius: "12px",
    padding: "14px",
  },

  healthLeft: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },

  healthDot: {
    width: "10px",
    height: "10px",
    borderRadius: "999px",
  },

  healthLabel: {
    color: "var(--text-main)",
    fontSize: "13px",
  },

  healthValue: {
    fontWeight: "700",
    fontSize: "13px",
  },
};

export default SystemHealth;