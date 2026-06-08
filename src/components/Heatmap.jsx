import {
  MapContainer,
  ImageOverlay,
  Rectangle,
  Popup,
  Tooltip,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

import facilityMapImage from "../assets/facility-map-bg.png";

const imageBounds = [
  [0, 0],
  [100, 100],
];

const zoneBounds = {
  ZONE_A: [[8, 6], [42, 32]],
  ZONE_B: [[8, 34], [42, 58]],
  ZONE_C: [[8, 60], [42, 92]],
  ZONE_D: [[44, 6], [82, 32]],
  ZONE_E: [[44, 34], [82, 58]],
  ZONE_F: [[44, 60], [82, 92]],
};

const staticZones = [
  { code: "ZONE_A", name: "CONTROL ROOM", type: "safe" },
  { code: "ZONE_B", name: "EXCAVATION AREA", type: "danger" },
  { code: "ZONE_C", name: "BLASTING ZONE", type: "danger" },
  { code: "ZONE_D", name: "TUNNEL RISK AREA", type: "danger" },
  { code: "ZONE_E", name: "ELECTRICAL CONTROL", type: "restricted" },
  { code: "ZONE_F", name: "EMERGENCY MUSTER", type: "muster" },
];

const heatmapColors = {
  low: "#22c55e",
  medium: "#facc15",
  high: "#f97316",
};

function Heatmap({ zones = [] }) {
  return (
    <div style={styles.wrapper}>
      <GlobalLeafletStyles />

      <div style={styles.mapToolbar}>
        <div style={styles.liveBadge}>● Live Zone Activity Heatmap</div>

        <div style={styles.legend}>
          <LegendItem color="#22c55e" label="Low Activity" />
          <LegendItem color="#facc15" label="Medium Activity" />
          <LegendItem color="#f97316" label="High Activity" />
        </div>
      </div>

      <div style={styles.mapContainer}>
        <MapContainer
          center={[50, 50]}
          zoom={4}
          minZoom={3}
          maxZoom={6}
          style={styles.map}
          crs={L.CRS.Simple}
          attributionControl={false}
        >
          <ImageOverlay url={facilityMapImage} bounds={imageBounds} />

          {staticZones.map((staticZone) => {
            const activity = zones.find(
              (zone) => zone.zone_code === staticZone.code
            );

            const heatLevel = activity?.heat_level || "low";
            const heatColor = heatmapColors[heatLevel] || heatmapColors.low;
            const visits = activity?.total_visits || 0;
            const occupancy = activity?.current_occupancy || 0;
            const timeSpent = activity?.estimated_time_spent_minutes || 0;

            return (
              <Rectangle
                key={staticZone.code}
                bounds={zoneBounds[staticZone.code]}
                pathOptions={{
                  color: heatColor,
                  fillColor: heatColor,
                  fillOpacity: getHeatOpacity(heatLevel),
                  weight: 3,
                  opacity: 1,
                }}
              >
                <Tooltip permanent direction="center" opacity={1}>
                  <div style={styles.zoneLabel}>
                    <div>{staticZone.name}</div>
                    <span style={{ color: heatColor }}>
                      {visits} visits · {formatText(heatLevel)}
                    </span>
                  </div>
                </Tooltip>

                <Popup>
                  <strong>{staticZone.name}</strong>
                  <br />
                  Zone Code: {staticZone.code}
                  <br />
                  Zone Type: {formatText(staticZone.type)}
                  <br />
                  Heat Level: {formatText(heatLevel)}
                  <br />
                  Total Visits: {visits}
                  <br />
                  Current Occupancy: {occupancy}
                  <br />
                  Estimated Time Spent: {timeSpent} min
                </Popup>
              </Rectangle>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}

function getHeatOpacity(level) {
  if (level === "high") return 0.55;
  if (level === "medium") return 0.38;
  return 0.22;
}

function LegendItem({ color, label }) {
  return (
    <div style={styles.legendItem}>
      <span
        style={{
          ...styles.legendColor,
          background: color,
          boxShadow: `0 0 10px ${color}`,
        }}
      />
      <span>{label}</span>
    </div>
  );
}

function formatText(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function GlobalLeafletStyles() {
  return (
    <style>
      {`
        .leaflet-container {
          background: #020617 !important;
          font-family: Inter, sans-serif;
        }

        .leaflet-popup-content-wrapper {
          background: #0f172a;
          color: white;
          border-radius: 14px;
          border: 1px solid #334155;
          box-shadow: 0 20px 40px rgba(0,0,0,0.45);
        }

        .leaflet-popup-tip {
          background: #0f172a;
        }

        .leaflet-tooltip {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
        }
      `}
    </style>
  );
}

const styles = {
  wrapper: {
    width: "100%",
  },

  mapToolbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
    marginBottom: "12px",
  },

  liveBadge: {
    background: "rgba(249,115,22,0.12)",
    border: "1px solid rgba(249,115,22,0.35)",
    color: "var(--orange-color)",
    padding: "6px 12px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: "700",
  },

  legend: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
  },

  legendItem: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "999px",
    padding: "6px 10px",
    color: "var(--text-main)",
    fontSize: "12px",
    fontWeight: "600",
  },

  legendColor: {
    width: "9px",
    height: "9px",
    borderRadius: "50%",
  },

  mapContainer: {
    height: "560px",
    borderRadius: "18px",
    overflow: "hidden",
    border: "1px solid var(--border-color)",
    background: "#020617",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  map: {
    height: "100%",
    width: "100%",
    background: "#020617",
  },

  zoneLabel: {
    background: "rgba(2,6,23,0.55)",
    color: "white",
    fontSize: "10px",
    fontWeight: "800",
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    textAlign: "center",
    textShadow: "0 0 6px rgba(0,0,0,0.9)",
    whiteSpace: "nowrap",
    padding: "4px 6px",
    borderRadius: "8px",
  },
};

export default Heatmap;