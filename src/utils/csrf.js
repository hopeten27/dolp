import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_APP_API_URL;

export const getCSRFToken = async () => {
  try {
    console.log('Fetching CSRF from:', `${API_BASE_URL}/api/csrf/`);
    const response = await axios.get(`${API_BASE_URL}/api/csrf/`, {
      withCredentials: true
    });
    console.log('CSRF response:', response.data);
    return response.data.csrfToken;
  } catch (error) {
    console.error('Failed to get CSRF token:', error.response?.data || error.message);
    return null;
  }
};

export const setupCSRF = async () => {
  console.log('Setting up CSRF, API URL:', API_BASE_URL);
  const token = await getCSRFToken();
  console.log('Retrieved token:', token);
  if (token) {
    axios.defaults.headers.common['X-CSRFToken'] = token;
    axios.defaults.withCredentials = true;
    console.log('CSRF token set:', token.substring(0, 10) + '...');
    
    // Add request interceptor to log outgoing requests
    axios.interceptors.request.use(config => {
      console.log('Outgoing request headers:', config.headers);
      return config;
    });
  } else {
    console.warn('Failed to get CSRF token');
  }
  return token;
};