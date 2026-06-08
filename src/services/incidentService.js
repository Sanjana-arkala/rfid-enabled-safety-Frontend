import api from "../api/axios";

export const getIncidentLogs = async () => {
  const response = await api.get("/incident-webhook/logs");
  return response.data;
};

export const retryIncidentWebhook = async (logId) => {
  const response = await api.post(`/incident-webhook/resend/${logId}`);
  return response.data;
};

export const sendIncidentWebhookForAlert = async (alertId) => {
  const response = await api.post(`/incident-webhook/send/${alertId}`);
  return response.data;
};