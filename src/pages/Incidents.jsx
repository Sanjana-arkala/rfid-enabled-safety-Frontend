import { useEffect, useState } from "react";

import {
  getIncidentLogs,
  retryIncidentWebhook,
} from "../services/incidentService";

function Incidents() {
  const [logs, setLogs] = useState([]);
  const [selectedPayload, setSelectedPayload] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadLogs = async () => {
    try {
      setLoading(true);

      const data = await getIncidentLogs();
      setLogs(Array.isArray(data) ? data : data.logs || []);
    } catch (error) {
      console.error("Failed to load incident logs:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = async (logId) => {
    try {
      await retryIncidentWebhook(logId);
      loadLogs();
    } catch (error) {
      console.error("Retry failed:", error);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const totalLogs = logs.length;

  const sentLogs = logs.filter(
    (log) => log.delivery_status === "sent"
  ).length;

  const resentLogs = logs.filter(
    (log) => log.delivery_status === "resent"
  ).length;

  const failedLogs = logs.filter(
    (log) => log.delivery_status === "failed"
  ).length;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Incident Management</h1>

          <p className="page-subtitle">
            Webhook integration simulation for pushing safety alerts to an
            external incident management system.
          </p>
        </div>

        <button className="secondary-button" onClick={loadLogs}>
          Refresh
        </button>
      </div>

      <div className="responsive-grid-4">
        <SummaryCard label="Total Webhooks" value={totalLogs} />
        <SummaryCard label="Sent" value={sentLogs} type="success" />
        <SummaryCard label="Resent" value={resentLogs} />
        <SummaryCard label="Failed" value={failedLogs} type="danger" />
      </div>

      <section className="card">
        <h2 className="card-title">Webhook Delivery Logs</h2>

        {loading ? (
          <p style={styles.emptyText}>Loading incident logs...</p>
        ) : logs.length === 0 ? (
          <p style={styles.emptyText}>No incident webhook logs found.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Alert ID</th>
                  <th>External System</th>
                  <th>Summary</th>
                  <th>Status</th>
                  <th>Retry Count</th>
                  <th>Sent At</th>
                  <th>Payload</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>{log.id}</td>
                    <td>{log.alert_id || "-"}</td>
                    <td>{log.external_system || "-"}</td>
                    <td>{log.payload_summary || "-"}</td>
                    <td>
                      <StatusBadge value={log.delivery_status} />
                    </td>
                    <td>{log.retry_count ?? 0}</td>
                    <td>
                      {log.sent_at
                        ? new Date(log.sent_at).toLocaleString()
                        : "-"}
                    </td>
                    <td>
                      <button
                        className="secondary-button"
                        onClick={() => setSelectedPayload(log)}
                      >
                        View
                      </button>
                    </td>
                    <td>
                      <button
                        className="primary-button"
                        onClick={() => handleRetry(log.id)}
                      >
                        Resend
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedPayload && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>Webhook Log Details</h2>

              <button
                className="secondary-button"
                onClick={() => setSelectedPayload(null)}
              >
                Close
              </button>
            </div>

            <pre style={styles.payloadBox}>
              {JSON.stringify(selectedPayload, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, type }) {
  const color =
    type === "success"
      ? "#22c55e"
      : type === "danger"
      ? "#ef4444"
      : type === "warning"
      ? "#facc15"
      : "#3b82f6";

  return (
    <div style={{ ...styles.summaryCard, borderColor: `${color}55` }}>
      <span style={styles.summaryLabel}>{label}</span>
      <strong style={{ ...styles.summaryValue, color }}>{value}</strong>
    </div>
  );
}

function StatusBadge({ value }) {
  const status = String(value || "unknown").toLowerCase();

  let className = "badge badge-info";

  if (status === "sent" || status === "resent" || status === "success") {
    className = "badge badge-safe";
  }

  if (status === "failed" || status === "error") {
    className = "badge badge-alert";
  }

  if (status === "pending") {
    className = "badge badge-warning";
  }

  return <span className={className}>{formatText(status)}</span>;
}

function formatText(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const styles = {
  summaryCard: {
    background: "linear-gradient(180deg, #0f172a, #020617)",
    border: "1px solid #1e293b",
    borderRadius: "16px",
    padding: "16px",
    display: "grid",
    gap: "8px",
  },

  summaryLabel: {
    color: "#94a3b8",
    fontSize: "13px",
  },

  summaryValue: {
    fontSize: "28px",
  },

  emptyText: {
    color: "#94a3b8",
  },

  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(2, 6, 23, 0.78)",
    zIndex: 100,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
  },

  modal: {
    width: "min(900px, 96vw)",
    maxHeight: "86vh",
    overflow: "hidden",
    background: "#020617",
    border: "1px solid #334155",
    borderRadius: "16px",
    padding: "16px",
  },

  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    marginBottom: "12px",
  },

  modalTitle: {
    color: "white",
    margin: 0,
    fontSize: "20px",
  },

  payloadBox: {
    background: "#0f172a",
    border: "1px solid #1e293b",
    borderRadius: "12px",
    color: "#e5e7eb",
    padding: "14px",
    overflow: "auto",
    maxHeight: "68vh",
    fontSize: "13px",
  },
};

export default Incidents;