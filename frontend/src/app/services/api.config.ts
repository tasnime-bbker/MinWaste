const DEFAULT_API_URL = 'http://localhost:3000/api';


function getApiBaseUrl(): string {
  const envUrl = (window as any).__API_URL__;
  if (envUrl) {
    return envUrl;
  }
  
  // Try to get from localStorage (can be set at runtime)
  const storedUrl = localStorage.getItem('API_BASE_URL');
  if (storedUrl) {
    return storedUrl;
  }
  
  // Default fallback
  return DEFAULT_API_URL;
}

export const API_CONFIG = {
  BASE_URL: getApiBaseUrl(),
  
  // API Endpoints
  ENDPOINTS: {
    ITEMS: '/items',
    USERS: '/users',
    TRANSACTIONS: '/transactions',
    REVIEWS: '/reviews',
    MESSAGES: '/messages',
  },

  // Timeout for API requests (in milliseconds)
  TIMEOUT: 30000,

  // Retry configuration
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
};

/**
 * Environment-specific configuration
 */
export const getApiConfig = () => {
  // Detect environment
  const hostname = window.location.hostname;
  
  // Production
  if (hostname === 'yourdomain.com' || hostname.includes('production')) {
    return {
      ...API_CONFIG,
      BASE_URL: 'https://api.yourdomain.com/api',
    };
  }
  
  // Staging
  if (hostname === 'staging.yourdomain.com' || hostname.includes('staging')) {
    return {
      ...API_CONFIG,
      BASE_URL: 'https://api.staging.yourdomain.com/api',
    };
  }
  
  // Development (default)
  return API_CONFIG;
};

/**
 * Set API URL at runtime
 * Useful for configuration without rebuilding the app
 */
export function setApiUrl(url: string): void {
  localStorage.setItem('API_BASE_URL', url);
  location.reload();
}

