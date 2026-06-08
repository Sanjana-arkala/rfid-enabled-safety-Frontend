import { useEffect, useState } from "react";
import api from "../api/axios";

function Workers() {
  const [workers, setWorkers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState(null);

  const loadWorkers = async () => {
    try {
      setLoading(true);
      const response = await api.get("/workers/");
      setWorkers(Array.isArray(response.data) ? response.data : []);
      setLastSyncTime(new Date());
    } catch (error) {
      console.error("Failed to load workers:", error);
    } finally {
      setLoading(false);
    }
  };

  const syncWorkers = async () => {
    await loadWorkers();
  };

  const syncAttendance = async () => {
    await loadWorkers();
  };

  useEffect(() => {
    loadWorkers();
  }, []);

  const totalWorkers = workers.length;

  const lowBatteryWorkers = workers.filter(
    (worker) => Number(worker.tag_battery_level ?? 100) <= 20
  ).length;

  const inactiveTags = workers.filter(
    (worker) =>
      String(worker.tag_health_status || "").toLowerCase() === "inactive"
  ).length;

  const checkedInWorkers = workers.filter(
    (worker) => worker.current_zone || worker.last_seen_location
  ).length;

  const checkedOutWorkers = totalWorkers - checkedInWorkers;

  const filteredWorkers = workers.filter((worker) => {
    const keyword = search.toLowerCase();

    return (
      String(worker.full_name || worker.name || "")
        .toLowerCase()
        .includes(keyword) ||
      String(worker.employee_code || "").toLowerCase().includes(keyword) ||
      String(worker.tag_id || "").toLowerCase().includes(keyword) ||
      String(worker.department || "").toLowerCase().includes(keyword) ||
      String(worker.shift_name || "").toLowerCase().includes(keyword) ||
      String(worker.tag_health_status || "").toLowerCase().includes(keyword)
    );
  });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Workers</h1>
          <p className="page-subtitle">
            Worker RFID mapping with HR / Attendance integration summary.
          </p>
        </div>

        <button onClick={loadWorkers} className="primary-button">
          Refresh
        </button>
      </div>

      <div className="responsive-grid-4">
        <StatCard title="Total Workers" value={totalWorkers} />
        <StatCard title="Checked In" value={checkedInWorkers} />
        <StatCard title="Low Battery Tags" value={lowBatteryWorkers} />
        <StatCard title="Inactive Tags" value={inactiveTags} />
      </div>

      <section style={styles.hrStrip}>
        <div>
          <h2 style={styles.hrTitle}>HR / Attendance Integration</h2>
          <p style={styles.hrText}>
            Simulated worker master-data and attendance synchronization.
          </p>
        </div>

        <div style={styles.hrMeta}>
          <span>
            Status: <strong style={styles.activeText}>Active</strong>
          </span>

          <span>
            Last Sync:{" "}
            <strong>
              {lastSyncTime ? lastSyncTime.toLocaleTimeString() : "-"}
            </strong>
          </span>

          <span>
            Checked Out: <strong>{checkedOutWorkers}</strong>
          </span>
        </div>

        <div style={styles.hrActions}>
          <button onClick={syncWorkers} className="secondary-button">
            Sync Workers
          </button>

          <button onClick={syncAttendance} className="primary-button">
            Sync Attendance
          </button>
        </div>
      </section>

      <div className="card">
        <input
          type="text"
          placeholder="Search by name, employee code, tag ID, department, shift..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input"
          style={styles.searchInput}
        />
      </div>

      <section className="card">
        <h2 className="card-title">Worker Directory</h2>

        {loading ? (
          <p style={styles.message}>Loading workers...</p>
        ) : filteredWorkers.length === 0 ? (
          <p style={styles.message}>No workers found.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Employee Code</th>
                  <th>Worker Name</th>
                  <th>Department</th>
                  <th>Shift</th>
                  <th>Tag ID</th>
                  <th>Current Zone</th>
                  <th>Attendance</th>
                  <th>Safety Status</th>
                  <th>Battery</th>
                  <th>Tag Health</th>
                  <th>Last Seen</th>
                </tr>
              </thead>

              <tbody>
                {[...filteredWorkers]
                  .sort((a, b) =>
                    String(a.employee_code || "").localeCompare(
                      String(b.employee_code || ""),
                      undefined,
                      { numeric: true }
                    )
                  )
                  .map((worker) => {
                  const batteryLevel = Number(worker.tag_battery_level ?? 100);

                  const attendanceStatus =
                    worker.current_zone || worker.last_seen_location
                      ? "checked_in"
                      : "checked_out";

                  return (
                    <tr key={worker.id || worker.tag_id}>
                      <td>{worker.employee_code || "-"}</td>
                      <td>{worker.full_name || worker.name || "-"}</td>
                      <td>{worker.department || "-"}</td>
                      <td>{worker.shift_name || "-"}</td>
                      <td>{worker.tag_id || "-"}</td>
                      <td>
                        {worker.current_zone || worker.last_seen_location || "-"}
                      </td>
                      <td>
                        <StatusBadge status={attendanceStatus} />
                      </td>
                      <td>
                        <StatusBadge
                          status={worker.safety_status || worker.status}
                        />
                      </td>
                      <td>
                        <BatteryBadge batteryLevel={batteryLevel} />
                      </td>
                      <td>
                        <StatusBadge status={getComputedTagHealth(worker)} />
                      </td>
                      <td>
                        {worker.last_seen_time
                          ? new Date(worker.last_seen_time).toLocaleString()
                          : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div className="card" style={styles.statCard}>
      <p style={styles.statTitle}>{title}</p>
      <h2 style={styles.statValue}>{value}</h2>
    </div>
  );
}

function BatteryBadge({ batteryLevel }) {
  let color = "var(--success-color)";

  if (batteryLevel <= 20) {
    color = "var(--danger-color)";
  } else if (batteryLevel <= 40) {
    color = "var(--warning-color)";
  }

  return (
    <span
      style={{
        ...styles.badge,
        background: `${color}22`,
        color,
        border: `1px solid ${color}55`,
      }}
    >
      {batteryLevel}%
    </span>
  );
}

function StatusBadge({ status }) {
  const value = String(status || "unknown").toLowerCase();

  let color = "var(--text-soft)";

  if (
    value === "safe" ||
    value === "online" ||
    value === "active" ||
    value === "healthy" ||
    value === "checked_in"
  ) {
    color = "var(--success-color)";
  } else if (value === "warning" || value === "low_battery") {
    color = "var(--warning-color)";
  } else if (
    value === "alert" ||
    value === "offline" ||
    value === "inactive" ||
    value === "critical_battery" ||
    value === "checked_out"
  ) {
    color = "var(--danger-color)";
  }

  return (
    <span
      style={{
        ...styles.badge,
        background: `${color}22`,
        color,
        border: `1px solid ${color}55`,
      }}
    >
      {formatText(status || "unknown")}
    </span>
  );
}

function getComputedTagHealth(worker) {
  const batteryLevel = Number(worker.tag_battery_level ?? 100);
  const health = String(worker.tag_health_status || "active").toLowerCase();

  if (health === "inactive") return "inactive";
  if (batteryLevel <= 20) return "critical_battery";
  if (batteryLevel <= 40) return "low_battery";

  return health || "active";
}

function formatText(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const styles = {
  hrStrip: {
    background:
      "linear-gradient(90deg, rgba(37,99,235,0.10), rgba(59,130,246,0.04))",
    border: "1px solid var(--border-color)",
    borderRadius: "16px",
    padding: "14px 16px",
    display: "grid",
    gridTemplateColumns: "1.4fr 1.4fr auto",
    alignItems: "center",
    gap: "16px",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  hrTitle: {
    color: "var(--text-main)",
    fontSize: "15px",
    margin: 0,
  },

  hrText: {
    color: "var(--text-muted)",
    fontSize: "12px",
    margin: "4px 0 0",
  },

  hrMeta: {
    display: "flex",
    gap: "16px",
    flexWrap: "wrap",
    color: "var(--text-secondary)",
    fontSize: "12px",
  },

  activeText: {
    color: "var(--success-color)",
  },

  hrActions: {
    display: "flex",
    gap: "10px",
    justifyContent: "flex-end",
    flexWrap: "wrap",
  },

  searchInput: {
    width: "100%",
    maxWidth: "620px",
  },

  statCard: {
    minHeight: "92px",
  },

  statTitle: {
    color: "var(--text-muted)",
    margin: 0,
    fontSize: "12px",
  },

  statValue: {
    color: "var(--text-main)",
    marginTop: "8px",
    marginBottom: 0,
    fontSize: "24px",
  },

  badge: {
    padding: "4px 8px",
    borderRadius: "999px",
    fontSize: "11px",
    fontWeight: "700",
    whiteSpace: "nowrap",
  },

  message: {
    color: "var(--text-muted)",
  },
};

export default Workers;