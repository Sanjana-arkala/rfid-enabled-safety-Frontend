import { toast } from "react-toastify";

export function showRealtimeAlert(data) {
  const alert = data.alert || {};

  const severity = String(alert.severity || data.severity || "medium").toLowerCase();

  const message =
    alert.message ||
    data.message ||
    "Safety alert detected.";

  if (severity === "critical" || severity === "high") {
    toast.error(message);
  } else if (severity === "medium") {
    toast.warning(message);
  } else {
    toast.info(message);
  }
}