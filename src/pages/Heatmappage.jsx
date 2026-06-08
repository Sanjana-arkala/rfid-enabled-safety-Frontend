import { useEffect, useState } from "react";
import api from "../api/axios";
import Heatmap from "../components/Heatmap";
import { createDashboardWebSocket } from "../services/websocketService";

function HeatmapPage() {
  const [heatmapData, setHeatmapData] = useState(null);
  const [days, setDays] = useState(1);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [liveStatus, setLiveStatus] = useState("Connecting...");

  const loadHeatmapData = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/analytics/zone-occupancy?days=${days}`);
      setHeatmapData(response.data);
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Failed to load heatmap data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHeatmapData();
  }, [days]);

  useEffect(() => {
    const disconnect = createDashboardWebSocket({
      onOpen: () => {
        setLiveStatus("Live");
      },

      onClose: () => {
        setLiveStatus("Disconnected");
      },

      onError: () => {
        setLiveStatus("Error");
      },

      onMessage: (data) => {
        const refreshEvents = [
          "tracking_update",
          "alert_created",
          "reader_status_changed",
          "buffered_event_created",
          "alert_auto_resolved",
          "alert_auto_closed",
          "fire_alarm_triggered",
          "fire_alarm_cleared",
        ];

        if (refreshEvents.includes(data.type)) {
          loadHeatmapData();
        }
      },
    });

    return () => {
      disconnect();
    };
  }, [days]);

  const zones = heatmapData?.zones || [];

  const totalVisits = zones.reduce(
    (sum, zone) => sum + Number(zone.total_visits || 0),
    0
  );

  const currentOccupancy = zones.reduce(
    (sum, zone) => sum + Number(zone.current_occupancy || 0),
    0
  );

  const highHeatZones = zones.filter((zone) => zone.heat_level === "high").length;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Zone Activity Heatmap</h1>
          <p className="page-subtitle">
            Visualize RFID tracking density, current occupancy, and zone activity risk.
          </p>

          <p style={styles.liveText}>
            WebSocket: <strong>{liveStatus}</strong>
            {lastUpdated && (
              <>
                {" "}· Last updated: {lastUpdated.toLocaleTimeString()}
              </>
            )}
          </p>
        </div>

        <div style={styles.actions}>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            style={styles.select}
          >
            <option value={1}>Last 24 Hours</option>
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days</option>
          </select>

          <button onClick={loadHeatmapData} className="primary-button">
            Refresh
          </button>
        </div>
      </div>

      <div className="responsive-grid-4">
        <StatCard title="Zones Monitored" value={zones.length} />
        <StatCard title="Total Visits" value={totalVisits} />
        <StatCard title="Current Occupancy" value={currentOccupancy} />
        <StatCard title="High Heat Zones" value={highHeatZones} danger />
      </div>

      <section className="card">
        <div style={styles.panelHeader}>
          <div>
            <h2 className="card-title">Facility Heatmap View</h2>
            <p style={styles.panelSub}>
              Heat intensity is based on RFID event count per zone.
            </p>
          </div>

          <div style={styles.legend}>
            <LegendItem color="#22c55e" label="Low" />
            <LegendItem color="#facc15" label="Medium" />
            <LegendItem color="#ef4444" label="High" />
          </div>
        </div>

        <Heatmap zones={zones} />
      </section>

      <section className="card">
        <h2 className="card-title">Zone Activity Summary</h2>

        {loading ? (
          <p style={styles.emptyText}>Loading heatmap data...</p>
        ) : zones.length === 0 ? (
          <p style={styles.emptyText}>No zone activity data found.</p>
        ) : (
          <div style={styles.zoneGrid}>
            {zones.map((zone) => (
              <ZoneCard key={zone.zone_code} zone={zone} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ title, value, danger = false }) {
  return (
    <div className="card">
      <p style={styles.statTitle}>{title}</p>
      <h2
        style={{
          ...styles.statValue,
          color: danger ? "#ef4444" : "#0f172a",
          WebkitTextFillColor: danger ? "#ef4444" : "#0f172a",
        }}
      >
        {value}
      </h2>
    </div>
  );
}

function ZoneCard({ zone }) {
  const color = getHeatColor(zone.heat_level);

  return (
    <div style={{ ...styles.zoneCard, borderColor: `${color}55` }}>
      <div style={styles.zoneTop}>
        <div>
          <h3 style={styles.zoneName}>{zone.zone_name}</h3>
          <p style={styles.zoneCode}>
            {zone.zone_code} · {formatText(zone.zone_type)}
          </p>
        </div>

        <span
          style={{
            ...styles.heatBadge,
            color,
            background: `${color}22`,
            borderColor: `${color}55`,
          }}
        >
          {formatText(zone.heat_level)}
        </span>
      </div>

      <div style={styles.zoneMetrics}>
        <MiniMetric label="Visits" value={zone.total_visits} />
        <MiniMetric label="Occupancy" value={zone.current_occupancy} />
        <MiniMetric
          label="Time Spent"
          value={`${zone.estimated_time_spent_minutes || 0} min`}
        />
      </div>

      <div style={styles.progressTrack}>
        <div
          style={{
            ...styles.progressFill,
            width: `${getHeatWidth(zone.heat_level)}%`,
            background: color,
            boxShadow: `0 0 12px ${color}66`,
          }}
        />
      </div>
    </div>
  );
}

function MiniMetric({ label, value }) {
  return (
    <div style={styles.miniMetric}>
      <span>{label}</span>
      <strong>{value ?? 0}</strong>
    </div>
  );
}

function LegendItem({ color, label }) {
  return (
    <span style={styles.legendItem}>
      <span style={{ ...styles.legendDot, background: color }} />
      {label}
    </span>
  );
}

function getHeatColor(level) {
  const value = String(level || "").toLowerCase();

  if (value === "high") return "#ef4444";
  if (value === "medium") return "#facc15";

  return "#22c55e";
}

function getHeatWidth(level) {
  const value = String(level || "").toLowerCase();

  if (value === "high") return 100;
  if (value === "medium") return 60;

  return 30;
}

function formatText(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const styles = {
  actions: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },

  select: {
    background: "#0f172a",
    color: "white",
    border: "1px solid #334155",
    borderRadius: "10px",
    padding: "10px 12px",
    outline: "none",
  },

  panelHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    flexWrap: "wrap",
    marginBottom: "14px",
  },

  panelSub: {
    color: "#94a3b8",
    fontSize: "13px",
    marginTop: "4px",
  },

  legend: {
    display: "flex",
    gap: "14px",
    color: "#cbd5e1",
    fontSize: "12px",
    flexWrap: "wrap",
  },

  legendItem: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },

  legendDot: {
    width: "10px",
    height: "10px",
    borderRadius: "999px",
  },

  statTitle: {
    color: "#94a3b8",
    margin: 0,
    fontSize: "13px",
  },

  statValue: {
    marginTop: "10px",
    marginBottom: 0,
    fontSize: "30px",
  },

  zoneGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: "14px",
  },

  zoneCard: {
    background: "#020617",
    border: "1px solid #1e293b",
    borderRadius: "16px",
    padding: "14px",
    display: "grid",
    gap: "14px",
  },

  zoneTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    alignItems: "flex-start",
  },

  zoneName: {
    color: "white",
    margin: 0,
    fontSize: "16px",
  },

  zoneCode: {
    color: "#94a3b8",
    marginTop: "5px",
    fontSize: "12px",
  },

  heatBadge: {
    border: "1px solid",
    borderRadius: "999px",
    padding: "5px 10px",
    fontSize: "11px",
    fontWeight: "800",
  },

  zoneMetrics: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "8px",
  },

  miniMetric: {
    background: "#0f172a",
    border: "1px solid #1e293b",
    borderRadius: "12px",
    padding: "10px",
    display: "grid",
    gap: "5px",
    color: "#94a3b8",
    fontSize: "11px",
  },

  progressTrack: {
    height: "9px",
    background: "#1e293b",
    borderRadius: "999px",
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    borderRadius: "999px",
  },

  emptyText: {
    color: "#94a3b8",
  },

  liveText: {
    color: "var(--text-muted)",
    marginTop: "6px",
    fontSize: "13px",
  },
};

export default HeatmapPage;