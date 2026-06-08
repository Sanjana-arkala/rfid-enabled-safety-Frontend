import api from "../api/axios";

export const getZones = async () => {
  const response = await api.get("/zones/");
  return response.data;
};