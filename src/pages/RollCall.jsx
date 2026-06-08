import { useEffect, useState } from "react";
import api from "../api/axios";
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  Users,
  UserX,
  Flame,
  XCircle,
} from "lucide-react";

function RollCall() {
  const [rollCalls, setRollCalls] = useState([]);
  const [selectedRollCall, setSelectedRollCall] = useState(null);
  const [emergencyStatus, setEmergencyStatus] = useState({
    active: false,
    last_roll_call_id: null,
  });
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [triggeringFireAlarm, setTriggeringFireAlarm] = useState(false);
  const [clearingFireAlarm, setClearingFireAlarm] = useState(false);
  const [error, setError] = useState("");

  const loadEmergencyStatus = async () => {
    try {
      const response = await api.get("/fire-alarm/status");
      setEmergencyStatus(response.data);
    } catch (err) {
      console.error("Failed to load fire alarm status:", err);
    }
  };

  const loadRollCalls = async () => {
    try {
      setLoading(true);
      setError("");

      const [rollCallResponse, emergencyResponse] = await Promise.all([
        api.get("/rollcall/"),
        api.get("/fire-alarm/status"),
      ]);

      const list = Array.isArray(rollCallResponse.data)
        ? rollCallResponse.data
        : [];

      setRollCalls(list);
      setEmergencyStatus(emergencyResponse.data);

      if (!selectedRollCall && list.length > 0) {
        setSelectedRollCall(list[0]);
      }
    } catch (err) {
      console.error("Failed to load roll calls:", err);
      setError("Failed to load roll-call history.");
    } finally {
      setLoading(false);
    }
  };

  const startRollCall = async () => {
    try {
      setStarting(true);
      setError("");

      await api.post("/rollcall/start");
      await loadRollCalls();
    } catch (err) {
      console.error("Failed to start roll call:", err);
      setError("Failed to start emergency roll-call.");
    } finally {
      setStarting(false);
    }
  };

  const triggerFireAlarm = async () => {
    try {
      setTriggeringFireAlarm(true);
      setError("");

      await api.post("/fire-alarm/trigger");
      await loadRollCalls();
    } catch (err) {
      console.error("Failed to trigger fire alarm:", err);
      setError("Failed to trigger fire alarm emergency mode.");
    } finally {
      setTriggeringFireAlarm(false);
    }
  };

  const clearFireAlarm = async () => {
    try {
      setClearingFireAlarm(true);
      setError("");

      await api.post("/fire-alarm/clear");
      await loadEmergencyStatus();
    } catch (err) {
      console.error("Failed to clear fire alarm:", err);
      setError("Failed to clear fire alarm emergency mode.");
    } finally {
      setClearingFireAlarm(false);
    }
  };

  useEffect(() => {
    loadRollCalls();
  }, []);

  useEffect(() => {
    if (!emergencyStatus.active) return;

    const intervalId = setInterval(() => {
      loadRollCalls();
    }, 5000);

    return () => clearInterval(intervalId);
  }, [emergencyStatus.active]);

  const latestRollCall = rollCalls.length > 0 ? rollCalls[0] : null;

  const selectedDetails = Array.isArray(selectedRollCall?.details)
    ? selectedRollCall.details
    : [];

  const accountedDetails = selectedDetails.filter(
    (detail) => String(detail.status || "").toLowerCase() === "accounted"
  );

  const missingDetails = selectedDetails.filter(
    (detail) => String(detail.status || "").toLowerCase() === "missing"
  );

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Emergency Roll Call</h1>
          <p className="page-subtitle">
            Start emergency accountability, simulate fire alarm activation, and
            identify accounted or missing workers.
          </p>
        </div>

        <div style={styles.actions}>
          <button onClick={loadRollCalls} style={styles.secondaryButton}>
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={startRollCall}
            disabled={starting}
            style={{
              ...styles.emergencyButton,
              opacity: starting ? 0.7 : 1,
              cursor: starting ? "not-allowed" : "pointer",
            }}
          >
            <ShieldAlert size={18} />
            {starting ? "Starting..." : "Start Roll Call"}
          </button>
        </div>
      </div>

      {emergencyStatus.active && (
        <section style={styles.emergencyBanner}>
          <div style={styles.emergencyBannerLeft}>
            <div style={styles.fireIcon}>
              <Flame size={26} />
            </div>

            <div>
              <h2 style={styles.emergencyTitle}>Emergency Mode Active</h2>
              <p style={styles.emergencyText}>
                Fire alarm simulation triggered automatic emergency roll-call.
                Missing workers must be verified immediately.
              </p>
            </div>
          </div>

          <button
            onClick={clearFireAlarm}
            disabled={clearingFireAlarm}
            style={{
              ...styles.clearButton,
              opacity: clearingFireAlarm ? 0.7 : 1,
              cursor: clearingFireAlarm ? "not-allowed" : "pointer",
            }}
          >
            <XCircle size={16} />
            {clearingFireAlarm ? "Clearing..." : "Clear Emergency"}
          </button>
        </section>
      )}

      {error && <div style={styles.errorBox}>{error}</div>}

      <section style={styles.fireAlarmCard}>
        <div>
          <h2 style={styles.fireAlarmTitle}>Fire Alarm / PA Integration</h2>
          <p style={styles.fireAlarmText}>
            Simulates Modbus / dry contact fire alarm input and automatically
            starts emergency roll-call.
          </p>
        </div>

        <div style={styles.fireAlarmMeta}>
          <span>
            Status:{" "}
            <strong
              style={{
                color: emergencyStatus.active
                  ? "var(--danger-color)"
                  : "var(--success-color)",
              }}
            >
              {emergencyStatus.active ? "Emergency Active" : "Normal"}
            </strong>
          </span>

          <span>
            Last Roll Call:{" "}
            <strong>
              {emergencyStatus.last_roll_call_id
                ? `#${emergencyStatus.last_roll_call_id}`
                : "-"}
            </strong>
          </span>
        </div>

        <button
          onClick={triggerFireAlarm}
          disabled={triggeringFireAlarm}
          style={{
            ...styles.fireAlarmButton,
            opacity: triggeringFireAlarm ? 0.7 : 1,
            cursor: triggeringFireAlarm ? "not-allowed" : "pointer",
          }}
        >
          <Flame size={18} />
          {triggeringFireAlarm ? "Triggering..." : "Trigger Fire Alarm"}
        </button>
      </section>

      <div className="responsive-grid-4">
        <KpiCard
          title="Total Workers"
          value={latestRollCall?.total_workers ?? 0}
          color="var(--primary-color)"
          icon={<Users size={26} />}
        />

        <KpiCard
          title="Accounted"
          value={latestRollCall?.accounted_workers ?? 0}
          color="var(--success-color)"
          icon={<CheckCircle2 size={26} />}
        />

        <KpiCard
          title="Missing"
          value={latestRollCall?.missing_workers ?? 0}
          color="var(--danger-color)"
          icon={<UserX size={26} />}
        />

        <KpiCard
          title="Emergency Status"
          value={emergencyStatus.active ? "Active" : "Normal"}
          color={
            emergencyStatus.active
              ? "var(--danger-color)"
              : "var(--success-color)"
          }
          icon={<AlertTriangle size={26} />}
        />
      </div>

      <div style={styles.commandGrid}>
        <section style={styles.historyPanel}>
          <div style={styles.panelHeader}>
            <h2 style={styles.panelTitle}>Roll-Call History</h2>
            <span style={styles.panelCount}>{rollCalls.length} records</span>
          </div>

          {loading ? (
            <p style={styles.emptyText}>Loading roll-call history...</p>
          ) : rollCalls.length === 0 ? (
            <p style={styles.emptyText}>No roll-call records found.</p>
          ) : (
            <div style={styles.rollCallList}>
              {rollCalls.map((item) => {
                const color = getStatusColor(item.status);
                const isSelected = selectedRollCall?.id === item.id;
                const isFireAlarmGenerated =
                  emergencyStatus.last_roll_call_id === item.id;

                return (
                  <div
                    key={item.id}
                    style={{
                      ...styles.rollCallCard,
                      borderColor: isSelected ? color : "var(--border-color)",
                      boxShadow: isSelected
                        ? `0 0 22px color-mix(in srgb, ${color} 30%, transparent)`
                        : "none",
                    }}
                    onClick={() => setSelectedRollCall(item)}
                  >
                    <div
                      style={{
                        ...styles.statusIcon,
                        background: `${color}22`,
                        color,
                      }}
                    >
                      <ShieldAlert size={22} />
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={styles.rollCallTop}>
                        <h3 style={styles.rollCallTitle}>
                          Roll Call #{item.id}
                        </h3>

                        <StatusBadge
                          status={
                            isFireAlarmGenerated ? "fire_alarm" : item.status
                          }
                        />
                      </div>

                      <p style={styles.rollCallMeta}>
                        Started:{" "}
                        {item.started_at
                          ? new Date(item.started_at).toLocaleString()
                          : "-"}
                      </p>

                      <div style={styles.miniStats}>
                        <span>Total: {item.total_workers ?? 0}</span>
                        <span style={{ color: "var(--success-color)" }}>
                          Accounted: {item.accounted_workers ?? 0}
                        </span>
                        <span style={{ color: "var(--danger-color)" }}>
                          Missing: {item.missing_workers ?? 0}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section style={styles.detailPanel}>
          <div style={styles.panelHeader}>
            <h2 style={styles.panelTitle}>Roll-Call Details</h2>
            {selectedRollCall && <StatusBadge status={selectedRollCall.status} />}
          </div>

          {!selectedRollCall ? (
            <p style={styles.emptyText}>
              Select a roll-call record to view details.
            </p>
          ) : (
            <>
              <div style={styles.detailSummary}>
                <InfoBox
                  label="Roll Call ID"
                  value={`#${selectedRollCall.id}`}
                />
                <InfoBox
                  label="Total Workers"
                  value={selectedRollCall.total_workers ?? 0}
                />
                <InfoBox
                  label="Accounted"
                  value={selectedRollCall.accounted_workers ?? 0}
                />
                <InfoBox
                  label="Missing"
                  value={selectedRollCall.missing_workers ?? 0}
                  danger
                />
              </div>

              {selectedDetails.length > 0 ? (
                <div style={styles.workerSections}>
                  <WorkerStatusSection
                    title="Missing Workers"
                    count={missingDetails.length}
                    workers={missingDetails}
                    status="missing"
                  />

                  <WorkerStatusSection
                    title="Accounted Workers"
                    count={accountedDetails.length}
                    workers={accountedDetails}
                    status="accounted"
                  />
                </div>
              ) : (
                <p style={styles.emptyText}>
                  No detailed worker result list available in this response.
                </p>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function WorkerStatusSection({ title, count, workers, status }) {
  const color = getStatusColor(status);

  return (
    <div style={styles.workerStatusSection}>
      <div style={styles.workerSectionHeader}>
        <h3 style={{ ...styles.workerSectionTitle, color }}>{title}</h3>

        <span
          style={{
            ...styles.workerCountBadge,
            color,
            borderColor: `${color}55`,
          }}
        >
          {count}
        </span>
      </div>

      {workers.length === 0 ? (
        <p style={styles.emptyText}>No workers in this category.</p>
      ) : (
        <div style={styles.workerResultList}>
          {workers.map((detail) => {
            const statusColor = getStatusColor(detail.status);

            return (
              <div
                key={detail.id || detail.worker_id || detail.tag_id}
                style={{
                  ...styles.workerResult,
                  borderLeft: `4px solid ${statusColor}`,
                }}
              >
                <div>
                  <h4 style={styles.workerName}>
                    {detail.worker_name ||
                      detail.full_name ||
                      detail.worker?.full_name ||
                      "-"}
                  </h4>

                  <p style={styles.workerMeta}>
                    Tag {detail.tag_id || detail.worker?.tag_id || "-"} ·{" "}
                    {detail.last_seen_zone ||
                      detail.last_seen_location ||
                      detail.zone_name ||
                      "Unknown Zone"}
                  </p>
                </div>

                <div style={styles.workerRight}>
                  <StatusBadge status={detail.status} />

                  <span style={styles.lastSeen}>
                    {detail.last_seen_time
                      ? new Date(detail.last_seen_time).toLocaleString()
                      : "-"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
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

function InfoBox({ label, value, danger = false }) {
  return (
    <div style={styles.infoBox}>
      <p style={styles.infoLabel}>{label}</p>
      <h3
        style={{
          ...styles.infoValue,
          color: danger ? "var(--danger-color)" : "var(--text-main)",
        }}
      >
        {value}
      </h3>
    </div>
  );
}

function StatusBadge({ status }) {
  const color = getStatusColor(status);

  return (
    <span
      style={{
        ...styles.badge,
        background: `${color}22`,
        color,
        borderColor: `${color}55`,
      }}
    >
      {formatText(status || "unknown")}
    </span>
  );
}

function getStatusColor(status) {
  const value = String(status || "unknown").toLowerCase();

  if (["completed", "accounted", "safe", "closed", "resolved"].includes(value)) {
    return "var(--success-color)";
  }

  if (["in_progress", "active", "pending", "warning"].includes(value)) {
    return "var(--warning-color)";
  }

  if (
    ["missing", "failed", "open", "critical", "fire_alarm", "emergency"].includes(
      value
    )
  ) {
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
  actions: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
  },

  secondaryButton: {
    background: "var(--primary-color)",
    color: "white",
    border: "none",
    padding: "10px 14px",
    borderRadius: "10px",
    fontWeight: "700",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },

  emergencyButton: {
    background: "var(--danger-color)",
    color: "white",
    border: "none",
    padding: "10px 14px",
    borderRadius: "10px",
    fontWeight: "800",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    boxShadow: "0 0 20px rgba(239,68,68,0.24)",
  },

  fireAlarmCard: {
    background: "var(--bg-secondary)",
    border: "1px solid rgba(239,68,68,0.35)",
    borderRadius: "16px",
    padding: "14px 16px",
    display: "grid",
    gridTemplateColumns: "1.4fr 1fr auto",
    alignItems: "center",
    gap: "16px",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  fireAlarmTitle: {
    color: "var(--text-main)",
    margin: 0,
    fontSize: "16px",
  },

  fireAlarmText: {
    color: "var(--text-muted)",
    margin: "4px 0 0",
    fontSize: "13px",
  },

  fireAlarmMeta: {
    color: "var(--text-secondary)",
    fontSize: "13px",
    display: "flex",
    flexWrap: "wrap",
    gap: "16px",
  },

  fireAlarmButton: {
    background: "var(--danger-color)",
    color: "white",
    border: "none",
    padding: "10px 14px",
    borderRadius: "10px",
    fontWeight: "800",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },

  emergencyBanner: {
    background:
      "linear-gradient(90deg, rgba(239,68,68,0.22), rgba(239,68,68,0.10))",
    border: "1px solid var(--danger-color)",
    borderRadius: "16px",
    padding: "16px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    boxShadow: "0 0 28px rgba(239,68,68,0.22)",
  },

  emergencyBannerLeft: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
  },

  fireIcon: {
    width: "52px",
    height: "52px",
    borderRadius: "16px",
    background: "rgba(239,68,68,0.16)",
    color: "var(--danger-color)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  emergencyTitle: {
    color: "var(--text-main)",
    margin: 0,
    fontSize: "18px",
  },

  emergencyText: {
    color: "var(--text-muted)",
    margin: "4px 0 0",
    fontSize: "13px",
  },

  clearButton: {
    background: "var(--bg-secondary)",
    color: "var(--text-main)",
    border: "1px solid var(--border-color)",
    padding: "10px 14px",
    borderRadius: "10px",
    fontWeight: "800",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },

  errorBox: {
    background: "rgba(239,68,68,0.14)",
    color: "var(--danger-color)",
    padding: "12px",
    borderRadius: "12px",
    border: "1px solid var(--danger-color)",
  },

  commandGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1.3fr",
    gap: "16px",
    alignItems: "start",
  },

  historyPanel: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "16px",
    padding: "16px",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  detailPanel: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "16px",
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
    fontSize: "17px",
  },

  panelCount: {
    color: "var(--primary-color)",
    fontSize: "12px",
  },

  rollCallList: {
    display: "grid",
    gap: "12px",
  },

  rollCallCard: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "14px",
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
    borderRadius: "14px",
    cursor: "pointer",
  },

  statusIcon: {
    width: "46px",
    height: "46px",
    borderRadius: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  rollCallTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: "10px",
    alignItems: "center",
  },

  rollCallTitle: {
    color: "var(--text-main)",
    margin: 0,
    fontSize: "15px",
  },

  rollCallMeta: {
    color: "var(--text-muted)",
    marginTop: "6px",
    fontSize: "12px",
  },

  miniStats: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
    color: "var(--text-secondary)",
    fontSize: "12px",
    marginTop: "8px",
  },

  detailSummary: {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(120px, 1fr))",
    gap: "12px",
    marginBottom: "16px",
  },

  infoBox: {
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
    borderRadius: "14px",
    padding: "12px",
  },

  infoLabel: {
    color: "var(--text-muted)",
    margin: 0,
    fontSize: "12px",
  },

  infoValue: {
    margin: "6px 0 0",
    fontSize: "22px",
  },

  workerSections: {
    display: "grid",
    gap: "16px",
  },

  workerStatusSection: {
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
    borderRadius: "14px",
    padding: "14px",
  },

  workerSectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
  },

  workerSectionTitle: {
    margin: 0,
    fontSize: "16px",
  },

  workerCountBadge: {
    border: "1px solid",
    borderRadius: "999px",
    padding: "4px 10px",
    fontSize: "12px",
    fontWeight: "800",
  },

  workerResultList: {
    display: "grid",
    gap: "10px",
  },

  workerResult: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "12px",
    padding: "12px",
  },

  workerName: {
    color: "var(--text-main)",
    margin: 0,
    fontSize: "14px",
  },

  workerMeta: {
    color: "var(--text-muted)",
    marginTop: "5px",
    fontSize: "12px",
  },

  workerRight: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: "6px",
  },

  lastSeen: {
    color: "var(--text-muted)",
    fontSize: "11px",
  },

  badge: {
    border: "1px solid",
    padding: "5px 9px",
    borderRadius: "999px",
    fontSize: "11px",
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
    padding: "16px",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    minHeight: "95px",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  kpiIcon: {
    width: "52px",
    height: "52px",
    borderRadius: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  kpiTitle: {
    color: "var(--text-muted)",
    margin: 0,
    fontSize: "12px",
  },

  kpiValue: {
    color: "var(--text-main)",
    margin: "5px 0 0",
    fontSize: "25px",
  },
};

export default RollCall;