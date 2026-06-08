import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  ImageOverlay,
  Rectangle,
  Marker,
  Popup,
  Polyline,
  Tooltip,
} from "react-leaflet";
import L from "leaflet";
import api from "../api/axios";
import "leaflet/dist/leaflet.css";

import {
  imageBounds,
  facilityMapImageUrl,
  zoneBounds,
  facilityZones,
  zoneColors,
  zoneNameByCode,
  zoneCodeByName,
} from "../config/facilityMapConfig";

function PathReplay() {
  const [tagId, setTagId] = useState("");
  const [startDateTime, setStartDateTime] = useState("");
  const [endDateTime, setEndDateTime] = useState("");
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1000);

  const loadHistory = async () => {
    if (!tagId.trim()) {
      setMessage("Please enter Tag ID. Example: TAG001");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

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

      const rawEvents = Array.isArray(response.data)
        ? response.data
        : response.data?.events || [];

      const sorted = [...rawEvents].sort((a, b) => {
        const aTime = new Date(a.created_at || a.timestamp).getTime();
        const bTime = new Date(b.created_at || b.timestamp).getTime();
        return aTime - bTime;
      });

      setEvents(sorted);

      setCurrentIndex(0);
      setIsPlaying(false);

      if (sorted.length === 0) {
        setMessage("No movement history found for this Tag ID.");
      }
    } catch (error) {
      console.error("Failed to load path replay:", error);
      setEvents([]);
      setMessage("Failed to load path replay. Check Tag ID or backend route.");
    } finally {
      setLoading(false);
    }
  };

  const clearReplay = () => {
    setTagId("");
    setStartDateTime("");
    setEndDateTime("");
    setEvents([]);
    setMessage("");
    setCurrentIndex(0);
    setIsPlaying(false);
  };

  useEffect(() => {
    if (!isPlaying || events.length === 0) return;

    const intervalId = setInterval(() => {
      setCurrentIndex((prevIndex) => {
        if (prevIndex >= events.length - 1) {
          setIsPlaying(false);
          return prevIndex;
        }

        return prevIndex + 1;
      });
    }, speed);

    return () => clearInterval(intervalId);
  }, [isPlaying, events.length, speed]);

  const visibleEvents = events.slice(0, currentIndex + 1);

  const visiblePathPositions = visibleEvents
    .map((event, index) => getEventPosition(event, index))
    .filter(Boolean);

  const currentEvent = events[currentIndex] || null;
  const currentPosition = currentEvent
    ? getEventPosition(currentEvent, currentIndex)
    : null;

  const replayProgress =
    events.length > 0 ? Math.round(((currentIndex + 1) / events.length) * 100) : 0;

  const pathPositions = events
    .map((event, index) => getEventPosition(event, index))
    .filter(Boolean);

  const visitedZones = [
    ...new Set(events.map((event) => getEventZoneName(event))),
  ];

  const firstEvent = events[0];
  const lastEvent = events[events.length - 1];

  return (
    <div className="page">
      <GlobalLeafletStyles />

      <div className="page-header">
        <div>
          <h1 className="page-title">History & Path Replay</h1>
          <p className="page-subtitle">
            Replay RFID worker movement using the same facility map as live tracking.
          </p>
        </div>

        <button onClick={clearReplay} className="secondary-button">
          Clear
        </button>
      </div>

      {message && <div style={styles.messageBox}>{message}</div>}

      <section style={styles.replayStatusStrip}>
        <div>
          <h2 style={styles.replayTitle}>Replay Session</h2>
          <p style={styles.replayText}>
            {events.length > 0
             ? `Showing ${events.length} RFID reads for ${tagId || "selected tag"}`
             : "Enter a Tag ID and time range to replay historical worker movement."}
          </p>
       </div>

  <div style={styles.replayBadges}>
    <span style={styles.replayBadge}>
      Tag: <strong>{tagId || "-"}</strong>
    </span>

    <span style={styles.replayBadge}>
      Zones: <strong>{visitedZones.length}</strong>
    </span>

    <span style={styles.replayBadge}>
      Path: <strong>{pathPositions.length > 1 ? "Available" : "Waiting"}</strong>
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

          <div style={styles.buttonWrap}>
            <button onClick={loadHistory} className="primary-button">
              {loading ? "Loading..." : "Replay Path"}
            </button>
          </div>
        </div>
      </section>

      <div className="responsive-grid-4">
        <SummaryCard title="Total Events" value={events.length} />
        <SummaryCard title="Zones Visited" value={visitedZones.length} />
        <SummaryCard
          title="First Seen"
          value={
            firstEvent
              ? new Date(firstEvent.created_at || firstEvent.timestamp).toLocaleTimeString()
              : "-"
          }
        />
        <SummaryCard
          title="Last Seen"
          value={
            lastEvent
              ? new Date(lastEvent.created_at || lastEvent.timestamp).toLocaleTimeString()
              : "-"
          }
        />
      </div>

      <section className="card" style={styles.controlPanel}>
        <div>
          <h2 className="card-title">Replay Controls</h2>
          <p style={styles.panelSub}>
            Animate worker movement step-by-step across the facility map.
          </p>
        </div>

        <div style={styles.controlActions}>
          <button
            className="primary-button"
            disabled={events.length === 0}
            onClick={() => setIsPlaying(true)}
          >
            ▶ Play
          </button>

          <button
            className="secondary-button"
            disabled={events.length === 0}
            onClick={() => setIsPlaying(false)}
          >
            ⏸ Pause
          </button>

          <button
            className="secondary-button"
            disabled={events.length === 0}
            onClick={() => {
              setIsPlaying(false);
              setCurrentIndex(0);
            }}
          >
            ⏹ Reset
          </button>

          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            style={styles.speedSelect}
          >
            <option value={1500}>0.5x</option>
            <option value={1000}>1x</option>
            <option value={500}>2x</option>
            <option value={200}>5x</option>
          </select>
        </div>

        <div style={styles.progressTrack}>
          <div
            style={{
              ...styles.progressFill,
              width: `${replayProgress}%`,
            }}
          />
        </div>

        <p style={styles.progressText}>
          Step {events.length ? currentIndex + 1 : 0} of {events.length} ·{" "}
          {replayProgress}%
        </p>
      </section>

      <div style={styles.contentGrid} className="path-replay-grid">
        <section className="card" style={styles.mapCard}>
          <div style={styles.panelHeader}>
            <div>
              <h2 className="card-title">Replay Map</h2>
              <p style={styles.panelSub}>
                Historical path is displayed on the same facility map used in live tracking.
              </p>
            </div>

            <div style={styles.legend}>
              <LegendDot color="#22c55e" label="Safe" />
              <LegendDot color="#ef4444" label="Danger" />
              <LegendDot color="#f97316" label="Restricted" />
              <LegendDot color="#3b82f6" label="Muster" />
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
              <ImageOverlay url={facilityMapImageUrl} bounds={imageBounds} />

              {facilityZones.map((zone) => (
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

              {facilityZones.map((zone) => (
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

              {visiblePathPositions.length > 1 && (
                <Polyline
                  positions={visiblePathPositions}
                  pathOptions={{
                    color: "#38bdf8",
                    weight: 4,
                    opacity: 0.9,
                  }}
                />
              )}

              {currentPosition && currentEvent && (
                <Marker
                  position={currentPosition}
                  icon={createMovingWorkerIcon(currentIndex + 1)}
                >
                  <Popup>
                    <strong>Current Step {currentIndex + 1}</strong>
                    <br />
                    Tag: {currentEvent.tag_id || tagId}
                    <br />
                    Reader: {currentEvent.reader_code || currentEvent.reader_id || "-"}
                    <br />
                    Zone: {getEventZoneName(currentEvent)}
                    <br />
                    RSSI: {currentEvent.rssi ?? "-"}
                    <br />
                    Time:{" "}
                    {currentEvent.created_at || currentEvent.timestamp
                      ? new Date(
                          currentEvent.created_at || currentEvent.timestamp
                        ).toLocaleString()
                      : "-"}
                  </Popup>
                </Marker>
              )}
            </MapContainer>
          </div>
        </section>

        <section className="card" style={styles.timelineCard}>
          <div style={styles.timelineHeader}>
           <div>
            <h2 className="card-title">Movement Timeline</h2>
            <p style={styles.panelSub}>
             Step-by-step RFID reads ordered by event time.
            </p>
           </div>

           <span style={styles.timelineCount}>{events.length} steps</span>
           </div>

          {loading ? (
            <p style={styles.text}>Loading movement timeline...</p>
          ) : events.length === 0 ? (
            <p style={styles.text}>No events loaded.</p>
          ) : (
            <div style={styles.timeline}>
              {events.map((event, index) => (
                <div key={event.id || index} style={styles.timelineItem}>
                  <div style={styles.stepCircle}>{index + 1}</div>

                  <div style={{ flex: 1 }}>
                   <div style={styles.timelineTop}>
                   <h3 style={styles.timelineTitle}>{getEventZoneName(event)}</h3>
                   <span style={styles.readerBadge}>
                     {event.reader_code || event.reader_id || "-"}
                   </span>
                  </div>

            <div style={styles.timelineMetaGrid}>
              <span>RSSI: {event.rssi ?? "-"}</span>
              <span>Tag: {event.tag_id || tagId || "-"}</span>
            </div>

            <p style={styles.timelineTime}>
                {event.created_at || event.timestamp
                  ? new Date(event.created_at || event.timestamp).toLocaleString()
                  : "-"}
            </p>
            </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="card">
        <h2 className="card-title">Zone Movement Summary</h2>

        {visitedZones.length === 0 ? (
          <p style={styles.text}>No movement summary available.</p>
        ) : (
          <div style={styles.zoneSummaryGrid}>
            {visitedZones.map((zoneName) => {
              const count = events.filter(
                (event) => getEventZoneName(event) === zoneName
              ).length;

              return (
                <div key={zoneName} style={styles.zoneSummaryCard}>
                  <span style={styles.zoneSummaryName}>{zoneName}</span>
                  <strong style={styles.zoneSummaryValue}>{count}</strong>
                  <span style={styles.zoneSummaryHint}>RFID reads</span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function SummaryCard({ title, value }) {
  return (
    <div className="card">
      <p style={styles.summaryTitle}>{title}</p>
      <h2 style={styles.summaryValue}>{value}</h2>
    </div>
  );
}

function LegendDot({ color, label }) {
  return (
    <span style={styles.legendItem}>
      <span
        style={{
          ...styles.legendDot,
          background: color,
          boxShadow: `0 0 10px ${color}`,
        }}
      />
      {label}
    </span>
  );
}

function getEventZoneName(event) {
  return (
    zoneNameByCode[event.zone_code] ||
    zoneNameByCode[event.current_zone] ||
    event.zone_name ||
    event.zone_code ||
    event.current_zone ||
    event.last_seen_location ||
    "CONTROL ROOM"
  );
}

function getEventPosition(event, index) {
  const zoneCode =
    event.zone_code ||
    zoneCodeByName[event.zone_name] ||
    zoneCodeByName[event.current_zone] ||
    zoneCodeByName[event.last_seen_location];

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

function createStepIcon(index) {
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
        <div style="
          width:28px;
          height:28px;
          border-radius:50%;
          background:#38bdf8;
          border:2px solid rgba(255,255,255,0.95);
          display:flex;
          align-items:center;
          justify-content:center;
          color:#020617;
          font-size:11px;
          font-weight:900;
          box-shadow:0 0 14px #38bdf8;
        ">
          ${index + 1}
        </div>
      </div>
    `,
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

function createMovingWorkerIcon(stepNumber) {
  return L.divIcon({
    html: `
      <div style="
        position:relative;
        width:42px;
        height:42px;
        display:flex;
        align-items:center;
        justify-content:center;
      ">
        <div style="
          position:absolute;
          width:42px;
          height:42px;
          border-radius:50%;
          background:#22c55e;
          opacity:0.35;
          animation:replayPulse 1.4s infinite;
        "></div>

        <div style="
          width:30px;
          height:30px;
          border-radius:50%;
          background:#22c55e;
          border:2px solid white;
          display:flex;
          align-items:center;
          justify-content:center;
          color:white;
          font-size:11px;
          font-weight:900;
          box-shadow:0 0 18px #22c55e;
        ">
          ${stepNumber}
        </div>
      </div>
    `,
    className: "",
    iconSize: [42, 42],
    iconAnchor: [21, 21],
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

        @media (max-width: 1200px) {
          .path-replay-grid {
            grid-template-columns: 1fr !important;
          }
        }

        @media (max-width: 768px) {
          .leaflet-container {
            font-size: 12px;
          }

          .leaflet-popup-content {
            margin: 10px;
          }
        }

        @keyframes replayPulse {
          0% {
            transform: scale(0.8);
            opacity: 0.45;
          }

          70% {
            transform: scale(1.45);
            opacity: 0;
          }

          100% {
            transform: scale(0.8);
            opacity: 0;
          }
        }
      `}
    </style>
  );
}

const styles = {
  replayStatusStrip: {
    background:
      "linear-gradient(90deg, rgba(56,189,248,0.12), rgba(15,23,42,0.95))",
    border: "1px solid rgba(56,189,248,0.35)",
    borderRadius: "16px",
    padding: "14px 16px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    flexWrap: "wrap",
  },

  replayTitle: {
    color: "var(--text-main)",
    margin: 0,
    fontSize: "16px",
  },

  replayText: {
    color: "var(--text-muted)",
    margin: "4px 0 0",
    fontSize: "13px",
  },

  replayBadges: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },

  replayBadge: {
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
    color: "var(--text-secondary)",
    borderRadius: "999px",
    padding: "7px 11px",
    fontSize: "12px",
  },

  timelineHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    marginBottom: "14px",
  },

  timelineCount: {
    background: "rgba(56,189,248,0.12)",
    border: "1px solid rgba(56,189,248,0.35)",
    color: "#38bdf8",
    borderRadius: "999px",
    padding: "5px 10px",
    fontSize: "12px",
    fontWeight: "800",
  },

  timelineTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: "10px",
    alignItems: "center",
  },

  readerBadge: {
    background: "rgba(56,189,248,0.12)",
    border: "1px solid rgba(56,189,248,0.35)",
    color: "#38bdf8",
    borderRadius: "999px",
    padding: "4px 8px",
    fontSize: "11px",
    fontWeight: "700",
  },

  timelineMetaGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "8px",
    color: "var(--text-secondary)",
    fontSize: "12px",
    marginTop: "8px",
  },

  messageBox: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    color: "var(--text-secondary)",
    padding: "12px",
    borderRadius: "10px",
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
    color: "var(--text-secondary)",
    fontWeight: "700",
  },

  buttonWrap: {
    display: "flex",
    alignItems: "end",
  },

  contentGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.5fr) minmax(340px, 1fr)",
    gap: "20px",
  },

  mapCard: {
    minHeight: "650px",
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
    color: "var(--text-muted)",
    fontSize: "13px",
    marginTop: "4px",
  },

  legend: {
    display: "flex",
    gap: "8px",
    color: "var(--text-secondary)",
    fontSize: "12px",
    flexWrap: "wrap",
  },

  legendItem: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "999px",
    padding: "6px 10px",
    color: "var(--text-secondary)",
    fontSize: "12px",
    fontWeight: "600",
  },

  legendDot: {
    width: "9px",
    height: "9px",
    borderRadius: "50%",
    border: "1px solid rgba(255,255,255,0.4)",
  },

  mapContainer: {
    height: "clamp(360px, 70vh, 570px)",
    borderRadius: "18px",
    overflow: "hidden",
    border: "1px solid var(--border-color)",
    background:
      "radial-gradient(circle at top, rgba(37,99,235,0.12), transparent 40%), var(--bg-main)",
    boxShadow:
      "0 0 0 1px rgba(255,255,255,0.03), 0 0 30px rgba(37,99,235,0.18), 0 18px 45px rgba(0,0,0,0.45)",
  },

  map: {
    height: "100%",
    width: "100%",
    background: "var(--bg-main)",
  },

  zonePlainLabel: {
    background: "transparent",
    color: "var(--text-main)",
    fontSize: "10px",
    fontWeight: "800",
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    textAlign: "center",
    textShadow: "0 0 6px rgba(0,0,0,0.9)",
    whiteSpace: "nowrap",
  },

  timelineCard: {
    maxHeight: "650px",
    minHeight: "300px",
    overflowY: "auto",
    scrollbarWidth: "none",
    position: "sticky",
    top: "18px",
  },

  timeline: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },

  timelineItem: {
    display: "flex",
    gap: "12px",
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "12px",
    padding: "12px",
  },

  stepCircle: {
    width: "28px",
    height: "28px",
    borderRadius: "999px",
    background: "#38bdf8",
    color: "#020617",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "800",
    flexShrink: 0,
  },

  timelineTitle: {
    color: "var(--text-main)",
    margin: 0,
    marginBottom: "6px",
  },

  timelineText: {
    color: "var(--text-secondary)",
    margin: "3px 0",
  },

  timelineTime: {
    color: "var(--text-muted)",
    margin: "6px 0 0",
    fontSize: "13px",
  },

  text: {
    color: "var(--text-muted)",
  },

  summaryTitle: {
    color: "var(--text-muted)",
    margin: 0,
    fontSize: "13px",
  },

  summaryValue: {
    color: "var(--text-main)",
    marginTop: "10px",
    marginBottom: 0,
    fontSize: "28px",
  },

  zoneSummaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "14px",
  },

  zoneSummaryCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "14px",
    padding: "14px",
    display: "grid",
    gap: "6px",
  },

  zoneSummaryName: {
    color: "var(--text-secondary)",
    fontSize: "14px",
    fontWeight: "700",
  },

  zoneSummaryValue: {
    color: "#38bdf8",
    fontSize: "26px",
  },

  zoneSummaryHint: {
    color: "var(--text-muted)",
    fontSize: "12px",
  },

  controlPanel: {
    display: "grid",
    gap: "14px",
  },

  controlActions: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    alignItems: "center",
  },

  speedSelect: {
    maxWidth: "140px",
  },

  progressTrack: {
    height: "10px",
    background: "rgba(148,163,184,0.22)",
    borderRadius: "999px",
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    background: "#22c55e",
    borderRadius: "999px",
    transition: "width 0.3s ease",
  },

  progressText: {
    color: "var(--text-muted)",
    margin: 0,
    fontSize: "12px",
  },
};

export default PathReplay;