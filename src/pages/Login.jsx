import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ShieldCheck,
  Lock,
  Mail,
  AlertTriangle,
} from "lucide-react";

import api from "../api/axios";

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");

      const response = await api.post("/auth/login", formData);

      localStorage.setItem(
        "access_token",
        response.data.access_token
      );

      localStorage.setItem(
        "role",
        response.data.role ||
          response.data.user?.role ||
          "safety_director"
      );

      localStorage.setItem(
        "user",
        JSON.stringify(response.data.user || {})
      );

      navigate("/dashboard");
    } catch (err) {
      console.error("Login failed:", err);

      setError(
        err.response?.data?.detail ||
          "Invalid email or password"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.backgroundGlow} />

      <div style={styles.loginCard}>
        <div style={styles.logoWrap}>
          <div style={styles.logoCircle}>
            <ShieldCheck size={34} />
          </div>
        </div>

        <h1 style={styles.title}>
          RFID Safety Dashboard
        </h1>

        <p style={styles.subtitle}>
          Real-Time Worker Tracking & Safety Monitoring
        </p>

        <div style={styles.infoStrip}>
          Industrial Safety Monitoring Platform
        </div>

        <form onSubmit={handleLogin}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>
              Email Address
            </label>

            <div style={styles.inputWrap}>
              <Mail size={17} color="#94a3b8" />

              <input
                type="email"
                name="email"
                placeholder="Enter email"
                value={formData.email}
                onChange={handleChange}
                required
                style={styles.input}
              />
            </div>
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>
              Password
            </label>

            <div style={styles.inputWrap}>
              <Lock size={17} color="#94a3b8" />

              <input
                type="password"
                name="password"
                placeholder="Enter password"
                value={formData.password}
                onChange={handleChange}
                required
                style={styles.input}
              />
            </div>
          </div>

          {error && (
            <div style={styles.errorBox}>
              <AlertTriangle size={16} />

              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              ...styles.button,
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <div style={styles.footer}>
          RFID Enabled Industrial Safety Platform
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background:
      "radial-gradient(circle at top, rgba(37,99,235,0.15), transparent 35%), #020617",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
    position: "relative",
    overflow: "hidden",
  },

  backgroundGlow: {
    position: "absolute",
    width: "500px",
    height: "500px",
    borderRadius: "50%",
    background: "rgba(59,130,246,0.12)",
    filter: "blur(100px)",
  },

  loginCard: {
    width: "100%",
    maxWidth: "420px",
    background:
      "linear-gradient(180deg, rgba(15,23,42,0.98), rgba(2,6,23,0.98))",
    border: "1px solid rgba(148,163,184,0.18)",
    borderRadius: "24px",
    padding: "36px",
    position: "relative",
    zIndex: 2,
    boxShadow:
      "0 25px 60px rgba(0,0,0,0.45)",
    backdropFilter: "blur(14px)",
  },

  logoWrap: {
    display: "flex",
    justifyContent: "center",
    marginBottom: "18px",
  },

  logoCircle: {
    width: "74px",
    height: "74px",
    borderRadius: "22px",
    background:
      "linear-gradient(180deg, #2563eb, #1d4ed8)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "white",
    boxShadow:
      "0 12px 30px rgba(37,99,235,0.35)",
  },

  title: {
    color: "white",
    textAlign: "center",
    margin: 0,
    fontSize: "28px",
    fontWeight: "800",
  },

  subtitle: {
    textAlign: "center",
    color: "#94a3b8",
    marginTop: "10px",
    fontSize: "14px",
    lineHeight: 1.5,
  },

  infoStrip: {
    marginTop: "22px",
    marginBottom: "24px",
    background:
      "rgba(37,99,235,0.12)",
    border:
      "1px solid rgba(37,99,235,0.25)",
    color: "#93c5fd",
    textAlign: "center",
    padding: "10px",
    borderRadius: "12px",
    fontSize: "12px",
    fontWeight: "700",
  },

  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    marginBottom: "18px",
  },

  label: {
    color: "#e2e8f0",
    fontSize: "13px",
    fontWeight: "700",
  },

  inputWrap: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    background: "#0f172a",
    border: "1px solid #334155",
    borderRadius: "14px",
    padding: "0 14px",
    height: "52px",
  },

  input: {
    flex: 1,
    background: "transparent",
    border: "none",
    outline: "none",
    color: "white",
    fontSize: "14px",
  },

  errorBox: {
    background:
      "rgba(239,68,68,0.12)",
    border:
      "1px solid rgba(239,68,68,0.25)",
    color: "#fca5a5",
    padding: "12px",
    borderRadius: "12px",
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "13px",
    marginBottom: "18px",
  },

  button: {
    width: "100%",
    height: "52px",
    borderRadius: "14px",
    border: "none",
    background:
      "linear-gradient(180deg, #2563eb, #1d4ed8)",
    color: "white",
    fontSize: "15px",
    fontWeight: "800",
    cursor: "pointer",
    transition: "0.2s ease",
    boxShadow:
      "0 10px 25px rgba(37,99,235,0.35)",
  },

  footer: {
    marginTop: "22px",
    textAlign: "center",
    color: "#64748b",
    fontSize: "12px",
  },
};

export default Login;