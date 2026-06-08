import api from "../api/axios";

export const getReaderHealth = async () => {
  const response = await api.get("/readers/health/status");
  return response.data;
};