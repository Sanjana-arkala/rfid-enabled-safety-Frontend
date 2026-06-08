import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import FacilityMap from "../components/FacilityMap";
import NotificationBell from "../components/NotificationBell";
import { createDashboardWebSocket } from "../services/websocketService";
import {
  Users,
  AlertTriangle,
  Radio,
  Activity,
  Flame,
  UserX,
  CheckCircle2,
} from "lucide-react";

function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [readers, setReaders] = useState([]);
  const [zoneOccupancy, setZoneOccupancy] = useState([]);
  const [rollCalls, setRollCalls] = useState([]);
  const [emergencyStatus, setEmergencyStatus] = useState({
    active: false,
    last_roll_call_id: null,
  });
  const [wsStatus, setWsStatus] = useState("disconnected");
  const [lastUpdated, setLastUpdated] = useState(null);
  const navigate = useNavigate();
  const userName = localStorage.getItem("full_name") || "John";

  const userRole =
  localStorage.getItem("role") || "Safety Director";
  
  const handleLogout = () => {
  localStorage.clear();
  navigate("/login");
  };
  const refreshTimeoutRef = useRef(null);
 

  const loadDashboardData = async () => {
    try {
      const [
        summaryRes,
        workersRes,
        alertsRes,
        readersRes,
        occupancyRes,
        fireAlarmRes,
        rollCallRes,
      ] = await Promise.all([
        api.get("/dashboard/summary"),
        api.get("/workers/"),
        api.get("/alerts/"),
        api.get("/readers/"),
        api.get("/zone-occupancy/"),
        api.get("/fire-alarm/status"),
        api.get("/rollcall/"),
      ]);

      setSummary(summaryRes.data);
      setWorkers(Array.isArray(workersRes.data) ? workersRes.data : []);
      setAlerts(Array.isArray(alertsRes.data) ? alertsRes.data : []);
      setReaders(Array.isArray(readersRes.data) ? readersRes.data : []);
      setZoneOccupancy(occupancyRes.data?.zones || []);
      setEmergencyStatus(fireAlarmRes.data || { active: false });
      setRollCalls(Array.isArray(rollCallRes.data) ? rollCallRes.data : []);
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Dashboard loading failed:", error);
    }
  };

  const scheduleRefresh = () => {
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }

    refreshTimeoutRef.current = setTimeout(() => {
      loadDashboardData();
    }, 300);
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    const disconnect = createDashboardWebSocket({
      onOpen: () => {
        setWsStatus("connected");
        loadDashboardData();
      },

      onClose: () => {
        setWsStatus("disconnected");
      },

      onError: () => {
        setWsStatus("error");
      },

      onMessage: (data) => {
        console.log("Dashboard websocket message:", data);

        const refreshEvents = [
          "tracking_update",
          "alert_created",
          "alerts_escalated",
          "alert_auto_closed",
          "alert_auto_resolved",
          "buffered_event_created",
          "reader_status_changed",
          "fire_alarm_triggered",
          "fire_alarm_cleared",
        ];

        if (refreshEvents.includes(data.type)) {
          scheduleRefresh();
        }
      },
    });

    const intervalId = setInterval(() => {
      loadDashboardData();
    }, 5000);

    return () => {
      disconnect();
      clearInterval(intervalId);

      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
    };
  }, []);

  const latestRollCall = rollCalls.length > 0 ? rollCalls[0] : null;

  const totalWorkers = summary?.total_workers ?? workers.length;
  const safeWorkers = summary?.safe_workers ?? 0;
  const openAlerts =
    summary?.open_alerts ?? alerts.filter((a) => a.status === "open").length;
  const onlineReaders = summary?.online_readers ?? 0;
  const offlineReaders = summary?.offline_readers ?? 0;
  const totalReaders = summary?.total_readers ?? readers.length;
  const missingWorkers = latestRollCall?.missing_workers ?? 0;
  const accountedWorkers = latestRollCall?.accounted_workers ?? 0;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">RFID Safety Dashboard</h1>
          <p className="page-subtitle">
            Real-time worker tracking, safety alerts, emergency roll-call,
            reader health, and zone occupancy monitoring.
          </p>
        </div>

        <div style={styles.headerActions}>
          <button
            style={styles.rollCallButton}
            onClick={() => navigate("/roll-call")}
          >
            🚨 Emergency Roll Call
          </button>
          <NotificationBell />
          <div style={styles.profileCard}>
            <div style={styles.profileAvatar}>
              {userName.charAt(0)}
            </div>

            <div style={styles.profileInfo}>
              <span style={styles.profileName}>
                {userName}
              </span>

              <span style={styles.profileRole}>
                {formatRole(userRole)}
              </span>
            </div>

            <button
              style={styles.logoutButton}
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </div>
      </div>


      {emergencyStatus.active && (
        <section style={styles.emergencyBanner}>
          <div style={styles.emergencyLeft}>
            <div style={styles.emergencyIcon}>
              <Flame size={26} />
            </div>

            <div>
              <h2 style={styles.emergencyTitle}>Emergency Mode Active</h2>
              <p style={styles.emergencyText}>
                Fire alarm has triggered automatic emergency roll-call. Missing
                workers require immediate verification.
              </p>
            </div>
          </div>

          <div style={styles.emergencyStats}>
            <span>
              Roll Call:{" "}
              <strong>
                {emergencyStatus.last_roll_call_id
                  ? `#${emergencyStatus.last_roll_call_id}`
                  : "-"}
              </strong>
            </span>

            <span>
              Missing:{" "}
              <strong style={{ color: "var(--danger-color)" }}>
                {missingWorkers}
              </strong>
            </span>

            <span>
              Accounted:{" "}
              <strong style={{ color: "var(--success-color)" }}>
                {accountedWorkers}
              </strong>
            </span>
          </div>
        </section>
      )}

      <div className="responsive-grid-5">
        <KpiCard
          title="Active Workers"
          value={`${safeWorkers} / ${totalWorkers}`}
          subtitle="On site now"
          color="var(--success-color)"
          icon={<Users size={30} />}
        />

        <KpiCard
          title="Open Alerts"
          value={openAlerts}
          subtitle="Requires attention"
          color="var(--danger-color)"
          icon={<AlertTriangle size={30} />}
        />

        <KpiCard
          title="Emergency"
          value={emergencyStatus.active ? "Active" : "Normal"}
          subtitle={`Missing ${missingWorkers}`}
          color={emergencyStatus.active ? "var(--danger-color)" : "var(--success-color)"}
          icon={
            emergencyStatus.active ? <Flame size={30} /> : <CheckCircle2 size={30} />
          }
        />

        <KpiCard
          title="Reader Health"
          value={`${onlineReaders} / ${totalReaders}`}
          subtitle={`${offlineReaders} offline`}
          color="var(--primary-color)"
          icon={<Radio size={30} />}
        />

        <KpiCard
          title="System Status"
          value={wsStatus === "connected" ? "Live" : "Offline"}
          subtitle={
            lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting"
          }
          color={wsStatus === "connected" ? "var(--success-color)" : "var(--danger-color)"}
          icon={<Activity size={30} />}
        />
      </div>

      <div style={styles.mainGrid}>
        <section className="card" style={styles.mapPanel}>
          <div style={styles.panelHeader}>
            <div>
              <h2 className="card-title">Live Facility Map</h2>
              <p style={styles.panelSub}>Real-time RFID worker movement</p>
            </div>

            <div style={styles.legend}>
              <LegendDot color="var(--success-color)" label="Safe" />
              <LegendDot color="var(--warning-color)" label="Warning" />
              <LegendDot color="var(--danger-color)" label="Alert" />
              <LegendDot color="var(--text-soft)" label="Offline" />
            </div>
          </div>

          <div className="map-container">
            <FacilityMap workers={workers} />
          </div>
        </section>

        <aside style={styles.rightColumn}>
          {emergencyStatus.active && (
            <EmergencySummary latestRollCall={latestRollCall} />
          )}

          <PriorityAlerts alerts={alerts.slice(0, 6)} />
          <ZoneOccupancy zones={zoneOccupancy} />
        </aside>
      </div>

      <div className="responsive-grid-2">
        <PersonnelList workers={workers.slice(0, 6)} />
        <ReaderHealth readers={readers.slice(0, 6)} />
      </div>
    </div>
  );
}

function KpiCard({ title, value, subtitle, color, icon }) {
  return (
    <div style={{ ...styles.kpiCard, borderColor: color }}>
      <div style={{ ...styles.kpiIcon, background: `${color}22`, color }}>
        {icon}
      </div>

      <div>
        <p style={styles.kpiTitle}>{title}</p>
        <h2 style={styles.kpiValue}>{value}</h2>
        <p style={styles.kpiSub}>{subtitle}</p>
      </div>
    </div>
  );
}

function EmergencySummary({ latestRollCall }) {
  const details = Array.isArray(latestRollCall?.details)
    ? latestRollCall.details
    : [];

  const missingWorkers = details
    .filter((detail) => String(detail.status || "").toLowerCase() === "missing")
    .slice(0, 5);

  return (
    <section className="card" style={styles.emergencySummaryCard}>
      <div style={styles.panelHeaderSmall}>
        <h2 className="card-title">Emergency Roll-Call</h2>
        <span style={styles.emergencyLiveBadge}>Active</span>
      </div>

      <div style={styles.emergencyMiniGrid}>
        <div style={styles.emergencyMiniBox}>
          <span>Total</span>
          <strong>{latestRollCall?.total_workers ?? 0}</strong>
        </div>

        <div style={styles.emergencyMiniBox}>
          <span>Accounted</span>
          <strong style={{ color: "var(--success-color)" }}>
            {latestRollCall?.accounted_workers ?? 0}
          </strong>
        </div>

        <div style={styles.emergencyMiniBox}>
          <span>Missing</span>
          <strong style={{ color: "var(--danger-color)" }}>
            {latestRollCall?.missing_workers ?? 0}
          </strong>
        </div>
      </div>

      <div style={styles.missingList}>
        <h3 style={styles.missingTitle}>Missing Workers</h3>

        {missingWorkers.length === 0 ? (
          <p style={styles.emptyText}>No missing worker details available.</p>
        ) : (
          missingWorkers.map((worker) => (
            <div key={worker.id || worker.tag_id} style={styles.missingItem}>
              <UserX size={16} color="var(--danger-color)" />
              <div>
                <strong>{worker.worker_name || "-"}</strong>
                <p>
                  {worker.tag_id || "-"} ·{" "}
                  {worker.last_seen_zone || worker.last_seen_location || "-"}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function PriorityAlerts({ alerts }) {
  return (
    <section className="card">
      <div style={styles.panelHeaderSmall}>
        <h2 className="card-title">Priority Alerts</h2>
        <span style={styles.viewText}>Live</span>
      </div>

      {alerts.length === 0 ? (
        <p style={styles.emptyText}>No alerts found.</p>
      ) : (
        alerts.map((alert) => (
          <div key={alert.id} style={styles.alertItem}>
            <div
              style={{
                ...styles.alertIcon,
                background: `${getSeverityColor(alert.severity)}22`,
                color: getSeverityColor(alert.severity),
              }}
            >
              <AlertTriangle size={22} />
            </div>

            <div style={{ flex: 1 }}>
              <p
                style={{
                  ...styles.alertTitle,
                  color: getSeverityColor(alert.severity),
                }}
              >
                {formatText(alert.alert_type)}
              </p>

              <p style={styles.alertMeta}>
                {alert.worker_name || "-"} · {alert.zone_code || "-"}
              </p>
            </div>

            <span style={styles.alertTime}>
              {alert.created_at
                ? new Date(alert.created_at).toLocaleTimeString()
                : "-"}
            </span>
          </div>
        ))
      )}
    </section>
  );
}

function ZoneOccupancy({ zones }) {
  return (
    <section className="card">
      <div style={styles.panelHeaderSmall}>
        <h2 className="card-title">Zone Occupancy</h2>
        <span style={styles.viewText}>Live</span>
      </div>

      {zones.length === 0 ? (
        <p style={styles.emptyText}>No zone data.</p>
      ) : (
        zones.map((zone) => {
          const percentage = Math.min((zone.worker_count || 0) * 10, 100);
          const color = getZoneColor(zone.zone_type);

          return (
            <div key={zone.zone_id || zone.zone_code} style={styles.zoneRow}>
              <div style={styles.zoneTop}>
                <span>{zone.zone_name}</span>
                <strong style={{ color }}>{zone.worker_count}</strong>
              </div>

              <div style={styles.progressTrack}>
                <div
                  style={{
                    ...styles.progressFill,
                    width: `${percentage}%`,
                    background: color,
                  }}
                />
              </div>

              <p style={{ ...styles.zoneType, color }}>
                {formatText(zone.zone_type)}
              </p>
            </div>
          );
        })
      )}
    </section>
  );
}

function PersonnelList({ workers }) {
  return (
    <section className="card">
      <h2 className="card-title">Live Personnel List</h2>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Worker</th>
              <th>Zone</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {workers.map((worker) => (
              <tr key={worker.id || worker.tag_id}>
                <td>{worker.full_name || worker.name || "-"}</td>
                <td>{worker.current_zone || worker.last_seen_location || "-"}</td>
                <td>
                  <Badge value={worker.safety_status || worker.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ReaderHealth({ readers }) {
  return (
    <section className="card">
      <h2 className="card-title">Reader Health</h2>

      {readers.length === 0 ? (
        <p style={styles.emptyText}>No readers found.</p>
      ) : (
        readers.map((reader) => (
          <div key={reader.id || reader.reader_code} style={styles.readerRow}>
            <span>{reader.reader_code || reader.reader_name || "-"}</span>
            <Badge value={reader.health_status || reader.status} />
          </div>
        ))
      )}
    </section>
  );
}

function Badge({ value }) {
  const color = getBadgeColor(value);

  return (
    <span style={{ ...styles.badge, background: `${color}22`, color }}>
      {formatText(value || "unknown")}
    </span>
  );
}

function LegendDot({ color, label }) {
  return (
    <span style={styles.legendItem}>
      <span style={{ ...styles.dot, background: color }} />
      {label}
    </span>
  );
}

function formatText(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
function formatRole(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getSeverityColor(value) {
  const v = String(value || "").toLowerCase();

  if (v === "critical" || v === "high") return "var(--danger-color)";
  if (v === "medium") return "var(--warning-color)";

  return "var(--success-color)";
}

function getZoneColor(value) {
  const v = String(value || "").toLowerCase();

  if (v === "danger") return "var(--danger-color)";
  if (v === "restricted") return "var(--orange-color)";
  if (v === "muster") return "var(--primary-color)";

  return "var(--success-color)";
}

function getBadgeColor(value) {
  const v = String(value || "").toLowerCase();

  if (["safe", "online", "low", "resolved", "normal"].includes(v)) {
    return "var(--success-color)";
  }

  if (
    ["warning", "medium", "restricted", "acknowledged", "under_review"].includes(
      v
    )
  ) {
    return "var(--warning-color)";
  }

  if (
    [
      "alert",
      "offline",
      "high",
      "critical",
      "open",
      "danger",
      "escalated",
      "active",
      "missing",
    ].includes(v)
  ) {
    return "var(--danger-color)";
  }

  return "var(--text-soft)";
}

const styles = {
  headerActions: {
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-end",
  gap: "14px",
  marginLeft: "auto",
  },

  rollCallButton: {
    background: "linear-gradient(135deg, #ef4444, #dc2626)",
    border: "none",
    color: "white",
    padding: "12px 18px",
    borderRadius: "12px",
    fontWeight: "800",
    fontSize: "13px",
    cursor: "pointer",
    boxShadow: "0 10px 24px rgba(239,68,68,0.35)",
    display: "flex",
    alignItems: "center",
    gap: "8px",
 },
  
 profileCard: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "14px",
    padding: "8px 12px",
    minWidth: "220px",
    boxShadow: "0 8px 24px var(--shadow-color)",
  },

  profileAvatar: {
    width: "38px",
    height: "38px",
    borderRadius: "999px",
    background: "linear-gradient(135deg, #3b82f6, #2563eb)",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "800",
    fontSize: "14px",
    flexShrink: 0,
  },

  profileInfo: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
  },

  profileName: {
    color: "var(--text-main)",
    fontSize: "13px",
    fontWeight: "700",
    lineHeight: 1.1,
  },

  profileRole: {
    color: "var(--text-muted)",
    fontSize: "11px",
    marginTop: "2px",
  },

  logoutButton: {
    border: "none",
    background: "rgba(239,68,68,0.12)",
    color: "#ef4444",
    padding: "8px 12px",
    borderRadius: "10px",
    fontWeight: "700",
    cursor: "pointer",
    fontSize: "12px",
  },

  emergencyBanner: {
    background:
      "linear-gradient(90deg, rgba(248,113,113,0.22), rgba(239,68,68,0.12))",
    border: "1px solid var(--danger-color)",
    color: "var(--text-main)",
    borderRadius: "16px",
    padding: "16px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    boxShadow: "0 0 28px rgba(239,68,68,0.18)",
  },

  emergencyLeft: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
  },

  emergencyIcon: {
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

  emergencyStats: {
    color: "var(--text-main)",
    display: "flex",
    gap: "16px",
    flexWrap: "wrap",
    fontSize: "13px",
  },

  emergencySummaryCard: {
    borderColor: "var(--danger-color)",
  },

  emergencyLiveBadge: {
    background: "rgba(239,68,68,0.14)",
    color: "var(--danger-color)",
    border: "1px solid var(--danger-color)",
    borderRadius: "999px",
    padding: "4px 10px",
    fontSize: "12px",
    fontWeight: "800",
  },

  emergencyMiniGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "8px",
    marginBottom: "14px",
  },

  emergencyMiniBox: {
    background: "var(--bg-secondary)",
    color: "var(--text-main)",
    border: "1px solid var(--border-color)",
    borderRadius: "12px",
    padding: "10px",
    display: "grid",
    gap: "4px",
  },

  missingList: {
    display: "grid",
    gap: "10px",
  },

  missingTitle: {
    color: "var(--danger-color)",
    margin: "0 0 4px",
    fontSize: "14px",
  },

  missingItem: {
    display: "flex",
    gap: "8px",
    alignItems: "flex-start",
    background: "rgba(239,68,68,0.08)",
    border: "1px solid rgba(239,68,68,0.25)",
    borderRadius: "12px",
    padding: "10px",
    color: "var(--text-main)",
  },

  kpiCard: {
    background: "var(--bg-card)",
    border: "1px solid var(--border-color)",
    borderRadius: "16px",
    padding: "16px",
    display: "flex",
    alignItems: "center",
    gap: "14px",
    minHeight: "105px",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  kpiIcon: {
    width: "58px",
    height: "58px",
    borderRadius: "999px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  kpiTitle: {
    color: "var(--text-secondary)",
    fontSize: "13px",
    margin: 0,
  },

  kpiValue: {
    color: "var(--text-main)",
    fontSize: "28px",
    margin: "6px 0",
  },

  kpiSub: {
    color: "var(--text-muted)",
    fontSize: "12px",
    margin: 0,
  },

  mainGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 2fr) minmax(320px, 1fr)",
    gap: "16px",
  },

  mapPanel: {
    minHeight: "560px",
  },

  panelHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
    gap: "16px",
    flexWrap: "wrap",
  },

  panelHeaderSmall: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
    gap: "12px",
  },

  panelSub: {
    color: "var(--text-muted)",
    fontSize: "12px",
    marginTop: "4px",
  },

  legend: {
    display: "flex",
    gap: "14px",
    color: "var(--text-secondary)",
    fontSize: "12px",
    flexWrap: "wrap",
  },

  legendItem: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },

  dot: {
    width: "10px",
    height: "10px",
    borderRadius: "999px",
  },

  rightColumn: {
    display: "grid",
    gap: "16px",
    alignContent: "start",
  },

  viewText: {
    color: "var(--primary-color)",
    fontSize: "12px",
  },

  alertItem: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "12px 0",
    borderBottom: "1px solid var(--border-color)",
  },

  alertIcon: {
    width: "44px",
    height: "44px",
    borderRadius: "12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  alertTitle: {
    fontWeight: "700",
    fontSize: "13px",
    margin: 0,
  },

  alertMeta: {
    color: "var(--text-secondary)",
    fontSize: "12px",
    marginTop: "4px",
  },

  alertTime: {
    color: "var(--text-muted)",
    fontSize: "11px",
  },

  zoneRow: {
    marginBottom: "14px",
  },

  zoneTop: {
    display: "flex",
    justifyContent: "space-between",
    color: "var(--text-main)",
    fontSize: "13px",
    marginBottom: "6px",
  },

  progressTrack: {
    height: "8px",
    background: "rgba(148,163,184,0.22)",
    borderRadius: "999px",
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    borderRadius: "999px",
  },

  zoneType: {
    fontSize: "11px",
    marginTop: "5px",
  },

  readerRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "12px 0",
    borderBottom: "1px solid var(--border-color)",
    color: "var(--text-main)",
  },

  badge: {
    padding: "5px 9px",
    borderRadius: "999px",
    fontSize: "11px",
    fontWeight: "700",
  },

  emptyText: {
    color: "var(--text-muted)",
  },
};

export default Dashboard;