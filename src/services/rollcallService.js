import api from "../api/axios";

export const startRollCall = async () => {
  const response = await api.post("/rollcall/start");
  return response.data;
};

export const getRollCalls = async () => {
  const response = await api.get("/rollcall/");
  return response.data;
};

export const getRollCallById = async (rollCallId) => {
  const response = await api.get(`/rollcall/${rollCallId}`);
  return response.data;
};