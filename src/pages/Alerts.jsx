import { useEffect, useState } from "react";
import api from "../api/axios";
import {
  getIncidentLogs,
  retryIncidentWebhook,
  sendIncidentWebhookForAlert,
} from "../services/incidentService";

import AlertToast from "../components/AlertToast";

import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  MessageSquare,
  Search,
  ShieldAlert,
  Send,
  RefreshCw,
} from "lucide-react";

function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [incidentLogs, setIncidentLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [liveAlert, setLiveAlert] = useState(null);

  const [selectedAlert, setSelectedAlert] = useState(null);
  const [selectedPayload, setSelectedPayload] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      setMessage("");

      const [alertsResponse, incidentResponse] = await Promise.all([
        api.get("/alerts/"),
        getIncidentLogs(),
      ]);

      const alertList = Array.isArray(alertsResponse.data)
        ? alertsResponse.data
        : [];

      const logsList = Array.isArray(incidentResponse)
        ? incidentResponse
        : incidentResponse.logs || [];

      setAlerts(alertList);
      setIncidentLogs(logsList);

      if (!selectedAlert && alertList.length > 0) {
        setSelectedAlert(alertList[0]);
        loadComments(alertList[0].id);
      }
    } catch (error) {
      console.error("Failed to load alerts:", error);
      setMessage("Failed to load alerts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();

    const intervalId = setInterval(() => {
      loadAlerts();
    }, 5000);

    const ws = new WebSocket("ws://127.0.0.1:8000/ws");

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (
          [
            "alert_created",
            "alert_status_updated",
            "alert_auto_closed",
            "alert_auto_resolved",
            "alerts_escalated",
          ].includes(data.type)
        ) {
          loadAlerts();
        }

        if (data.type === "alert_created" && data.alert) {
          setLiveAlert(data.alert);

          setTimeout(() => {
            setLiveAlert(null);
          }, 7000);
        }

        if (data.type === "alerts_escalated") {
          setLiveAlert({
            alert_type: "alerts_escalated",
            severity: "critical",
            message: data.message,
            worker_name: "Multiple workers",
            zone_code: "-",
          });

          setTimeout(() => {
            setLiveAlert(null);
          }, 7000);
        }
      } catch (err) {
        console.error(err);
      }
    };

    return () => {
      clearInterval(intervalId);
      ws.close();
    };
  }, []);

  const updateAlertStatus = async (alertId, status) => {
    try {
      setMessage("");
      await api.put(`/alerts/${alertId}/status`, { status });

      setMessage(`Alert marked as ${formatText(status)}.`);
      await loadAlerts();

      if (selectedAlert?.id === alertId) {
        setSelectedAlert({ ...selectedAlert, status });
      }
    } catch (error) {
      console.error("Failed to update alert status:", error);
      setMessage("Failed to update alert status.");
    }
  };

  const sendToIncident = async (alertId) => {
    try {
      setMessage("");
      await sendIncidentWebhookForAlert(alertId);
      setMessage("Incident webhook sent successfully.");
      await loadAlerts();
    } catch (error) {
      console.error("Failed to send incident webhook:", error);
      setMessage("Failed to send incident webhook.");
    }
  };

  const resendIncident = async (logId) => {
    try {
      setMessage("");
      await retryIncidentWebhook(logId);
      setMessage("Incident webhook resent successfully.");
      await loadAlerts();
    } catch (error) {
      console.error("Failed to resend incident webhook:", error);
      setMessage("Failed to resend incident webhook.");
    }
  };

  const loadComments = async (alertId) => {
    try {
      setCommentsLoading(true);
      const response = await api.get(`/alert-comments/alert/${alertId}`);
      setComments(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Failed to load comments:", error);
      setComments([]);
    } finally {
      setCommentsLoading(false);
    }
  };

  const openAlertDetails = async (alert) => {
    setSelectedAlert(alert);
    setCommentText("");
    await loadComments(alert.id);
  };

  const addComment = async () => {
    if (!selectedAlert) {
      setMessage("Please select an alert first.");
      return;
    }

    if (!commentText.trim()) {
      setMessage("Please enter a comment.");
      return;
    }

    try {
      setMessage("");

      await api.post("/alert-comments/", {
        alert_id: selectedAlert.id,
        comment: commentText.trim(),
      });

      setCommentText("");
      setMessage("Comment added successfully.");
      await loadComments(selectedAlert.id);
    } catch (error) {
      console.error("Failed to add comment:", error);
      setMessage("Failed to add comment.");
    }
  };

  const deleteComment = async (commentId) => {
    try {
      setMessage("");
      await api.delete(`/alert-comments/${commentId}`);
      setMessage("Comment deleted successfully.");

      if (selectedAlert?.id) {
        await loadComments(selectedAlert.id);
      }
    } catch (error) {
      console.error("Failed to delete comment:", error);
      setMessage("Failed to delete comment.");
    }
  };

  const getIncidentLogForAlert = (alertId) => {
    return incidentLogs.find((log) => Number(log.alert_id) === Number(alertId));
  };

  const filteredAlerts = alerts.filter((alert) => {
    const keyword = search.toLowerCase();

    const matchesSearch =
      String(alert.alert_type || alert.type || "").toLowerCase().includes(keyword) ||
      String(alert.severity || "").toLowerCase().includes(keyword) ||
      String(alert.status || "").toLowerCase().includes(keyword) ||
      String(alert.worker_name || alert.full_name || "").toLowerCase().includes(keyword) ||
      String(alert.tag_id || "").toLowerCase().includes(keyword);

    if (!matchesSearch) {
      return false;
    }

    const matchesStatus =
      statusFilter === "all"
        ? true
        : String(alert.status || "").toLowerCase() === statusFilter;

    if (!matchesStatus) {
      return false;
    }

    return true;
  });

  const openAlerts = alerts.filter((alert) => alert.status === "open").length;
  const escalatedAlerts = alerts.filter((alert) => alert.status === "escalated").length;
  const criticalAlerts = alerts.filter((alert) => alert.severity === "critical").length;
  const incidentSent = incidentLogs.filter(
    (log) => log.delivery_status === "sent" || log.delivery_status === "resent"
  ).length;

  const selectedIncidentLog = selectedAlert
    ? getIncidentLogForAlert(selectedAlert.id)
    : null;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Alert Command Center</h1>
          <p className="page-subtitle">
            Monitor, acknowledge, resolve, escalate, document alerts, and push safety
            incidents to external systems.
          </p>
        </div>

        <button onClick={loadAlerts} className="primary-button">
          Refresh
        </button>
      </div>

      {message && <div style={styles.messageBox}>{message}</div>}

      <div className="responsive-grid-4">
        <AlertKpi title="Total Alerts" value={alerts.length} color="var(--primary-color)" />
        <AlertKpi title="Open Alerts" value={openAlerts} color="var(--danger-color)" />
        <AlertKpi title="Escalated Alerts" value={escalatedAlerts} color="var(--danger-color)" />
        <AlertKpi title="Incidents Sent" value={incidentSent} color="var(--success-color)" />
      </div>

      <div style={styles.searchCard}>
        <Search size={18} color="var(--text-muted)" />
        <input
          type="text"
          placeholder="Search by type, severity, status, worker, or tag..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={styles.searchInput}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            background: "var(--input-bg)",
            color: "var(--text-main)",
            border: "1px solid var(--border-color)",
            borderRadius: "10px",
            padding: "10px",
            marginLeft: "12px",
          }}
        >
          <option value="all">All Alerts</option>
          <option value="open">Open</option>
          <option value="acknowledged">Acknowledged</option>
          <option value="under_review">Under Review</option>
          <option value="escalated">Escalated</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      <div style={styles.layoutGrid} className="alert-command-layout">
        <section style={styles.alertListPanel}>
          <div style={styles.panelHeader}>
            <h2 style={styles.panelTitle}>Priority Alerts</h2>
            <span style={styles.panelCount}>{filteredAlerts.length} alerts</span>
          </div>

          {loading ? (
            <p style={styles.emptyText}>Loading alerts...</p>
          ) : filteredAlerts.length === 0 ? (
            <p style={styles.emptyText}>No alerts found.</p>
          ) : (
            <div style={styles.alertList} className="alert-queue-scroll">
              {filteredAlerts.map((alert) => {
                const color = getSeverityColor(alert.severity, alert.status);
                const incidentLog = getIncidentLogForAlert(alert.id);
                const isEscalated = alert.status === "escalated";
                const isResolved = alert.status === "resolved";

                return (
                  <div
                    key={alert.id}
                    style={{
                      ...styles.alertCard,
                      background: isResolved
                        ? "rgba(34, 197, 94, 0.08)"
                        : isEscalated
                        ? "linear-gradient(90deg, rgba(239, 68, 68, 0.12), var(--bg-secondary))"
                        : "var(--bg-secondary)",
                      borderColor:
                        selectedAlert?.id === alert.id
                          ? color
                          : isEscalated
                          ? "var(--danger-color)"
                          : "var(--border-color)",
                      boxShadow:
                        selectedAlert?.id === alert.id
                          ? `0 0 18px ${color}33`
                          : isEscalated
                          ? "0 0 16px rgba(239, 68, 68, 0.20)"
                          : "none",
                    }}
                    onClick={() => openAlertDetails(alert)}
                  >
                    <div
                      style={{
                        ...styles.alertIcon,
                        background: `${color}22`,
                        color,
                      }}
                    >
                      <AlertTriangle size={22} />
                    </div>

                    <div style={styles.alertBody}>
                      <div style={styles.alertTop}>
                        <h3 style={{ ...styles.alertType, color }}>
                          {formatText(alert.alert_type || alert.type || "-")}
                        </h3>

                        <span style={styles.alertTime}>
                          {alert.created_at
                            ? new Date(alert.created_at).toLocaleTimeString()
                            : "-"}
                        </span>
                      </div>

                      <p style={styles.alertMeta}>
                        {alert.worker_name ||
                          alert.full_name ||
                          alert.worker?.full_name ||
                          "-"}{" "}
                        · Tag {alert.tag_id || alert.worker?.tag_id || "-"}
                      </p>

                      <p style={styles.alertZone}>
                        Zone:{" "}
                        {alert.zone_name ||
                          alert.zone_code ||
                          alert.current_zone ||
                          alert.zone?.zone_name ||
                          "-"}
                      </p>

                      {isEscalated && (
                        <p style={styles.escalationText}>
                          Escalated: {alert.escalation_reason || "SLA breached"}
                        </p>
                      )}

                      <div style={styles.badgeRow}>
                        <Badge value={alert.severity} />
                        <Badge value={alert.status} />
                        <Badge value={incidentLog ? incidentLog.delivery_status : "not_sent"} />
                      </div>
                    </div>

                    <Eye size={18} color="var(--text-muted)" />
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section style={styles.detailPanel} className="alert-detail-sticky">
          <div style={styles.panelHeader}>
            <h2 style={styles.panelTitle}>Alert Investigation</h2>
            <ShieldAlert size={20} color="var(--primary-color)" />
          </div>

          {!selectedAlert ? (
            <p style={styles.emptyText}>Select an alert to view details.</p>
          ) : (
            <>
              <div
                style={{
                  ...styles.detailCard,
                  ...(selectedAlert.status === "escalated"
                    ? styles.escalatedDetailCard
                    : {}),
                }}
              >
                <div style={styles.detailHeader}>
                  <div>
                    <p style={styles.detailLabel}>Selected Alert</p>
                    <h3 style={styles.detailTitle}>
                      {formatText(selectedAlert.alert_type || selectedAlert.type || "-")}
                    </h3>
                  </div>

                  <Badge value={selectedAlert.status} />
                </div>

                <InfoRow label="Alert ID" value={selectedAlert.id} />
                <InfoRow label="Severity" value={<Badge value={selectedAlert.severity} />} />
                <InfoRow
                  label="Worker"
                  value={
                    selectedAlert.worker_name ||
                    selectedAlert.full_name ||
                    selectedAlert.worker?.full_name ||
                    "-"
                  }
                />
                <InfoRow label="Tag ID" value={selectedAlert.tag_id || "-"} />
                <InfoRow
                  label="Zone"
                  value={
                    selectedAlert.zone_name ||
                    selectedAlert.zone_code ||
                    selectedAlert.current_zone ||
                    "-"
                  }
                />
                <InfoRow
                  label="Created At"
                  value={
                    selectedAlert.created_at
                      ? new Date(selectedAlert.created_at).toLocaleString()
                      : "-"
                  }
                />
                <InfoRow
                  label="Escalated At"
                  value={
                    selectedAlert.escalated_at
                      ? new Date(selectedAlert.escalated_at).toLocaleString()
                      : "-"
                  }
                />
                <InfoRow
                  label="Escalation Reason"
                  value={selectedAlert.escalation_reason || "-"}
                />
                <InfoRow
                  label="Resolved At"
                  value={
                    selectedAlert.resolved_at
                      ? new Date(selectedAlert.resolved_at).toLocaleString()
                      : "-"
                  }
                />
                <InfoRow
                  label="Resolution Type"
                  value={
                    selectedAlert.resolution_type ? (
                      <Badge value={selectedAlert.resolution_type} />
                    ) : (
                      "-"
                    )
                  }
                />
                <InfoRow
                  label="Resolution Note"
                  value={selectedAlert.resolution_note || "-"}
                />

                <div style={styles.messagePanel}>
                  {selectedAlert.message ||
                    selectedAlert.description ||
                    "No message available."}
                </div>
              </div>

              <div style={styles.actionPanel}>
                <button
                  style={styles.blueButton}
                  onClick={() => updateAlertStatus(selectedAlert.id, "acknowledged")}
                >
                  Ack
                </button>

                <button
                  style={styles.blueButton}
                  onClick={() => updateAlertStatus(selectedAlert.id, "under_review")}
                >
                  Review
                </button>

                <button
                  style={styles.redButton}
                  onClick={() => updateAlertStatus(selectedAlert.id, "escalated")}
                >
                  Escalate
                </button>

                <button
                  style={styles.greenButton}
                  onClick={() => updateAlertStatus(selectedAlert.id, "resolved")}
                >
                  Resolve
                </button>
              </div>

              <div style={styles.incidentPanel}>
                <h3 style={styles.sectionTitle}>
                  <Send size={18} />
                  Incident Management
                </h3>

                <div style={styles.incidentStatusBox}>
                  <span style={styles.incidentLabel}>Webhook Status</span>
                  <Badge
                    value={
                      selectedIncidentLog
                        ? selectedIncidentLog.delivery_status
                        : "not_sent"
                    }
                  />
                </div>

                {selectedIncidentLog && (
                  <>
                    <InfoRow
                      label="External System"
                      value={selectedIncidentLog.external_system || "-"}
                    />
                    <InfoRow
                      label="Retry Count"
                      value={selectedIncidentLog.retry_count ?? 0}
                    />
                    <InfoRow
                      label="Sent At"
                      value={
                        selectedIncidentLog.sent_at
                          ? new Date(selectedIncidentLog.sent_at).toLocaleString()
                          : "-"
                      }
                    />
                  </>
                )}

                <div style={styles.incidentActions}>
                  <button
                    style={styles.greenButton}
                    onClick={() => sendToIncident(selectedAlert.id)}
                  >
                    Send to Incident
                  </button>

                  {selectedIncidentLog && (
                    <>
                      <button
                        style={styles.blueButton}
                        onClick={() => resendIncident(selectedIncidentLog.id)}
                      >
                        <RefreshCw size={14} />
                        Resend
                      </button>

                      <button
                        style={styles.darkButton}
                        onClick={() => setSelectedPayload(selectedIncidentLog)}
                      >
                        View Log
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div style={styles.commentPanel}>
                <h3 style={styles.sectionTitle}>
                  <MessageSquare size={18} />
                  Investigation Comments
                </h3>

                <textarea
                  placeholder="Enter investigation note or action comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  style={styles.textarea}
                />

                <button onClick={addComment} style={styles.commentButton}>
                  Add Comment
                </button>

                <div style={styles.commentsList}>
                  {commentsLoading ? (
                    <p style={styles.emptyText}>Loading comments...</p>
                  ) : comments.length === 0 ? (
                    <p style={styles.emptyText}>No comments yet.</p>
                  ) : (
                    comments.map((comment) => (
                      <div key={comment.id} style={styles.commentItem}>
                        <p style={styles.commentText}>
                          {comment.comment || comment.text || comment.message}
                        </p>

                        <p style={styles.commentMeta}>
                          {comment.user_name ? `${comment.user_name} · ` : ""}
                          {comment.user_role
                            ? `${formatText(comment.user_role)} · `
                            : ""}
                          {comment.created_at
                            ? new Date(comment.created_at).toLocaleString()
                            : ""}
                        </p>

                        {localStorage.getItem("role") === "safety_director" && (
                          <button
                            onClick={() => deleteComment(comment.id)}
                            style={styles.deleteButton}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      <AlertToast
        alert={liveAlert}
        onClose={() => setLiveAlert(null)}
      />

      {selectedPayload && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>Incident Webhook Log</h2>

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

function AlertKpi({ title, value, color }) {
  return (
    <div style={{ ...styles.kpiCard, borderColor: color }}>
      <div style={{ ...styles.kpiIcon, color, background: `${color}22` }}>
        <CheckCircle2 size={24} />
      </div>

      <div>
        <p style={styles.kpiTitle}>{title}</p>
        <h2 style={styles.kpiValue}>{value}</h2>
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={styles.infoRow}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Badge({ value }) {
  const color = getBadgeColor(value);

  return (
    <span
      style={{
        ...styles.badge,
        background: `${color}22`,
        color,
        borderColor: `${color}55`,
      }}
    >
      {formatText(value || "unknown")}
    </span>
  );
}

function formatText(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getSeverityColor(severity, status) {
  if (String(status || "").toLowerCase() === "escalated") {
    return "var(--danger-color)";
  }

  const normalized = String(severity || "").toLowerCase();

  if (normalized === "critical" || normalized === "high") {
    return "var(--danger-color)";
  }

  if (normalized === "medium") {
    return "var(--warning-color)";
  }

  if (normalized === "low") {
    return "var(--success-color)";
  }

  return "var(--text-soft)";
}

function getBadgeColor(value) {
  const normalized = String(value || "unknown").toLowerCase();

  if (
    ["low", "resolved", "closed", "safe", "sent", "resent", "success"].includes(
      normalized
    )
  ) {
    return "var(--success-color)";
  }

  if (
    ["medium", "warning", "acknowledged", "under_review", "not_sent"].includes(
      normalized
    )
  ) {
    return "var(--warning-color)";
  }

  if (
    [
      "high",
      "critical",
      "open",
      "escalated",
      "alert",
      "failed",
      "error",
    ].includes(normalized)
  ) {
    return "var(--danger-color)";
  }

  return "var(--text-soft)";
}

const styles = {
  messageBox: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    color: "var(--text-main)",
    padding: "12px",
    borderRadius: "12px",
  },

  searchCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "16px",
    padding: "12px 14px",
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },

  searchInput: {
    flex: 1,
    background: "transparent",
    border: "none",
    color: "var(--text-main)",
    outline: "none",
    fontSize: "14px",
  },

  layoutGrid: {
    display: "grid",
    gap: "16px",
    alignItems: "start",
  },

  alertListPanel: panelStyle(),
  detailPanel: panelStyle(),

  panelHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "14px",
  },

  panelTitle: {
    color: "var(--text-main)",
    margin: 0,
    fontSize: "17px",
  },

  panelCount: {
    color: "var(--primary-color)",
    fontSize: "12px",
  },

  alertList: {
    display: "grid",
    gap: "12px",
  },

  alertCard: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "14px",
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "14px",
    cursor: "pointer",
  },

  escalatedCard: {
    background:
      "linear-gradient(90deg, rgba(239, 68, 68, 0.12), var(--bg-secondary))",
  },

  escalatedDetailCard: {
    borderColor: "var(--danger-color)",
    boxShadow: "0 0 18px rgba(239, 68, 68, 0.16)",
  },

  escalationText: {
    marginTop: "6px",
    marginBottom: 0,
    color: "var(--danger-color)",
    fontSize: "12px",
    fontWeight: "700",
  },

  alertIcon: {
    width: "46px",
    height: "46px",
    borderRadius: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  alertBody: {
    flex: 1,
  },

  alertTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
  },

  alertType: {
    margin: 0,
    fontSize: "14px",
  },

  alertTime: {
    color: "var(--text-muted)",
    fontSize: "11px",
  },

  alertMeta: {
    color: "var(--text-secondary)",
    fontSize: "12px",
    marginTop: "4px",
  },

  alertZone: {
    color: "var(--text-muted)",
    fontSize: "12px",
    marginTop: "3px",
  },

  badgeRow: {
    display: "flex",
    gap: "8px",
    marginTop: "10px",
    flexWrap: "wrap",
  },

  badge: {
    border: "1px solid",
    padding: "5px 9px",
    borderRadius: "999px",
    fontSize: "11px",
    fontWeight: "700",
    whiteSpace: "nowrap",
  },

  detailCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "14px",
    padding: "14px",
  },

  detailHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "14px",
  },

  detailLabel: {
    color: "var(--text-muted)",
    margin: 0,
    fontSize: "12px",
  },

  detailTitle: {
    color: "var(--text-main)",
    marginTop: "4px",
    marginBottom: 0,
    fontSize: "18px",
  },

  infoRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: "14px",
    color: "var(--text-muted)",
    padding: "10px 0",
    borderBottom: "1px solid var(--border-color)",
    fontSize: "13px",
  },

  messagePanel: {
    marginTop: "14px",
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
    borderRadius: "12px",
    padding: "12px",
    color: "var(--text-main)",
    fontSize: "13px",
    lineHeight: 1.6,
  },

  actionPanel: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
    gap: "8px",
    marginTop: "14px",
  },

  incidentPanel: {
    marginTop: "16px",
    borderTop: "1px solid var(--border-color)",
    paddingTop: "16px",
  },

  incidentStatusBox: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
    borderRadius: "12px",
    padding: "12px",
    marginBottom: "10px",
  },

  incidentLabel: {
    color: "var(--text-muted)",
    fontSize: "13px",
  },

  incidentActions: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
    marginTop: "12px",
  },

  blueButton: buttonStyle("var(--primary-color)"),
  redButton: buttonStyle("var(--danger-color)"),
  greenButton: buttonStyle("var(--success-color)"),
  darkButton: buttonStyle("var(--button-secondary-bg)", "var(--button-secondary-text)"),

  commentPanel: {
    marginTop: "16px",
    borderTop: "1px solid var(--border-color)",
    paddingTop: "16px",
  },

  sectionTitle: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    color: "var(--text-main)",
    marginBottom: "10px",
    fontSize: "16px",
  },

  textarea: {
    width: "100%",
    minHeight: "90px",
    padding: "12px",
    borderRadius: "12px",
    border: "1px solid var(--border-color)",
    background: "var(--input-bg)",
    color: "var(--text-main)",
    outline: "none",
    resize: "vertical",
  },

  commentButton: buttonStyle("var(--primary-color)"),

  commentsList: {
    marginTop: "14px",
    display: "grid",
    gap: "10px",
  },

  commentItem: {
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
    borderRadius: "12px",
    padding: "12px",
  },

  commentText: {
    color: "var(--text-main)",
    margin: 0,
  },

  commentMeta: {
    color: "var(--text-muted)",
    fontSize: "12px",
    marginTop: "8px",
    marginBottom: 0,
  },

  deleteButton: buttonStyle("var(--danger-color)"),

  emptyText: {
    color: "var(--text-muted)",
  },

  kpiCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "16px",
    padding: "16px",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    boxShadow: "0 8px 30px var(--shadow-color)",
  },

  kpiIcon: {
    width: "46px",
    height: "46px",
    borderRadius: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  kpiTitle: {
    color: "var(--text-muted)",
    margin: 0,
    fontSize: "12px",
  },

  kpiValue: {
    color: "var(--text-main)",
    margin: "4px 0 0",
    fontSize: "26px",
  },

  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(15, 23, 42, 0.62)",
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
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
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
    color: "var(--text-main)",
    margin: 0,
    fontSize: "20px",
  },

  payloadBox: {
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
    borderRadius: "12px",
    color: "var(--text-main)",
    padding: "14px",
    overflow: "auto",
    maxHeight: "68vh",
    fontSize: "13px",
  },
};

function panelStyle() {
  return {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "16px",
    padding: "16px",
    boxShadow: "0 8px 30px var(--shadow-color)",
  };
}

function buttonStyle(background, color = "white") {
  return {
    background,
    color,
    border: "none",
    padding: "9px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "700",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
  };
}

export default Alerts;