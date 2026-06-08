import { useEffect, useState } from "react";
import api from "../api/axios";
import ZoneEditor from "./ZoneEditor";
import HeatmapPage from "./HeatmapPage";

function Zones() {
  const [zones, setZones] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("directory");

  const loadZones = async () => {
    try {
      setLoading(true);
      const response = await api.get("/zones/");
      setZones(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Failed to load zones:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadZones();
  }, []);

  const filteredZones = zones
    .filter((zone) => {
      const keyword = search.toLowerCase();

      return (
        String(zone.zone_code || "").toLowerCase().includes(keyword) ||
        String(zone.zone_name || "").toLowerCase().includes(keyword) ||
        String(zone.zone_type || "").toLowerCase().includes(keyword) ||
        formatAllowedDepartments(zone.allowed_departments)
          .toLowerCase()
          .includes(keyword)
      );
    })
    .sort((a, b) =>
      String(a.zone_code || "").localeCompare(String(b.zone_code || ""))
    );

  const safeZones = zones.filter((z) => getZoneType(z) === "safe").length;
  const dangerZones = zones.filter((z) => getZoneType(z) === "danger").length;
  const restrictedZones = zones.filter(
    (z) => getZoneType(z) === "restricted"
  ).length;
  const musterZones = zones.filter((z) => getZoneType(z) === "muster").length;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Zones</h1>
          <p className="page-subtitle">
            Manage zone directory, geofence editor, and live zone heatmap in one
            place.
          </p>
        </div>

        {activeTab === "directory" && (
          <button onClick={loadZones} className="primary-button">
            Refresh
          </button>
        )}
      </div>

      <div style={styles.tabs}>
        <button
          style={{
            ...styles.tabButton,
            ...(activeTab === "directory" ? styles.activeTab : {}),
          }}
          onClick={() => setActiveTab("directory")}
        >
          Zone Directory
        </button>

        <button
          style={{
            ...styles.tabButton,
            ...(activeTab === "editor" ? styles.activeTab : {}),
          }}
          onClick={() => setActiveTab("editor")}
        >
          Zone Editor
        </button>

        <button
          style={{
            ...styles.tabButton,
            ...(activeTab === "heatmap" ? styles.activeTab : {}),
          }}
          onClick={() => setActiveTab("heatmap")}
        >
          Heatmap
        </button>
      </div>

      {activeTab === "directory" && (
        <>
          <div className="responsive-grid-4">
            <StatCard
              title="Safe Zones"
              value={safeZones}
              color="var(--success-color)"
            />

            <StatCard
              title="Danger Zones"
              value={dangerZones}
              color="var(--danger-color)"
            />

            <StatCard
              title="Restricted Zones"
              value={restrictedZones}
              color="var(--warning-color)"
            />

            <StatCard
              title="Muster Zones"
              value={musterZones}
              color="var(--primary-color)"
            />
          </div>

          <section style={styles.zoneInfoStrip}>
            <div>
              <h2 style={styles.zoneInfoTitle}>Zone Master Data</h2>

              <p style={styles.zoneInfoText}>
                Zone type and allowed departments define access control, safety
                rules, and alert generation logic.
              </p>
            </div>

            <div style={styles.zoneInfoMeta}>
              <span>
                Total Zones: <strong>{zones.length}</strong>
              </span>

              <span>
                Filtered: <strong>{filteredZones.length}</strong>
              </span>
            </div>
          </section>

          <div className="card">
            <input
              type="text"
              placeholder="Search by zone code, name, type, or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input"
              style={styles.searchInput}
            />
          </div>

          <section className="card">
            <div style={styles.tableHeader}>
              <div>
                <h2 className="card-title">Zone Directory</h2>

                <p style={styles.tableSubText}>
                  Safety access control configuration for all facility zones.
                </p>
              </div>

              <div style={styles.tableBadge}>{filteredZones.length} Zones</div>
            </div>

            {loading ? (
              <p style={styles.message}>Loading zones...</p>
            ) : filteredZones.length === 0 ? (
              <p style={styles.message}>No zones found.</p>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Zone Code</th>
                      <th>Zone Name</th>
                      <th>Zone Type</th>
                      <th>Allowed Departments</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredZones.map((zone) => (
                      <tr key={zone.id || zone.zone_code}>
                        <td>
                          <strong style={styles.zoneCode}>
                            {zone.zone_code || "-"}
                          </strong>
                        </td>

                        <td>{zone.zone_name || "-"}</td>

                        <td>
                          <ZoneBadge type={zone.zone_type} />
                        </td>

                        <td>
                          <div style={styles.departmentWrap}>
                            {Array.isArray(zone.allowed_departments) &&
                            zone.allowed_departments.length > 0 ? (
                              zone.allowed_departments.map((dept, index) => (
                                <span key={`${dept}-${index}`} style={styles.departmentText}>
                                  {dept}
                                  {index <
                                  zone.allowed_departments.length - 1
                                    ? ","
                                    : ""}
                                </span>
                              ))
                            ) : (
                              <span style={styles.noDept}>No departments</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {activeTab === "editor" && <ZoneEditor />}

      {activeTab === "heatmap" && <HeatmapPage />}
    </div>
  );
}

function StatCard({ title, value, color }) {
  return (
    <div className="card" style={styles.statCard}>
      <div style={{ ...styles.statDot, background: color }} />
      <p style={styles.statTitle}>{title}</p>
      <h2 style={styles.statValue}>{value}</h2>
    </div>
  );
}

function ZoneBadge({ type }) {
  const color = getZoneColor(type);

  return (
    <span
      style={{
        ...styles.badge,
        color,
        background: `${color}22`,
        border: `1px solid ${color}55`,
      }}
    >
      {formatText(type || "unknown")}
    </span>
  );
}

function getZoneType(zone) {
  return String(zone.zone_type || "").toLowerCase();
}

function getZoneColor(type) {
  const value = String(type || "unknown").toLowerCase();

  if (value === "safe") return "var(--success-color)";
  if (value === "danger") return "var(--danger-color)";
  if (value === "restricted") return "var(--warning-color)";
  if (value === "muster") return "var(--primary-color)";

  return "var(--text-soft)";
}

function formatText(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatAllowedDepartments(value) {
  if (!value) return "-";
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}

const styles = {
  tabs: {
    display: "flex",
    gap: "10px",
    marginBottom: "4px",
    flexWrap: "wrap",
  },

  tabButton: {
    border: "1px solid var(--border-color)",
    background: "var(--bg-secondary)",
    color: "var(--text-secondary)",
    padding: "10px 16px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "700",
  },

  activeTab: {
    background: "var(--primary-color)",
    color: "white",
    borderColor: "var(--primary-color)",
  },

  zoneInfoStrip: {
    background:
      "linear-gradient(90deg, rgba(59,130,246,0.10), rgba(59,130,246,0.04))",
    border: "1px solid var(--border-color)",
    borderRadius: "16px",
    padding: "14px 16px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    flexWrap: "wrap",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  zoneInfoTitle: {
    color: "var(--text-main)",
    fontSize: "15px",
    margin: 0,
  },

  zoneInfoText: {
    color: "var(--text-muted)",
    fontSize: "12px",
    margin: "4px 0 0",
  },

  zoneInfoMeta: {
    display: "flex",
    gap: "16px",
    color: "var(--text-secondary)",
    fontSize: "12px",
    flexWrap: "wrap",
  },

  searchInput: {
    width: "100%",
    maxWidth: "560px",
  },

  statCard: {
    minHeight: "92px",
    position: "relative",
  },

  statDot: {
    width: "10px",
    height: "10px",
    borderRadius: "999px",
    marginBottom: "8px",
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

  tableHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
    gap: "12px",
    flexWrap: "wrap",
  },

  tableSubText: {
    color: "var(--text-muted)",
    fontSize: "12px",
    marginTop: "4px",
  },

  tableBadge: {
    background: "rgba(59,130,246,0.12)",
    border: "1px solid rgba(59,130,246,0.35)",
    color: "var(--primary-color)",
    padding: "6px 12px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: "700",
  },

  zoneCode: {
    color: "var(--primary-color)",
    fontSize: "13px",
  },

  departmentWrap: {
    display: "flex",
    flexWrap: "wrap",
    gap: "4px",
  },

  departmentText: {
    color: "var(--text-main)",
    fontSize: "14px",
    fontWeight: "500",
  },

  noDept: {
    color: "var(--text-muted)",
    fontSize: "12px",
  },

  badge: {
    padding: "5px 10px",
    borderRadius: "999px",
    fontSize: "11px",
    fontWeight: "700",
    whiteSpace: "nowrap",
  },

  message: {
    color: "var(--text-muted)",
  },
};

export default Zones;