import axios from 'axios';

// Function to get CSRF token from cookies
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            // Does this cookie string begin with the name we want?
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

export const csrftoken = getCookie('csrftoken');

// Remove any trailing slashes from the base URL
const baseURL = import.meta.env.VITE_APP_API_URL.endsWith('/')
  ? import.meta.env.VITE_APP_API_URL.slice(0, -1)
  : import.meta.env.VITE_APP_API_URL;

const api = axios.create({
  baseURL: `${baseURL}/api`,
  withCredentials: true, // Send cookies with every request
  headers: {
    // Don't force Content-Type; axios will set multipart/form-data for FormData
    'X-CSRFToken': csrftoken, // Add CSRF token to headers
  },
});

api.interceptors.request.use((config) => {
  // Update CSRF token from cookie before each request
  const currentCsrfToken = getCookie('csrftoken');
  if (currentCsrfToken) {
    config.headers['X-CSRFToken'] = currentCsrfToken;
  }
  return config;
});

export const fetchCsrfToken = async () => {
  try {
    await publicApi.get('/get-csrf-token/');
  } catch (error) {
    // Only log CSRF token errors in development
    if (import.meta.env.DEV) {
      console.warn('Failed to fetch CSRF token:', error.message);
    }
    throw error;
  }
};

// Create a separate API instance for public endpoints (no auth required)
export const publicApi = axios.create({
  baseURL: `${baseURL}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;

export const WS_URL = import.meta.env.VITE_APP_WS_URL;
export const MEDIA_URL = import.meta.env.VITE_APP_MEDIA_URL;

export function getMediaUrl(path) {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${MEDIA_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}