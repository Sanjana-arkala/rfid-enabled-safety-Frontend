import { useEffect, useState } from "react";
import api from "../api/axios";

function Readers() {
  const [readers, setReaders] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadReaders = async () => {
    try {
      setLoading(true);
      const response = await api.get("/readers/");
      setReaders(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Failed to load readers:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReaders();
  }, []);

  const filteredReaders = [...readers]
  .sort((a, b) =>
    String(a.reader_code || "").localeCompare(
      String(b.reader_code || "")
    )
  )
  .filter((reader) => {
    const keyword = search.toLowerCase();

    return (
      String(reader.reader_code || "").toLowerCase().includes(keyword) ||
      String(reader.reader_name || reader.name || "")
        .toLowerCase()
        .includes(keyword) ||
      String(reader.zone_code || reader.zone_name || "")
        .toLowerCase()
        .includes(keyword) ||
      String(reader.health_status || "")
        .toLowerCase()
        .includes(keyword)
    );
  });

  const totalReaders = readers.length;
  const onlineReaders = readers.filter((reader) =>
    ["online", "active"].includes(
      String(reader.health_status || "").toLowerCase()
    )
  ).length;
  const offlineReaders = readers.filter((reader) =>
    ["offline", "inactive"].includes(
      String(reader.health_status || "").toLowerCase()
    )
  ).length;
  const warningReaders = readers.filter(
    (reader) =>
      String(reader.health_status || "").toLowerCase() ===
      "warning"
  ).length;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">RFID Readers</h1>
          <p className="page-subtitle">
            Monitor RFID reader health, zone mapping, and last seen status.
          </p>
        </div>

        <button onClick={loadReaders} className="primary-button">
          Refresh
        </button>
      </div>

      <div className="responsive-grid-4">
        <StatCard title="Total Readers" value={totalReaders} />
        <StatCard title="Online Readers" value={onlineReaders} />
        <StatCard title="Offline Readers" value={offlineReaders} />
        <StatCard title="Warnings" value={warningReaders} />
      </div>

      <div className="card">
        <input
          type="text"
          placeholder="Search by reader code, name, zone, or status..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input"
          style={styles.searchInput}
        />
      </div>

      <section className="card">
        <h2 className="card-title">Reader Directory</h2>

        {loading ? (
          <p style={styles.message}>Loading readers...</p>
        ) : filteredReaders.length === 0 ? (
          <p style={styles.message}>No readers found.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Reader Code</th>
                  <th>Reader Name</th>
                  <th>Zone Code</th>
                  <th>Zone Name</th>
                  <th>Health Status</th>
                  <th>Last Seen At</th>
                </tr>
              </thead>

              <tbody>
                {filteredReaders.map((reader) => (
                  <tr key={reader.id || reader.reader_code}>
                    <td>{reader.reader_code || "-"}</td>
                    <td>{reader.reader_name || reader.name || "-"}</td>
                    <td>{reader.zone_code || "-"}</td>
                    <td>{reader.zone_name || "-"}</td>
                    <td>
                      <StatusBadge
                         status={reader.health_status}
                      />
                    </td>
                    <td>
                      {reader.last_seen_at
                        ? new Date(reader.last_seen_at).toLocaleString()
                        : "-"}
                    </td>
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

function StatCard({ title, value }) {
  return (
    <div className="card" style={styles.statCard}>
      <p style={styles.statTitle}>{title}</p>
      <h2 style={styles.statValue}>{value}</h2>
    </div>
  );
}

function StatusBadge({ status }) {
  const value = String(status || "unknown").toLowerCase();

  let color = "var(--text-soft)";

  if (value === "online" || value === "active") {
    color = "var(--success-color)";
  } else if (value === "warning") {
    color = "var(--warning-color)";
  } else if (value === "offline" || value === "inactive") {
    color = "var(--danger-color)";
  }

  return (
    <span
      style={{
        ...styles.badge,
        color,
        background: `${color}22`,
        border: `1px solid ${color}55`,
      }}
    >
      {formatText(status || "unknown")}
    </span>
  );
}

function formatText(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const styles = {
  searchInput: {
    width: "100%",
    maxWidth: "560px",
  },

  statCard: {
    minHeight: "90px",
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
    padding: "4px 9px",
    borderRadius: "999px",
    fontSize: "11px",
    fontWeight: "700",
    whiteSpace: "nowrap",
  },

  message: {
    color: "var(--text-muted)",
  },
};

export default Readers;