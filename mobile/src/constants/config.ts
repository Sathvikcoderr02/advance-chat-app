// API Configuration for Expo Go
// Using your computer's local IP for development
const LOCAL_IP = '192.168.1.8';
const LOCAL_PORT = '5000';

// For development with physical device/emulator
const DEV_API_URL = `http://${LOCAL_IP}:${LOCAL_PORT}`;

// Production URL (update this when deploying)
const PROD_API_URL = 'https://your-production-api.com';

// Debug logging
console.log('API Configuration:');
console.log('- Environment:', __DEV__ ? 'Development' : 'Production');
console.log('- API URL:', __DEV__ ? DEV_API_URL : PROD_API_URL);

// Use local IP in development, production URL otherwise
const API_URL = __DEV__ ? DEV_API_URL : PROD_API_URL;

export const API_BASE_URL = `${API_URL}/api`;
export const SOCKET_URL = API_URL;

// Storage Keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: '@auth_token',
  USER_DATA: '@user_data',
};

// Socket Events
export const SOCKET_EVENTS = {
  // Client to Server
  AUTHENTICATE: 'authenticate',
  MESSAGE_SEND: 'message:send',
  TYPING_START: 'typing:start',
  TYPING_STOP: 'typing:stop',
  MESSAGE_READ: 'message:read',
  
  // Server to Client
  MESSAGE_NEW: 'message:new',
  TYPING_STARTED: 'typing:started',
  TYPING_STOPPED: 'typing:stopped',
  MESSAGES_READ: 'messages:read',
  USER_STATUS: 'user:status',
  CONVERSATION_UPDATED: 'conversation:updated',
} as const;

// API Endpoints
export const ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    ME: '/auth/me',
  },
  USERS: {
    BASE: '/users',
    STATUS: '/users/status',
  },
  MESSAGES: {
    BASE: '/messages',
    READ: '/messages/read',
  },
  CONVERSATIONS: {
    MESSAGES: (id: string) => `/conversations/${id}/messages`,
  },
} as const;
