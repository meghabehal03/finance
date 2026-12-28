import axios from "axios";

const api = axios.create({
  baseURL: "/api",
});

// Automatically attach login token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("jf_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("jf_token");
      localStorage.removeItem("jf_user");
      window.dispatchEvent(new Event("jf-logout"));
    }
    return Promise.reject(error);
  }
);

export default api;
