import axios from 'axios';
import { BACKEND } from "../constants/config.js";

const API = axios.create({
  baseURL: BACKEND,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: "include",
});

API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response.status == 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const { data } = await API.post("/user/refresh");
        if (!data) await API.get("/user");
        return API(originalRequest);
      } catch (err) {
        return Promise.reject(err);
      }
    }
    return Promise.reject(error);
  }
);

export default API;