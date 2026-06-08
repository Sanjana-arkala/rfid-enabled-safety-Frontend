import { useEffect, useState } from "react";
import api from "../api/axios";
import { createDashboardWebSocket } from "../services/websocketService";
import {
  Activity,
  ClipboardList,
  Filter,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadAuditLogs = async () => {
    try {
      setLoading(true);
      setMessage("");

      const response = await api.get("/audit-logs/");
      setLogs(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Failed to load audit logs:", error);
      setMessage("Failed to load audit logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAuditLogs();
  }, []);

  useEffect(() => {
  const disconnect = createDashboardWebSocket({
    onMessage: (data) => {
      const refreshEvents = [
        "audit_log_created",
        "alert_status_updated",
        "alerts_escalated",
        "alert_auto_closed",
        "alert_auto_resolved",
        "incident_webhook_sent",
        "tracking_update",
      ];

      if (refreshEvents.includes(data.type)) {
        loadAuditLogs();
      }
    },
  });

  return () => {
    disconnect();
  };
}, []);

  const modules = [
    "all",
    ...new Set(logs.map((log) => log.module).filter(Boolean)),
  ];

  const filteredLogs = logs.filter((log) => {
    const keyword = search.toLowerCase();

    const matchesSearch =
      String(log.user_email || "").toLowerCase().includes(keyword) ||
      String(log.user_role || "").toLowerCase().includes(keyword) ||
      String(log.action || "").toLowerCase().includes(keyword) ||
      String(log.module || "").toLowerCase().includes(keyword) ||
      String(log.entity_type || "").toLowerCase().includes(keyword) ||
      String(log.description || "").toLowerCase().includes(keyword);

    const matchesModule =
      moduleFilter === "all" ? true : log.module === moduleFilter;

    return matchesSearch && matchesModule;
  });

  const uniqueUsers = new Set(
    logs.map((log) => log.user_email).filter(Boolean)
  ).size;

  const totalActions = logs.length;
  const todayActions = logs.filter((log) => {
    if (!log.created_at) return false;

    const logDate = new Date(log.created_at).toDateString();
    const today = new Date().toDateString();

    return logDate === today;
  }).length;

  const securityActions = logs.filter((log) =>
    String(log.module || "").toLowerCase().includes("auth")
  ).length;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit Trail</h1>
          <p className="page-subtitle">
            Track user actions, module changes, alert workflow updates, report
            exports, and compliance-related activity.
          </p>
        </div>

        <button onClick={loadAuditLogs} className="primary-button">
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {message && <div style={styles.messageBox}>{message}</div>}

      <div className="responsive-grid-4">
        <KpiCard
          title="Total Actions"
          value={totalActions}
          color="var(--primary-color)"
          icon={<ClipboardList size={24} />}
        />

        <KpiCard
          title="Today's Actions"
          value={todayActions}
          color="var(--success-color)"
          icon={<Activity size={24} />}
        />

        <KpiCard
          title="Unique Users"
          value={uniqueUsers}
          color="#8b5cf6"
          icon={<UserCheck size={24} />}
        />

        <KpiCard
          title="Security Events"
          value={securityActions}
          color="var(--danger-color)"
          icon={<ShieldCheck size={24} />}
        />
      </div>

      <section style={styles.filterCard}>
        <Search size={18} color="var(--text-muted)" />

        <input
          type="text"
          placeholder="Search by user, role, action, module, entity, or description..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={styles.searchInput}
        />

        <div style={styles.selectWrap}>
          <Filter size={16} color="var(--text-muted)" />

          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            style={styles.select}
          >
            {modules.map((moduleName) => (
              <option key={moduleName} value={moduleName}>
                {moduleName === "all" ? "All Modules" : formatText(moduleName)}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section style={styles.panel}>
        <div style={styles.panelHeader}>
          <h2 style={styles.panelTitle}>Recent Audit Events</h2>
          <span style={styles.panelCount}>{filteredLogs.length} records</span>
        </div>

        {loading ? (
          <p style={styles.emptyText}>Loading audit logs...</p>
        ) : filteredLogs.length === 0 ? (
          <p style={styles.emptyText}>No audit logs found.</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>User</th>
                  <th>Role</th>
                  <th>Action</th>
                  <th>Module</th>
                  <th>Entity</th>
                  <th>Description</th>
                </tr>
              </thead>

              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      {log.created_at
                        ? new Date(log.created_at).toLocaleString()
                        : "-"}
                    </td>
                    <td>{log.user_email || "System"}</td>
                    <td>
                      <Badge value={log.user_role || "system"} />
                    </td>
                    <td>
                      <Badge value={log.action || "-"} />
                    </td>
                    <td>{formatText(log.module || "-")}</td>
                    <td>
                      {log.entity_type || "-"}
                      {log.entity_id ? ` #${log.entity_id}` : ""}
                    </td>
                    <td>{log.description || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function KpiCard({ title, value, color, icon }) {
  return (
    <div style={{ ...styles.kpiCard, borderColor: color }}>
      <div style={{ ...styles.kpiIcon, background: `${color}22`, color }}>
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
  const color = getBadgeColor(value);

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

function getBadgeColor(value) {
  const normalized = String(value || "").toLowerCase();

  if (
    normalized.includes("create") ||
    normalized.includes("add") ||
    normalized.includes("login") ||
    normalized.includes("resolve")
  ) {
    return "var(--success-color)";
  }

  if (
    normalized.includes("delete") ||
    normalized.includes("failed") ||
    normalized.includes("escalate")
  ) {
    return "var(--danger-color)";
  }

  if (
    normalized.includes("update") ||
    normalized.includes("edit") ||
    normalized.includes("acknowledge")
  ) {
    return "var(--warning-color)";
  }

  return "var(--primary-color)";
}

const styles = {
  messageBox: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    color: "var(--text-main)",
    padding: "12px",
    borderRadius: "12px",
  },

  kpiCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "16px",
    padding: "16px",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  kpiIcon: {
    width: "46px",
    height: "46px",
    borderRadius: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  kpiTitle: {
    color: "var(--text-muted)",
    margin: 0,
    fontSize: "12px",
  },

  kpiValue: {
    color: "var(--text-main)",
    margin: "4px 0 0",
    fontSize: "26px",
  },

  filterCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "16px",
    padding: "12px 14px",
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
  },

  searchInput: {
    flex: 1,
    minWidth: "260px",
    background: "transparent",
    border: "none",
    color: "var(--text-main)",
    outline: "none",
    fontSize: "14px",
  },

  selectWrap: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    background: "var(--input-bg)",
    border: "1px solid var(--border-color)",
    borderRadius: "10px",
    padding: "0 10px",
  },

  select: {
    background: "transparent",
    color: "var(--text-main)",
    border: "none",
    outline: "none",
    padding: "10px 0",
  },

  panel: {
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
    fontSize: "18px",
  },

  panelCount: {
    color: "var(--primary-color)",
    fontSize: "12px",
    fontWeight: "700",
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
};

export default AuditLogs;