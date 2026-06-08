import api from "../api/axios";

export const getWorkers = async () => {
  const response = await api.get("/workers/");
  return response.data;
};