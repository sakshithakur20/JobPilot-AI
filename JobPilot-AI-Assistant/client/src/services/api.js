import axios from "axios";
import { API_URL } from "../config";
export const api = axios.create({ baseURL: API_URL });
api.interceptors.request.use((c) => {
  const token = localStorage.getItem("jobpilot_token");
  if (token) c.headers.Authorization = `Bearer ${token}`;
  return c;
});
api.interceptors.response.use(
  (r) => r.data,
  (e) => {
    if (e.response?.status === 401 && localStorage.getItem("jobpilot_token")) {
      localStorage.removeItem("jobpilot_token");
      localStorage.removeItem("jobpilot_user");
      window.dispatchEvent(new Event("jobpilot:auth-expired"));
    }
    return Promise.reject(e.response?.data || { message: e.message || "Request failed" });
  },
);
