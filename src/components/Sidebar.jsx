import { useState } from "react";
import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  MapPinned,
  ShieldAlert,
  Users,
  Radio,
  FileText,
  History,
  Activity,
  Bell,
  BarChart3,
  ClipboardList,
  Map,
  Menu,
  X,
} from "lucide-react";

function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);

  const role = localStorage.getItem("role");

  const menuItems = [
    {
      label: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard,
      roles: ["safety_director", "shift_supervisor", "it_admin", "auditor"],
    },
    {
      label: "Tracking",
      path: "/tracking",
      icon:MapPinned ,
      roles: ["safety_director", "shift_supervisor", "it_admin", "auditor"],
    },
    {
      label: "Workers",
      path: "/workers",
      icon: Users,
      roles: ["safety_director", "it_admin"],
    },
    {
      label: "Alerts",
      path: "/alerts",
      icon: ShieldAlert,
      roles: ["safety_director", "shift_supervisor", "auditor"],
    },
    {
      label: "Analytics",
      path: "/analytics",
      icon: BarChart3,
      roles: ["safety_director", "shift_supervisor", "it_admin", "auditor"],
    },
    {
      label: "Roll Call",
      path: "/rollcall",
      icon: ClipboardList,
      roles: ["safety_director", "shift_supervisor"],
    },
    {
      label: "Readers",
      path: "/readers",
      icon: Radio,
      roles: ["safety_director", "it_admin"],
    },
    {
      label: "System Health",
      path: "/system-health",
      icon: Activity,
      roles: ["safety_director", "it_admin"],
    },
    {
      label: "Zones",
      path: "/zones",
      icon: Map,
      roles: ["safety_director", "it_admin"],
    },
    
   {
     label: "Audit Logs",
     path: "/audit-logs",
     icon: History,
     roles: ["safety_director", "auditor"],
   }
  ];

  const filteredItems = menuItems.filter((item) =>
    item.roles.includes(role)
  );

  return (
    <>
      <div className="mobile-sidebar-header">
        <div style={styles.mobileBrand}>
          <span style={styles.mobileLogo}>RFID</span>

          <div>
            <h2 style={styles.mobileTitle}>RFID Safety</h2>
            <p style={styles.mobileSubtitle}>Monitoring System</p>
          </div>
        </div>

        <button
          className="mobile-menu-button"
          onClick={() => setIsOpen((current) => !current)}
          type="button"
        >
          {isOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
        <div style={styles.logoSection}>
          <div style={styles.logoBox}>
            <div style={styles.logoGlow} />

            <span style={styles.logoText}>RFID</span>
          </div>

          <div>
            <h2 style={styles.title}>RFID Safety</h2>
            <p style={styles.subtitle}>Monitoring System</p>
          </div>
        </div>

        <nav style={styles.nav}>
          {filteredItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                style={({ isActive }) => ({
                  ...styles.navItem,
                  ...(isActive ? styles.activeNavItem : {}),
                })}
              >
                <Icon size={18} />

                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div style={styles.bottomPanel}>
          <div style={styles.statusCard}>
            <div style={styles.statusDot} />

            <div>
              <p style={styles.statusLabel}>System Status</p>

              <h4 style={styles.statusValue}>Operational</h4>
            </div>
          </div>

          <div style={styles.footerInfo}>
            <span>RFID Safety v1.0</span>
          </div>
        </div>
      </aside>
    </>
  );
}

const styles = {
  mobileBrand: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },

  mobileLogo: {
    width: "42px",
    height: "42px",
    borderRadius: "12px",
    background: "linear-gradient(135deg, #2563eb, #0ea5e9)",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "12px",
    fontWeight: "800",
  },

  mobileTitle: {
    color: "var(--text-main)",
    fontSize: "15px",
    margin: 0,
  },

  mobileSubtitle: {
    color: "var(--primary-color)",
    fontSize: "11px",
    margin: "2px 0 0",
  },

  logoSection: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    padding: "22px 18px",
    borderBottom: "1px solid var(--border-color)",
  },

  logoBox: {
    width: "52px",
    height: "52px",
    borderRadius: "16px",
    background: "linear-gradient(135deg, #2563eb, #0ea5e9)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
    boxShadow: "0 0 24px rgba(37,99,235,0.25)",
  },

  logoGlow: {
    position: "absolute",
    inset: 0,
    background:
      "radial-gradient(circle, rgba(255,255,255,0.25), transparent 70%)",
  },

  logoText: {
    color: "white",
    fontWeight: "800",
    fontSize: "14px",
    zIndex: 1,
  },

  title: {
    color: "var(--text-main)",
    fontSize: "18px",
    margin: 0,
    fontWeight: "800",
  },

  subtitle: {
    color: "var(--primary-color)",
    fontSize: "12px",
    marginTop: "4px",
  },

  nav: {
    flex: 1,
    padding: "18px 12px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    overflowY: "auto",
    scrollbarWidth: "none",
  },

  navItem: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    color: "var(--text-secondary)",
    textDecoration: "none",
    padding: "13px 15px",
    borderRadius: "14px",
    transition: "all 0.2s ease",
    fontSize: "14px",
    fontWeight: "600",
    border: "1px solid transparent",
  },

  activeNavItem: {
    background: "rgba(59,130,246,0.12)",
    border: "1px solid rgba(59,130,246,0.28)",
    color: "var(--primary-color)",
    boxShadow: "0 0 14px rgba(59,130,246,0.12)",
  },

  bottomPanel: {
    padding: "16px",
    borderTop: "1px solid var(--border-color)",
  },

  statusCard: {
    background: "var(--bg-card)",
    border: "1px solid rgba(34,197,94,0.28)",
    borderRadius: "16px",
    padding: "14px",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    boxShadow: "0 0 18px rgba(34,197,94,0.08)",
  },

  statusDot: {
    width: "12px",
    height: "12px",
    borderRadius: "999px",
    background: "#22c55e",
    boxShadow: "0 0 10px rgba(34,197,94,0.7)",
  },

  statusLabel: {
    color: "var(--text-muted)",
    fontSize: "12px",
    margin: 0,
  },

  statusValue: {
    color: "#22c55e",
    marginTop: "4px",
    marginBottom: 0,
    fontSize: "15px",
  },

  footerInfo: {
    marginTop: "14px",
    color: "var(--text-soft)",
    fontSize: "12px",
    textAlign: "center",
  },
};

export default Sidebar;