// API Configuration
export const API_BASE_URL = 'http://YOUR_LOCAL_IP:5000/api'; // Replace with your server IP
export const SOCKET_URL = 'http://YOUR_LOCAL_IP:5000'; // Replace with your server IP

// Endpoints
export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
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
