import { useState } from "react";
import api from "../api/axios";
import {
  Activity,
  ClipboardList,
  Download,
  Radio,
  ShieldAlert,
} from "lucide-react";

function Reports() {
  const [loadingReport, setLoadingReport] = useState("");
  const [message, setMessage] = useState("");
  const [rollCallId, setRollCallId] = useState("");
  const [trackingTagId, setTrackingTagId] = useState("");

  const downloadReport = async (url, fileName) => {
    try {
      setLoadingReport(fileName);
      setMessage("");

      const response = await api.get(url, {
        responseType: "blob",
      });

      const blob = new Blob([response.data]);
      const downloadUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = fileName;

      document.body.appendChild(link);
      link.click();

      link.remove();
      window.URL.revokeObjectURL(downloadUrl);

      setMessage(`${fileName} downloaded successfully.`);
    } catch (error) {
      console.error("Report download failed:", error);

      if (error.response?.status === 401) {
        setMessage("Unauthorized. Please login again.");
      } else if (error.response?.status === 403) {
        setMessage("Access denied for your role.");
      } else if (error.response?.status === 404) {
        setMessage("Report route or record not found.");
      } else if (error.response?.status === 422) {
        setMessage("Invalid report input.");
      } else {
        setMessage("Failed to download report.");
      }
    } finally {
      setLoadingReport("");
    }
  };

  const downloadRollCallReport = (type) => {
    const id = rollCallId.trim();

    if (!id) {
      setMessage("Please enter Roll Call ID first.");
      return;
    }

    downloadReport(`/reports/rollcalls/${id}/${type}`, `roll_call_${id}.${type}`);
  };

  const downloadTrackingHistoryReport = (type) => {
    const tagId = trackingTagId.trim();

    if (!tagId) {
      setMessage("Please enter Tag ID first.");
      return;
    }

    downloadReport(
      `/reports/tracking-history/${tagId}/${type}`,
      `tracking_history_${tagId}.${type}`
    );
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ fontSize: "34px" }}>
            Reports Center
          </h1>

          <p className="page-subtitle">
            Download audit-ready RFID safety, roll-call, tracking, occupancy,
            and worker health reports.
          </p>
        </div>
      </div>

      {message && <div style={styles.messageBox}>{message}</div>}

      <div className="responsive-grid-4">
        <div style={styles.statCard}>
          <span style={styles.statLabel}>Available Reports</span>
          <strong style={styles.statValue}>4</strong>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statLabel}>Export Formats</span>
          <strong style={styles.statValue}>PDF / CSV</strong>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statLabel}>Emergency Reports</span>
          <strong style={styles.statValue}>Enabled</strong>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statLabel}>Audit Ready</span>
          <strong style={styles.statValue}>Operational</strong>
        </div>
      </div>

      <div style={styles.reportsContainer}>
        <HorizontalReportCard
          title="Safety Violations"
          icon={<ShieldAlert size={22} />}
          description="Unauthorized entries, danger zone alerts, dwell-time violations, reader failures, and man-down incidents."
          actions={
            <>
              <DownloadButton
                label="PDF"
                loading={loadingReport === "safety_violations.pdf"}
                onClick={() =>
                  downloadReport(
                    "/reports/safety-violations/pdf",
                    "safety_violations.pdf"
                  )
                }
              />

              <DownloadButton
                label="CSV"
                green
                loading={loadingReport === "safety_violations.csv"}
                onClick={() =>
                  downloadReport(
                    "/reports/safety-violations/csv",
                    "safety_violations.csv"
                  )
                }
              />
            </>
          }
        />

        <HorizontalReportCard
          title="Muster Roll-call Report"
          icon={<ClipboardList size={22} />}
          description="Emergency accountability report containing accounted and missing workers."
          input={
            <input
              type="number"
              placeholder="Enter Roll Call ID"
              value={rollCallId}
              onChange={(e) => setRollCallId(e.target.value)}
              className="input"
              style={styles.input}
            />
          }
          actions={
            <>
              <DownloadButton
                label="PDF"
                loading={loadingReport === `roll_call_${rollCallId}.pdf`}
                onClick={() => downloadRollCallReport("pdf")}
              />

              <DownloadButton
                label="CSV"
                green
                loading={loadingReport === `roll_call_${rollCallId}.csv`}
                onClick={() => downloadRollCallReport("csv")}
              />
            </>
          }
        />

        <HorizontalReportCard
          title="Tag Health Report"
          icon={<Radio size={22} />}
          description="RFID battery health, inactive tags, low battery workers, and device status."
          actions={
            <>
              <DownloadButton
                label="PDF"
                loading={loadingReport === "tag_health_report.pdf"}
                onClick={() =>
                  downloadReport("/reports/tag-health/pdf", "tag_health_report.pdf")
                }
              />

              <DownloadButton
                label="CSV"
                green
                loading={loadingReport === "tag_health_report.csv"}
                onClick={() =>
                  downloadReport("/reports/tag-health/csv", "tag_health_report.csv")
                }
              />
            </>
          }
        />

        <HorizontalReportCard
          title="Tracking History Report"
          icon={<Activity size={22} />}
          description="Worker movement history, occupancy analytics, and zone activity tracking."
          input={
            <input
              type="text"
              placeholder="Enter Tag ID"
              value={trackingTagId}
              onChange={(e) => setTrackingTagId(e.target.value)}
              className="input"
              style={styles.input}
            />
          }
          actions={
            <>
              <DownloadButton
                label="PDF"
                loading={loadingReport === `tracking_history_${trackingTagId}.pdf`}
                onClick={() => downloadTrackingHistoryReport("pdf")}
              />

              <DownloadButton
                label="CSV"
                green
                loading={loadingReport === `tracking_history_${trackingTagId}.csv`}
                onClick={() => downloadTrackingHistoryReport("csv")}
              />
            </>
          }
        />
      </div>
    </div>
  );
}

function HorizontalReportCard({ title, description, icon, actions, input }) {
  return (
    <section
      style={styles.reportCard}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0px)";
      }}
    >
      <div style={styles.cardHeaderRow}>
        <div style={styles.titleRow}>
          <div style={styles.iconBox}>{icon}</div>

          <div>
            <h2 style={styles.cardTitle}>{title}</h2>
            <p style={styles.description}>{description}</p>
          </div>
        </div>
      </div>

      {input && <div style={styles.inputWrapper}>{input}</div>}

      <div style={styles.divider} />

      <div style={styles.buttonGroup}>{actions}</div>
    </section>
  );
}

function DownloadButton({ label, loading, onClick, green = false }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      style={{
        ...styles.downloadButton,
        background: green ? "var(--success-color)" : "var(--primary-color)",
        opacity: loading ? 0.7 : 1,
        cursor: loading ? "not-allowed" : "pointer",
      }}
    >
      <Download size={15} />
      {loading ? "Downloading..." : `Download ${label}`}
    </button>
  );
}

const styles = {
  reportsContainer: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },

  reportCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "18px",
    padding: "16px",
    boxShadow: "0 8px 24px var(--shadow-color)",
    transition: "all 0.25s ease",
    cursor: "pointer",
  },

  cardHeaderRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
  },

  titleRow: {
    display: "flex",
    gap: "12px",
    alignItems: "center",
  },

  iconBox: {
    width: "38px",
    height: "38px",
    borderRadius: "12px",
    background: "rgba(37,99,235,0.12)",
    color: "var(--primary-color)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  cardTitle: {
    margin: 0,
    color: "var(--text-main)",
    fontSize: "16px",
    fontWeight: "700",
  },

  description: {
    color: "var(--text-muted)",
    marginTop: "3px",
    marginBottom: 0,
    fontSize: "12px",
    lineHeight: 1.4,
    maxWidth: "900px",
  },

  divider: {
    marginTop: "12px",
    marginBottom: "12px",
    height: "1px",
    background: "var(--border-color)",
  },

  buttonGroup: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    alignItems: "center",
  },

  downloadButton: {
    border: "none",
    color: "white",
    padding: "8px 14px",
    borderRadius: "10px",
    fontWeight: "700",
    fontSize: "13px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },

  inputWrapper: {
    marginTop: "12px",
    maxWidth: "260px",
  },

  input: {
    padding: "9px 11px",
    fontSize: "13px",
  },

  messageBox: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    color: "var(--text-main)",
    padding: "12px",
    borderRadius: "14px",
    boxShadow: "0 8px 24px var(--shadow-color)",
  },

  statCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "18px",
    padding: "18px",
    boxShadow: "0 8px 24px var(--shadow-color)",
    display: "grid",
    gap: "8px",
    minHeight: "100px",
  },

  statLabel: {
    color: "var(--text-muted)",
    fontSize: "13px",
  },

  statValue: {
    color: "var(--text-main)",
    fontSize: "28px",
    fontWeight: "800",
  },
};

export default Reports;