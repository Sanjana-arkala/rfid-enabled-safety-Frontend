import { useEffect, useState } from "react";
import {
  MapContainer,
  ImageOverlay,
  Rectangle,
  Marker,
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

const zones = [
  { code: "ZONE_A", name: "CONTROL ROOM", type: "safe" },
  { code: "ZONE_B", name: "EXCAVATION AREA", type: "restricted" },
  { code: "ZONE_C", name: "BLASTING ZONE", type: "danger" },
  { code: "ZONE_D", name: "TUNNEL RISK AREA", type: "danger" },
  { code: "ZONE_E", name: "ELECTRICAL CONTROL", type: "restricted" },
  { code: "ZONE_F", name: "EMERGENCY MUSTER", type: "muster" },
];

const zoneColors = {
  safe: "#22c55e",
  danger: "#ef4444",
  restricted: "#f97316",
  muster: "#3b82f6",
};

const workerColors = {
  safe: "#22c55e",
  warning: "#facc15",
  alert: "#ef4444",
  offline: "#64748b",
};

function FacilityMap({ workers = [] }) {
  const [liveWorkers, setLiveWorkers] = useState(workers);

  useEffect(() => {
    setLiveWorkers(workers);
  }, [workers]);

  useEffect(() => {
    const socket = new WebSocket("ws://127.0.0.1:8000/ws");

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (
        data.type !== "tracking_update" &&
        data.type !== "alert_created"
      ) {
        return;
      }

      setLiveWorkers((currentWorkers) => {
        const existingIndex = currentWorkers.findIndex(
          (worker) => worker.tag_id === data.tag_id
        );

        const updatedWorker = {
          ...(existingIndex >= 0 ? currentWorkers[existingIndex] : {}),
          full_name: data.worker_name,
          tag_id: data.tag_id,
          department: data.department,
          current_zone: data.zone_name,
          zone_code: data.zone_code,
          status: data.worker_status,
          safety_status: data.worker_status,
          last_seen_time: data.created_at,
        };

        if (existingIndex >= 0) {
          const copy = [...currentWorkers];
          copy[existingIndex] = updatedWorker;
          return copy;
        }

        return [...currentWorkers, updatedWorker];
      });
    };

    return () => {
      socket.close();
    };
  }, []);

  return (
    <div style={styles.wrapper}>
      <GlobalLeafletStyles />

      <div style={styles.mapToolbar}>
        <div style={styles.liveBadge}>● Live Worker Tracking</div>

        <div style={styles.legend}>
          <LegendItem color="#22c55e" label="Safe" />
          <LegendItem color="#facc15" label="Warning" />
          <LegendItem color="#ef4444" label="Alert" />
          <LegendItem color="#64748b" label="Offline" />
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

          {zones.map((zone) => (
            <Rectangle
              key={zone.code}
              bounds={zoneBounds[zone.code]}
              pathOptions={{
                color: zoneColors[zone.type],
                fillColor: zoneColors[zone.type],
                fillOpacity: 0.15,
                weight: 2,
                opacity: 1,
              }}
            >
              <Tooltip permanent direction="center" opacity={1}>
                <div style={styles.zonePlainLabel}>{zone.name}</div>
              </Tooltip>

              <Popup>
                <strong>{zone.name}</strong>
                <br />
                Zone Code: {zone.code}
                <br />
                Zone Type: {formatText(zone.type)}
              </Popup>
            </Rectangle>
          ))}

          {zones.map((zone) => (
            <Marker
              key={`reader-${zone.code}`}
              position={getReaderPosition(zone.code)}
              icon={createReaderIcon()}
            >
              <Popup>
                <strong>RFID Reader</strong>
                <br />
                Zone: {zone.code}
                <br />
                Area: {zone.name}
              </Popup>
            </Marker>
          ))}

          {liveWorkers.map((worker, index) => {
            const position = getWorkerPosition(worker, index);

            if (!position) return null;

            const status = String(
              worker.safety_status || worker.status || "offline"
            ).toLowerCase();

            const workerColor = workerColors[status] || workerColors.offline;

            const initials = (worker.full_name || worker.name || "W")
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();

            return (
              <Marker
                key={worker.id || worker.tag_id}
                position={position}
                icon={createWorkerIcon(initials, workerColor, status)}
              >
                <Popup>
                  <div style={{ minWidth: "220px" }}>
                    <h3
                      style={{
                        margin: 0,
                        marginBottom: "10px",
                        color: workerColor,
                      }}
                    >
                      {worker.full_name || worker.name || "Worker"}
                    </h3>

                    <div style={{ lineHeight: 1.7 }}>
                      <div>
                        <strong>Employee:</strong> {worker.employee_code || "-"}
                      </div>
                      <div>
                        <strong>Tag ID:</strong> {worker.tag_id || "-"}
                      </div>
                      <div>
                        <strong>Department:</strong> {worker.department || "-"}
                      </div>
                      <div>
                        <strong>Zone:</strong>{" "}
                        {worker.current_zone || worker.last_seen_location || "-"}
                      </div>
                      <div>
                        <strong>Status:</strong>{" "}
                        <span style={{ color: workerColor, fontWeight: "700" }}>
                          {formatText(status)}
                        </span>
                      </div>
                      <div>
                        <strong>Battery:</strong>{" "}
                        {worker.tag_battery_level ?? 100}%
                      </div>
                      <div>
                        <strong>Last Seen:</strong>{" "}
                        {worker.last_seen_time
                          ? new Date(worker.last_seen_time).toLocaleString()
                          : "-"}
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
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

function getWorkerPosition(worker, index) {
  const zoneCodeMap = {
    "Control Room": "ZONE_A",
    "Excavation Area": "ZONE_B",
    "Blasting Zone": "ZONE_C",
    "Tunnel Risk Area": "ZONE_D",
    "Electrical Control Room": "ZONE_E",
    "Electrical Control": "ZONE_E",
    "Emergency Muster Point": "ZONE_F",
    "Emergency Muster": "ZONE_F",
    "CONTROL ROOM": "ZONE_A",
    "EXCAVATION AREA": "ZONE_B",
    "BLASTING ZONE": "ZONE_C",
    "TUNNEL RISK AREA": "ZONE_D",
    "ELECTRICAL CONTROL": "ZONE_E",
    "EMERGENCY MUSTER": "ZONE_F",
  };

  const zoneCode =
    worker.zone_code ||
    zoneCodeMap[worker.current_zone] ||
    worker.current_zone;

  const bounds = zoneBounds[zoneCode];

  if (!bounds) return null;

  const [[y1, x1], [y2, x2]] = bounds;

  const offsets = [
    [0, 0],
    [4, 4],
    [-4, -4],
    [4, -4],
    [-4, 4],
    [0, 6],
    [6, 0],
    [-6, 0],
  ];

  const [offsetY, offsetX] = offsets[index % offsets.length];

  return [(y1 + y2) / 2 + offsetY, (x1 + x2) / 2 + offsetX];
}

function getReaderPosition(zoneCode) {
  const bounds = zoneBounds[zoneCode];
  const [[y1, x1], [y2, x2]] = bounds;

  return [y1 + 4, x2 - 4];
}

function createWorkerIcon(initials, color, status) {
  const showPulse = status === "alert" || status === "warning";

  return L.divIcon({
    html: `
      <div style="
        position:relative;
        width:34px;
        height:34px;
        display:flex;
        align-items:center;
        justify-content:center;
      ">
        ${
          showPulse
            ? `
          <div style="
            position:absolute;
            width:34px;
            height:34px;
            border-radius:50%;
            background:${color};
            opacity:0.35;
            animation:rfidPulse 1.8s infinite;
          "></div>
        `
            : ""
        }

        <div style="
          width:26px;
          height:26px;
          border-radius:50%;
          background:${color};
          border:2px solid rgba(255,255,255,0.95);
          display:flex;
          align-items:center;
          justify-content:center;
          color:white;
          font-size:10px;
          font-weight:800;
          box-shadow:0 0 14px ${color};
        ">
          ${initials}
        </div>
      </div>
    `,
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

function createReaderIcon() {
  return L.divIcon({
    html: `
      <div style="
        width:24px;
        height:24px;
        border-radius:8px;
        background:#020617;
        border:2px solid #38bdf8;
        display:flex;
        align-items:center;
        justify-content:center;
        color:#38bdf8;
        font-size:12px;
        font-weight:700;
        box-shadow:0 0 12px rgba(56,189,248,0.65);
      ">
        📡
      </div>
    `,
    className: "",
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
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
        @keyframes rfidPulse {
          0% {
            transform: scale(0.85);
            opacity: 0.5;
          }

          70% {
            transform: scale(1.4);
            opacity: 0;
          }

          100% {
            transform: scale(0.85);
            opacity: 0;
          }
        }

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

        .leaflet-control-zoom {
          border: none !important;
        }

        .leaflet-control-zoom a {
          background: #0f172a !important;
          color: white !important;
          border: 1px solid #334155 !important;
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
    background: "rgba(34,197,94,0.12)",
    border: "1px solid rgba(34,197,94,0.35)",
    color: "var(--success-color)",
    padding: "6px 12px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: "700",
    boxShadow: "0 0 14px rgba(34,197,94,0.12)",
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
    boxShadow: "0 4px 14px var(--shadow-color)",
  },

  legendColor: {
    width: "9px",
    height: "9px",
    borderRadius: "50%",
    border: "1px solid rgba(255,255,255,0.4)",
  },

  mapContainer: {
    height: "560px",
    borderRadius: "18px",
    overflow: "hidden",
    border: "1px solid var(--border-color)",
    background:
      "radial-gradient(circle at top, rgba(37,99,235,0.12), transparent 40%), #020617",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  map: {
    height: "100%",
    width: "100%",
    background: "#020617",
  },

  zonePlainLabel: {
    background: "rgba(2, 6, 23, 0.75)",
    color: "#ffffff",
    padding: "6px 10px",
    borderRadius: "8px",
    fontSize: "11px",
    fontWeight: "900",
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    textAlign: "center",
    textShadow: "0 2px 6px rgba(0,0,0,0.9)",
    whiteSpace: "nowrap",
  }
};

export default FacilityMap;