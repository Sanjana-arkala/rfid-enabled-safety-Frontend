import { useEffect, useState } from "react";
import { getAllAnalytics } from "../services/analyticsService";
import { createDashboardWebSocket } from "../services/websocketService";
import Reports from "./Reports";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  LineChart,
  Line,
} from "recharts";

const COLORS = {
  safe: "#4ade80",
  warning: "#fde047",
  restricted: "#fb923c",
  danger: "#f87171",
  offline: "#94a3b8",
  blue: "#60a5fa",
  purple: "#c084fc",
};

function Analytics() {
  const [summary, setSummary] = useState(null);
  const [zoneOccupancy, setZoneOccupancy] = useState(null);
  const [violations, setViolations] = useState(null);
  const [muster, setMuster] = useState(null);
  const [tagHealth, setTagHealth] = useState(null);
  const [compliance, setCompliance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("analytics");

  const loadAnalytics = async () => {
    try {
      setLoading(true);

      const data = await getAllAnalytics();

      setSummary(data.summary);
      setZoneOccupancy(data.zoneOccupancy);
      setViolations(data.safetyViolations);
      setMuster(data.musterCompletion);
      setTagHealth(data.tagHealth);
      setCompliance(data.regulatoryCompliance);
    } catch (error) {
      console.error("Failed to load analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  loadAnalytics();
}, []);

  useEffect(() => {
    const disconnect = createDashboardWebSocket({
      onMessage: (data) => {
        const refreshEvents = [
          "tracking_update",
          "alert_created",
          "alerts_escalated",
          "alert_auto_closed",
          "alert_auto_resolved",
          "buffered_event_created",
          "reader_status_changed",
          "fire_alarm_triggered",
          "fire_alarm_cleared",
        ];

        if (refreshEvents.includes(data.type)) {
          loadAnalytics();
        }
      },
    });

    return () => {
      disconnect();
    };
  }, []);

  if (loading) {
    return (
      <div className="page">
        <h2 style={styles.loadingText}>Loading analytics...</h2>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="page">
        <h2 style={styles.loadingText}>Analytics unavailable.</h2>
      </div>
    );
  }
  const latestRollCall =
    muster?.roll_calls?.length > 0 ? muster.roll_calls[0] : null;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reporting & Analytics</h1>
        </div>

        <button onClick={loadAnalytics} className="primary-button">
          Refresh
        </button>
      </div>

      <div style={styles.tabs}>
        <button
          style={{
            ...styles.tabButton,
            ...(activeTab === "analytics" ? styles.activeTab : {}),
          }}
          onClick={() => setActiveTab("analytics")}
        >
          Analytics Dashboard
        </button>

        <button
          style={{
            ...styles.tabButton,
            ...(activeTab === "reports" ? styles.activeTab : {}),
          }}
          onClick={() => setActiveTab("reports")}
        >
          Reports Center
        </button>
      </div>
      
      {activeTab === "analytics" && (
       <>
      <div className="responsive-grid-5">
          <KpiCard
            label="Monthly Alerts"
            value={summary?.summary_cards?.monthly_alerts ?? 0}
            hint="Current month"
          />

          <KpiCard
            label="Critical Alerts"
            value={summary?.summary_cards?.critical_alerts ?? 0}
            hint="High-risk events"
          />

          <KpiCard
            label="Safe Workers"
            value={summary?.summary_cards?.safe_workers ?? 0}
            hint="Current safe status"
          />

          <KpiCard
            label="Offline Readers"
            value={summary?.summary_cards?.offline_readers ?? 0}
            hint="Reader health"
          />

          <KpiCard
            label="Compliance Score"
            value={`${compliance?.summary?.compliance_score ?? 0}%`}
            hint={compliance?.status || "Monthly"}
          />
        </div>

        <div className="responsive-grid-5">
        <ReportCard
          title="Zone Occupancy Heatmap"
          frequency="Real-time & Daily"
          metrics={[
            `Zones monitored: ${zoneOccupancy?.zones?.length || 0}`,
            `Total visits: ${sumValues(zoneOccupancy?.zones, "total_visits")}`,
            `Current occupancy: ${sumValues(
              zoneOccupancy?.zones,
              "current_occupancy"
            )}`,
          ]}
        />

        <ReportCard
          title="Safety Violation Log"
          frequency="Daily"
          metrics={[
            `Total violations: ${violations?.summary?.total_violations || 0}`,
            `Unauthorized entries: ${
              violations?.summary?.unauthorized_entries || 0
            }`,
            `Man-down events: ${violations?.summary?.man_down_events || 0}`,
            `Late evacuation: ${
              violations?.summary?.late_evacuation_events || 0
            }`,
          ]}
        />

        <ReportCard
          title="Muster Completion Report"
          frequency="Per Drill / Incident"
          metrics={[
            `Latest accounted: ${latestRollCall?.accounted_percentage ?? 0}%`,
            `Missing workers: ${latestRollCall?.missing_workers ?? 0}`,
            `Status: ${latestRollCall?.status || "No roll-call yet"}`,
          ]}
        />

        <ReportCard
          title="Tag Health Report"
          frequency="Weekly"
          metrics={[
            `Total tags: ${tagHealth?.summary?.total_tags || 0}`,
            `Low battery: ${tagHealth?.summary?.low_battery_tags || 0}`,
            `Inactive tags: ${tagHealth?.summary?.inactive_tags || 0}`,
          ]}
        />

        <ReportCard
          title="Regulatory Compliance Report"
          frequency="Monthly"
          metrics={[
            `Zone access logs: ${compliance?.summary?.zone_access_logs || 0}`,
            `Safety violations: ${compliance?.summary?.safety_violations || 0}`,
            `Emergency drills: ${compliance?.summary?.emergency_drills || 0}`,
            `Status: ${compliance?.status || "Not calculated"}`,
          ]}
        />
      </div>

      <div className="responsive-grid-2">
        <ChartPanel title="Worker Safety Status">
          <DonutChartComponent data={summary.worker_status_chart} />
        </ChartPanel>

        <ChartPanel title="Alert Severity">
          <DonutChartComponent data={summary.alert_severity_chart} />
        </ChartPanel>

        <ChartPanel title="Alert Types">
          <DonutChartComponent data={summary.alerts_by_type_chart} />
        </ChartPanel>

        <ChartPanel title="Reader Health">
          <DonutChartComponent data={summary.reader_health_chart} />
        </ChartPanel>

        <ChartPanel title="Daily Alert Trend">
          <LineChartComponent data={summary.daily_alert_trend_chart} />
        </ChartPanel>

        <ChartPanel title="Alerts by Zone">
          <BarChartComponent data={summary.alerts_by_zone_chart} />
        </ChartPanel>

        <ChartPanel title="Alerts by Department">
          <BarChartComponent data={summary.alerts_by_department_chart} />
        </ChartPanel>

        <ChartPanel title="Zone Occupancy">
          <ZoneOccupancyBars data={zoneOccupancy?.zones || []} />
        </ChartPanel>
            </div>
    </>
  )}

  {activeTab === "reports" && <Reports />}
</div>
  );
}

function KpiCard({ label, value, hint }) {
  return (
    <div style={styles.kpiCard}>
      <span style={styles.kpiLabel}>{label}</span>
      <strong style={styles.kpiValue}>{value}</strong>
      <span style={styles.kpiHint}>{hint}</span>
    </div>
  );
}

function ReportCard({ title, frequency, metrics }) {
  return (
    <section style={styles.reportCard}>
      <div>
        <h2 style={styles.reportTitle}>{title}</h2>
        <p style={styles.reportFrequency}>{frequency}</p>
      </div>

      <div style={styles.metricList}>
        {metrics.map((metric) => (
          <span key={metric} style={styles.metricItem}>
            {metric}
          </span>
        ))}
      </div>
    </section>
  );
}

function ChartPanel({ title, children }) {
  return (
    <section className="card" style={styles.chartPanel}>
      <h2 className="card-title">{title}</h2>
      <div className="chart-container">{children}</div>
    </section>
  );
}

function DonutChartComponent({ data = [] }) {
  const safeData = data.filter((item) => Number(item.value || 0) > 0);
  const finalData = safeData.length ? safeData : [{ name: "No Data", value: 1 }];
  const total = safeData.reduce((sum, item) => sum + Number(item.value || 0), 0);

  return (
    <div style={styles.donutChartLayout}>
      <div style={styles.donutWrapper}>
        <ResponsiveContainer width="100%" height={210}>
          <PieChart>
            <Pie
              data={finalData}
              dataKey="value"
              nameKey="name"
              innerRadius={50}
              outerRadius={78}
              paddingAngle={2}
            >
              {finalData.map((entry, index) => (
                <Cell key={index} fill={getChartColor(entry.name, index)} />
              ))}
            </Pie>

            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>

        <div style={styles.donutCenter}>
          <span style={styles.donutLabel}>Total</span>
          <strong style={styles.donutValue}>{total}</strong>
        </div>
      </div>

      <div style={styles.donutLegend}>
        {safeData.length === 0 ? (
          <span style={styles.emptyText}>No records available</span>
        ) : (
          safeData.map((item, index) => {
            const color = getChartColor(item.name, index);
            const percent =
              total > 0
                ? ((Number(item.value || 0) / total) * 100).toFixed(1)
                : 0;

            return (
              <div key={item.name} style={styles.legendRow}>
                <div style={styles.legendLeft}>
                  <span style={{ ...styles.legendDot, background: color }} />
                  <span style={styles.legendName}>
                    {formatLabel(item.name)}
                  </span>
                </div>

                <span style={styles.legendValue}>
                  {item.value} ({percent}%)
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function BarChartComponent({ data = [] }) {
  const finalData = data?.length ? data : [{ name: "No Data", value: 0 }];

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={finalData}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
        <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
        <YAxis stroke="#94a3b8" fontSize={11} />
        <Tooltip contentStyle={tooltipStyle} />
        <Bar dataKey="value" radius={[8, 8, 0, 0]}>
          {finalData.map((entry, index) => (
            <Cell key={index} fill={getChartColor(entry.name, index)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function LineChartComponent({ data = [] }) {
  const finalData = data?.length ? data : [{ date: "No Data", count: 0 }];

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={finalData}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
        <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
        <YAxis stroke="#94a3b8" fontSize={11} />
        <Tooltip contentStyle={tooltipStyle} />
        <Line
          type="monotone"
          dataKey="count"
          stroke="#60a5fa"
          strokeWidth={3}
          dot={{ r: 4, fill: "#93c5fd" }}
          activeDot={{ r: 6, fill: "#dbeafe" }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function ZoneOccupancyBars({ data = [] }) {
  if (!data.length) {
    return <p style={styles.emptyText}>No zone occupancy data available.</p>;
  }

  const maxVisits = Math.max(...data.map((zone) => zone.total_visits || 0), 1);

  return (
    <div style={styles.occupancyList}>
      {data.map((zone, index) => {
        const color = getZoneTypeColor(zone.zone_type, index);
        const width = Math.min(
          ((zone.total_visits || 0) / maxVisits) * 100,
          100
        );

        return (
          <div key={zone.zone_code || zone.zone_name} style={styles.occupancyItem}>
            <div style={styles.occupancyTop}>
              <div>
                <span>{zone.zone_name}</span>
                <small style={styles.zoneType}>
                  {formatLabel(zone.zone_type)} • Current:{" "}
                  {zone.current_occupancy}
                </small>
              </div>

              <strong style={{ color }}>{zone.total_visits} visits</strong>
            </div>

            <div style={styles.progressTrack}>
              <div
                style={{
                  ...styles.progressFill,
                  width: `${width}%`,
                  background: color,
                  boxShadow: `0 0 12px ${color}66`,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function sumValues(items = [], key) {
  return items.reduce((sum, item) => sum + Number(item[key] || 0), 0);
}

function formatLabel(value) {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getZoneTypeColor(zoneType, index = 0) {
  const value = String(zoneType || "").toLowerCase();

  if (value.includes("safe")) return COLORS.safe;
  if (value.includes("danger")) return COLORS.danger;
  if (value.includes("restricted")) return COLORS.warning;
  if (value.includes("muster")) return COLORS.blue;

  return getChartColor(zoneType, index);
}

function getChartColor(name, index = 0) {
  const value = String(name || "").toLowerCase();

  if (value.includes("safe") || value.includes("online") || value.includes("low")) {
    return COLORS.safe;
  }

  if (value.includes("warning") || value.includes("medium")) {
    return COLORS.warning;
  }

  if (value.includes("restricted") || value.includes("high")) {
    return COLORS.restricted;
  }

  if (
    value.includes("danger") ||
    value.includes("critical") ||
    value.includes("alert") ||
    value.includes("offline")
  ) {
    return COLORS.danger;
  }

  const fallback = [
    COLORS.blue,
    COLORS.safe,
    COLORS.warning,
    COLORS.danger,
    COLORS.purple,
  ];

  return fallback[index % fallback.length];
}

const tooltipStyle = {
  background: "#16213e",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: "10px",
  color: "white",
};

const styles = {
  loadingText: {
    color: "var(--text-main)",
  },

  kpiCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "16px",
    padding: "14px",
    display: "grid",
    gap: "6px",
    boxShadow: "0 8px 24px var(--shadow-color)",
    minHeight: "90px",
  },

  kpiLabel: {
    color: "var(--text-muted)",
    fontSize: "12px",
  },

  kpiValue: {
    color: "var(--text-main)",
    fontSize: "24px",
  },

  kpiHint: {
    color: "var(--text-muted)",
    fontSize: "11px",
  },

  reportCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "16px",
    padding: "14px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    boxShadow: "0 8px 24px var(--shadow-color)",
  },

  reportTitle: {
    color: "var(--text-main)",
    fontSize: "14px",
    margin: 0,
  },

  reportFrequency: {
    color: "var(--text-muted)",
    fontSize: "11px",
    margin: "4px 0 0",
  },

  metricList: {
    display: "grid",
    gap: "6px",
  },

  metricItem: {
    color: "var(--text-secondary)",
    fontSize: "11px",
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
    borderRadius: "9px",
    padding: "7px",
  },

  chartPanel: {
    minHeight: "360px",
  },

  donutChartLayout: {
    display: "grid",
    gridTemplateColumns: "1fr",
    alignItems: "center",
    gap: "18px",
    height: "100%",
  },

  donutWrapper: {
    position: "relative",
    width: "210px",
    height: "210px",
  },

  donutCenter: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: "70px",
    height: "70px",
    borderRadius: "999px",
    background: "var(--bg-main)",
    border: "1px solid var(--border-color)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },

  donutLabel: {
    color: "var(--text-muted)",
    fontSize: "11px",
  },

  donutValue: {
    color: "var(--text-main)",
    fontSize: "21px",
  },

  donutLegend: {
    display: "grid",
    gap: "10px",
  },

  legendRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "10px",
    color: "var(--text-main)",
    fontSize: "12px",
    flexWrap: "wrap",
  },

  legendLeft: {
    display: "flex",
    alignItems: "flex-start",
    gap: "8px",
    flex: 1,
    minWidth: 0,
  },

  legendDot: {
    width: "9px",
    height: "9px",
    borderRadius: "999px",
  },

  legendName: {
    color: "var(--text-main)",
    wordBreak: "break-word",
    lineHeight: 1.4,
  },

  legendValue: {
    color: "var(--text-secondary)",
    fontSize: "11px",
  },

  emptyText: {
    color: "var(--text-muted)",
    fontSize: "12px",
  },

  occupancyList: {
    display: "grid",
    gap: "16px",
    paddingTop: "14px",
  },

  occupancyItem: {
    display: "grid",
    gap: "8px",
  },

  occupancyTop: {
    display: "flex",
    justifyContent: "space-between",
    color: "var(--text-main)",
    fontSize: "13px",
    gap: "12px",
  },

  zoneType: {
    display: "block",
    color: "var(--text-muted)",
    marginTop: "4px",
    fontSize: "11px",
  },

  progressTrack: {
    height: "9px",
    background: "rgba(148,163,184,0.18)",
    borderRadius: "999px",
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    borderRadius: "999px",
  },
  tabs: {
  display: "flex",
  gap: "10px",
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
};

export default Analytics;