import api from "../api/axios";
import { saveToken, removeToken } from "../utils/auth";

export const login = async (email, password) => {
  const response = await api.post("/auth/login", {
    email,
    password,
  });

  saveToken(response.data.access_token);

  return response.data;
};

export const logout = () => {
  removeToken();
};