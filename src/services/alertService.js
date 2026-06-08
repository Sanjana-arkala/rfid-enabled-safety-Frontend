import api from "../api/axios";

export const getAlerts = async () => {
  const response = await api.get("/alerts/");
  return response.data;
};

export const updateAlertStatus = async (alertId, status) => {
  const response = await api.put(`/alerts/${alertId}/status`, {
    status,
  });

  return response.data;
};