import { useState } from "react";
import api from "../api/axios";

function TrackingHistory() {
  const [events, setEvents] = useState([]);
  const [tagId, setTagId] = useState("");
  const [startDateTime, setStartDateTime] = useState("");
  const [endDateTime, setEndDateTime] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadTrackingHistory = async () => {
    try {
      setLoading(true);
      setError("");

      if (!tagId.trim()) {
        setEvents([]);
        setError("Please enter a Tag ID. Example: TAG001");
        return;
      }

      const params = {};

      if (startDateTime) {
        params.start_datetime = new Date(startDateTime).toISOString();
      }

      if (endDateTime) {
        params.end_datetime = new Date(endDateTime).toISOString();
      }

      const response = await api.get(`/tracking/history/${tagId.trim()}`, {
        params,
      });

      const data = Array.isArray(response.data)
        ? response.data
        : response.data.events || [];

      const sorted = [...data].sort((a, b) => {
        const aTime = new Date(a.created_at || a.timestamp).getTime();
        const bTime = new Date(b.created_at || b.timestamp).getTime();
        return bTime - aTime;
      });

      setEvents(sorted);
    } catch (err) {
      console.error("Failed to load tracking history:", err);
      setError("Failed to load tracking history. Check Tag ID or backend route.");
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setTagId("");
    setStartDateTime("");
    setEndDateTime("");
    setEvents([]);
    setError("");
  };

  const uniqueZones = new Set(
    events.map((event) => event.zone_name || event.zone_code).filter(Boolean)
  ).size;

  const uniqueReaders = new Set(
    events.map((event) => event.reader_code || event.reader_id).filter(Boolean)
  ).size;

  const firstEvent = events[events.length - 1];
  const latestEvent = events[0];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Tracking History</h1>

          <p className="page-subtitle">
            Search RFID movement history by Tag ID and date/time range.
          </p>
        </div>

        <button onClick={clearFilters} className="secondary-button">
          Clear
        </button>
      </div>

      {error && <div style={styles.errorBox}>{error}</div>}

      <section style={styles.investigationStrip}>
        <div>
          <h2 style={styles.stripTitle}>RFID Movement Investigation</h2>
          <p style={styles.stripText}>
            {events.length > 0
              ? `Showing ${events.length} tracking events for ${tagId}.`
              : "Enter a Tag ID to investigate historical RFID reads."}
          </p>
        </div>

        <div style={styles.stripBadges}>
          <span style={styles.stripBadge}>
            Tag: <strong>{tagId || "-"}</strong>
          </span>

          <span style={styles.stripBadge}>
            Zones: <strong>{uniqueZones}</strong>
          </span>

          <span style={styles.stripBadge}>
            Readers: <strong>{uniqueReaders}</strong>
          </span>
        </div>
      </section>

      <section className="card">
        <div style={styles.filterGrid}>
          <div style={styles.field}>
            <label style={styles.label}>Tag ID</label>

            <input
              type="text"
              placeholder="Example: TAG001"
              value={tagId}
              onChange={(e) => setTagId(e.target.value)}
              className="input"
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Start Date & Time</label>

            <input
              type="datetime-local"
              value={startDateTime}
              onChange={(e) => setStartDateTime(e.target.value)}
              className="input"
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>End Date & Time</label>

            <input
              type="datetime-local"
              value={endDateTime}
              onChange={(e) => setEndDateTime(e.target.value)}
              className="input"
            />
          </div>

          <div style={styles.buttonGroup}>
            <button onClick={loadTrackingHistory} className="primary-button">
              {loading ? "Searching..." : "Search"}
            </button>
          </div>
        </div>
      </section>

      <div className="responsive-grid-4">
        <SummaryCard title="Total Events" value={events.length} />
        <SummaryCard title="Zones Visited" value={uniqueZones} />
        <SummaryCard title="Readers Used" value={uniqueReaders} />
        <SummaryCard
          title="Latest Seen"
          value={
            latestEvent?.created_at
              ? new Date(latestEvent.created_at).toLocaleTimeString()
              : "-"
          }
        />
      </div>

      <div style={styles.contentGrid}>
        <section className="card">
          <div style={styles.panelHeader}>
            <div>
              <h2 className="card-title">Tracking Events</h2>
              <p style={styles.panelSub}>
                Raw RFID reads ordered by latest event time.
              </p>
            </div>

            <span style={styles.countBadge}>{events.length} records</span>
          </div>

          {loading ? (
            <p style={styles.message}>Loading tracking history...</p>
          ) : events.length === 0 ? (
            <p style={styles.message}>No tracking events found.</p>
          ) : (
            <>
              {events.length > 0 && (
                <div style={styles.identityBox}>
                  <div style={styles.identityIcon}>👤</div>

                  <div style={styles.identityItem}>
                    <span>Tag ID:</span>
                    <strong>{tagId}</strong>
                  </div>

                  <div style={styles.identityDivider} />

                  <div style={styles.identityItem}>
                    <span>Worker:</span>
                    <strong>{events[0]?.worker_name || "-"}</strong>
                  </div>
                </div>
              )}

              <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Event ID</th>
                    <th>Reader</th>
                    <th>Zone</th>
                    <th>RSSI</th>
                    <th>Battery</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>

                <tbody>
                  {events.map((event) => (
                    <tr key={event.id}>
                      <td>{event.id}</td>
                      <td>{event.reader_code || event.reader_id || "-"}</td>
                      <td>{event.zone_name || event.zone_code || "-"}</td>
                      <td>{event.rssi ?? "-"}</td>
                      <td>
                        {event.battery_percentage !== undefined &&
                        event.battery_percentage !== null
                          ? `${event.battery_percentage}%`
                          : "-"}
                      </td>
                      <td>
                        {event.created_at
                          ? new Date(event.created_at).toLocaleString()
                          : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </>
          )}
        </section>

        <section className="card" style={styles.timelineCard}>
          <div style={styles.panelHeader}>
            <div>
              <h2 className="card-title">Movement Timeline</h2>
              <p style={styles.panelSub}>Latest movement trail.</p>
            </div>
          </div>

          {events.length === 0 ? (
            <p style={styles.message}>No timeline available.</p>
          ) : (
            <div style={styles.timeline}>
              {events.slice(0, 8).map((event, index) => (
                <div key={event.id || index} style={styles.timelineItem}>
                  <div style={styles.stepCircle}>{index + 1}</div>

                  <div>
                    <h3 style={styles.timelineTitle}>
                      {event.zone_name || event.zone_code || "Unknown Zone"}
                    </h3>

                    <p style={styles.timelineMeta}>
                      Reader: {event.reader_code || event.reader_id || "-"}
                    </p>

                    <p style={styles.timelineMeta}>
                      RSSI: {event.rssi ?? "-"} · Battery:{" "}
                      {event.battery_percentage !== undefined &&
                      event.battery_percentage !== null
                        ? `${event.battery_percentage}%`
                        : "-"}
                    </p>

                    <p style={styles.timelineTime}>
                      {event.created_at
                        ? new Date(event.created_at).toLocaleString()
                        : "-"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {firstEvent && latestEvent && (
            <div style={styles.rangeBox}>
              <span>
                First Seen:{" "}
                <strong>
                  {firstEvent.created_at
                    ? new Date(firstEvent.created_at).toLocaleString()
                    : "-"}
                </strong>
              </span>

              <span>
                Latest Seen:{" "}
                <strong>
                  {latestEvent.created_at
                    ? new Date(latestEvent.created_at).toLocaleString()
                    : "-"}
                </strong>
              </span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function SummaryCard({ title, value }) {
  return (
    <div className="card" style={styles.summaryCard}>
      <p style={styles.summaryTitle}>{title}</p>
      <h2 style={styles.summaryValue}>{value}</h2>
    </div>
  );
}

const styles = {
  investigationStrip: {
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

  stripTitle: {
    color: "var(--text-main)",
    margin: 0,
    fontSize: "15px",
  },

  stripText: {
    color: "var(--text-muted)",
    margin: "4px 0 0",
    fontSize: "12px",
  },

  stripBadges: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },

  stripBadge: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    color: "var(--text-secondary)",
    borderRadius: "999px",
    padding: "6px 10px",
    fontSize: "12px",
  },

  filterGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "16px",
    alignItems: "end",
  },

  field: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },

  label: {
    color: "var(--text-muted)",
    fontWeight: "700",
    fontSize: "12px",
  },

  buttonGroup: {
    display: "flex",
    alignItems: "end",
  },

  contentGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.4fr) minmax(320px, 0.8fr)",
    gap: "16px",
    alignItems: "start",
  },

  panelHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "12px",
    marginBottom: "14px",
  },

  panelSub: {
    color: "var(--text-muted)",
    marginTop: "4px",
    fontSize: "12px",
  },

  countBadge: {
    background: "rgba(59,130,246,0.12)",
    border: "1px solid rgba(59,130,246,0.35)",
    color: "var(--primary-color)",
    borderRadius: "999px",
    padding: "5px 10px",
    fontSize: "11px",
    fontWeight: "800",
    whiteSpace: "nowrap",
  },

  timelineCard: {
    maxHeight: "620px",
    overflowY: "auto",
  },

  timeline: {
    display: "grid",
    gap: "10px",
  },

  timelineItem: {
    display: "flex",
    gap: "10px",
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
    borderRadius: "12px",
    padding: "10px",
  },

  stepCircle: {
    width: "26px",
    height: "26px",
    borderRadius: "999px",
    background: "var(--primary-color)",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "800",
    fontSize: "12px",
    flexShrink: 0,
  },

  timelineTitle: {
    color: "var(--text-main)",
    margin: 0,
    fontSize: "13px",
  },

  timelineMeta: {
    color: "var(--text-secondary)",
    margin: "4px 0 0",
    fontSize: "12px",
  },

  timelineTime: {
    color: "var(--text-muted)",
    margin: "6px 0 0",
    fontSize: "11px",
  },

  rangeBox: {
    marginTop: "14px",
    borderTop: "1px solid var(--border-color)",
    paddingTop: "12px",
    display: "grid",
    gap: "8px",
    color: "var(--text-muted)",
    fontSize: "12px",
  },

  summaryCard: {
    minHeight: "90px",
  },

  summaryTitle: {
    color: "var(--text-muted)",
    margin: 0,
    fontSize: "12px",
  },

  summaryValue: {
    color: "var(--text-main)",
    margin: "8px 0 0",
    fontSize: "24px",
  },

  errorBox: {
    background: "rgba(239,68,68,0.12)",
    color: "var(--danger-color)",
    padding: "12px",
    borderRadius: "10px",
    border: "1px solid rgba(239,68,68,0.35)",
  },

  message: {
    color: "var(--text-muted)",
  },

  identityBox: {
    marginBottom: "20px",
    background: "linear-gradient(90deg, rgba(59,130,246,0.08), rgba(59,130,246,0.02))",
    border: "1px solid rgba(59,130,246,0.22)",
    borderRadius: "16px",
    padding: "14px 18px",
    display: "flex",
    alignItems: "center",
    gap: "22px",
    flexWrap: "wrap",
  },

  identityIcon: {
    width: "42px",
    height: "42px",
    borderRadius: "50%",
    background: "rgba(59,130,246,0.14)",
    color: "var(--primary-color)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "18px",
  },

  identityItem: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    color: "var(--text-main)",
    fontSize: "16px",
  },

  identityDivider: {
    width: "1px",
    height: "34px",
    background: "var(--border-color)",
  },
};

export default TrackingHistory;