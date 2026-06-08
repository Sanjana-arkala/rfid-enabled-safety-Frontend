import { useEffect, useState } from "react";

import api from "../api/axios";
import FacilityMap from "../components/FacilityMap";
import TrackingHistory from "./TrackingHistory";
import PathReplay from "./PathReplay";
import { createDashboardWebSocket } from "../services/websocketService";

function Tracking() {
  const [activeTab, setActiveTab] = useState("map");
  const [workers, setWorkers] = useState([]);

  const loadWorkers = async () => {
    try {
      const response = await api.get("/workers/");
      setWorkers(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Failed to load workers:", error);
    }
  };

  useEffect(() => {
    loadWorkers();
  }, []);

  useEffect(() => {
    const disconnect = createDashboardWebSocket({
      onMessage: (data) => {
        const refreshEvents = [
          "tracking_update",
          "alert_created",
          "alert_auto_resolved",
          "alert_auto_closed",
          "reader_status_changed",
          "fire_alarm_triggered",
          "fire_alarm_cleared",
        ];

        if (refreshEvents.includes(data.type)) {
          loadWorkers();
        }
      },
    });

    return () => {
      disconnect();
    };
  }, []);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Live Tracking</h1>

          <p className="page-subtitle">
            Monitor facility movement, view tracking history, and replay worker paths.
          </p>
        </div>

        {activeTab === "map" && (
          <button className="primary-button" onClick={loadWorkers}>
            Refresh Workers
          </button>
        )}
      </div>

      <div style={styles.tabs}>
        <button
          style={{
            ...styles.tabButton,
            ...(activeTab === "map" ? styles.activeTab : {}),
          }}
          onClick={() => setActiveTab("map")}
        >
          Facility Map
        </button>

        <button
          style={{
            ...styles.tabButton,
            ...(activeTab === "history" ? styles.activeTab : {}),
          }}
          onClick={() => setActiveTab("history")}
        >
          Tracking History
        </button>

        <button
          style={{
            ...styles.tabButton,
            ...(activeTab === "replay" ? styles.activeTab : {}),
          }}
          onClick={() => setActiveTab("replay")}
        >
          Path Replay
        </button>
      </div>

      <section className="card" style={styles.contentCard}>
        {activeTab === "map" && <FacilityMap workers={workers} />}

        {activeTab === "history" && <TrackingHistory />}

        {activeTab === "replay" && <PathReplay />}
      </section>
    </div>
  );
}

const styles = {
  tabs: {
    display: "flex",
    gap: "10px",
    borderBottom: "1px solid var(--border-color)",
    marginBottom: "16px",
    flexWrap: "wrap",
  },

  tabButton: {
    background: "transparent",
    border: "none",
    color: "var(--text-secondary)",
    padding: "12px 14px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "14px",
    borderBottom: "3px solid transparent",
  },

  activeTab: {
    color: "var(--primary-color)",
    borderBottom: "3px solid var(--primary-color)",
  },

  contentCard: {
    minHeight: "600px",
  },
};

export default Tracking;