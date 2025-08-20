import axios, { AxiosError, AxiosInstance, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL, ENDPOINTS } from '../constants/config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

type ApiResponse<T = any> = {
  data?: T;
  error?: string;
  message?: string;
};

// Base URL is now handled in config.ts
const getBaseURL = () => API_BASE_URL;

// Create axios instance with base URL
const api: AxiosInstance = axios.create({
  baseURL: getBaseURL(),
  timeout: 15000, // 15 seconds
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: false, // Important for CORS
});

// Add request logging
api.interceptors.request.use(
  (config) => {
    console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`, {
      data: config.data,
      params: config.params,
    });
    return config;
  },
  (error) => {
    console.error('[API] Request error:', error);
    return Promise.reject(error);
  }
);

// Add response logging
api.interceptors.response.use(
  (response) => {
    console.log(`[API] ${response.config.method?.toUpperCase()} ${response.config.url} - ${response.status}`, {
      data: response.data,
    });
    return response;
  },
  (error) => {
    if (error.response) {
      // Server responded with a status code outside 2xx
      console.error('[API] Response error:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data,
        config: {
          url: error.config.url,
          method: error.config.method,
          data: error.config.data,
        },
      });
    } else if (error.request) {
      // No response received
      console.error('[API] No response received:', {
        message: error.message,
        code: error.code,
        config: {
          url: error.config.url,
          method: error.config.method,
          timeout: error.config.timeout,
        },
      });
    } else {
      // Something happened in setting up the request
      console.error('[API] Request setup error:', error.message);
    }
    return Promise.reject(error);
  }
);

// Extend AxiosRequestConfig to include headers
interface CustomAxiosRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
  headers?: {
    [key: string]: string;
  };
}

// Request interceptor for API calls
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await AsyncStorage.getItem('@auth_token');
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    } catch (error) {
      return Promise.reject(error);
    }
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response interceptor for API calls
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as CustomAxiosRequestConfig;

    // Handle 401 Unauthorized
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        // Clear auth data
        await AsyncStorage.removeItem('@auth_token');
        // You might want to redirect to login screen here
        // navigationRef.navigate('Auth');
      } catch (storageError) {
        console.error('Error clearing auth data:', storageError);
      }
    }
    
    // Handle other errors
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      console.error('API Error Response:', {
        status: error.response.status,
        data: error.response.data,
        headers: error.response.headers,
      });
    } else if (error.request) {
      // The request was made but no response was received
      console.error('API Error Request:', error.request);
    } else {
      // Something happened in setting up the request that triggered an Error
      console.error('API Error Message:', error.message);
    }
    
    return Promise.reject(error);
  }
);

// Helper function to handle API errors
const handleApiError = (error: unknown): Promise<never> => {
  if (axios.isAxiosError(error)) {
    const errorMessage = 
      (error.response?.data as { message?: string })?.message || 
      error.message || 
      'An error occurred';
    return Promise.reject(new Error(errorMessage));
  }
  
  if (error instanceof Error) {
    return Promise.reject(error);
  }
  
  return Promise.reject(new Error('An unknown error occurred'));
};

// Types for auth API
type RegisterData = {
  username: string;
  email: string;
  password: string;
};

type LoginData = {
  email: string;
  password: string;
};

type UserData = {
  id: string;
  _id: string;
  username: string;
  email: string;
  isOnline: boolean;
  lastSeen?: string;
  conversationId?: string;
  lastMessage?: {
    _id: string;
    content: string;
    sender: string;
    read: boolean;
    createdAt: string;
  };
  updatedAt?: string;
};

// Auth API
export const authApi = {
  register: async (data: RegisterData): Promise<{ user: UserData; token: string }> => {
    try {
      const response = await api.post<{ user: UserData; token: string }>(
        ENDPOINTS.AUTH.REGISTER, 
        data
      );
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  login: async (data: LoginData): Promise<{ user: UserData; token: string }> => {
    try {
      const response = await api.post<{ user: UserData; token: string }>(
        ENDPOINTS.AUTH.LOGIN, 
        data
      );
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  getMe: async (): Promise<UserData> => {
    try {
      const response = await api.get<UserData>(ENDPOINTS.AUTH.ME);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },
};

// Users API
type UserStatus = {
  isOnline: boolean;
  lastSeen?: string;
};

type UserListResponse = {
  users: UserData[];
  total: number;
};

export const usersApi = {
  getUsers: async (): Promise<UserListResponse> => {
    try {
      const response = await api.get<{ data: UserData[], count: number, success: boolean }>(ENDPOINTS.USERS.BASE);
      console.log('Users API response:', response.data);
      
      // Make sure we have a valid response with data
      if (!response.data || !response.data.data || !Array.isArray(response.data.data)) {
        console.warn('Invalid users response format:', response.data);
        return { users: [], total: 0 };
      }
      
      return {
        users: response.data.data,
        total: response.data.count || response.data.data.length
      };
    } catch (error) {
      console.error('Error in getUsers:', error);
      return handleApiError(error);
    }
  },
  
  updateStatus: async (isOnline: boolean): Promise<UserStatus> => {
    try {
      const response = await api.put<UserStatus>(
        ENDPOINTS.USERS.STATUS, 
        { isOnline, lastSeen: isOnline ? undefined : new Date().toISOString() }
      );
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },
};

// Conversations API
export type Conversation = {
  id: string;
  participants: Array<{
    _id: string;
    username: string;
    email: string;
    isOnline: boolean;
    lastSeen?: string;
  }>;
  lastMessage?: {
    _id: string;
    content: string;
    sender: string;
    read: boolean;
    createdAt: string;
  };
  unreadCount: number;
  updatedAt: string;
};

type ConversationListResponse = {
  conversations: Conversation[];
  total: number;
};

export const conversationsApi = {
  getConversations: async (): Promise<ConversationListResponse> => {
    try {
      // Get users from the users endpoint
      const response = await usersApi.getUsers();
      
      // Make sure we have users and the users array exists
      if (!response || !response.users || !Array.isArray(response.users)) {
        console.warn('No users found or invalid response format:', response);
        return { conversations: [], total: 0 };
      }
      
      // Map users to conversation format
      const conversations = (response.users || [])
        .filter(user => user && (user.conversationId || user._id))
        .map(user => {
          // Create a basic conversation from user data
          return {
            id: user.conversationId || user._id || '',
            participants: [{
              _id: user._id || '',
              username: user.username || 'Unknown User',
              email: user.email || '',
              isOnline: user.isOnline || false,
              lastSeen: user.lastSeen
            }],
            lastMessage: user.lastMessage ? {
              _id: user.lastMessage._id || '',
              content: user.lastMessage.content || 'No messages yet',
              sender: user.lastMessage.sender || '',
              read: user.lastMessage.read || false,
              createdAt: user.lastMessage.createdAt || new Date().toISOString()
            } : {
              _id: 'dummy-message-id',
              content: 'Start a new conversation',
              sender: '',
              read: true,
              createdAt: new Date().toISOString()
            },
            unreadCount: 0,
            updatedAt: user.updatedAt || new Date().toISOString()
          };
        });
      
      console.log('Fetched conversations:', conversations);
      return { 
        conversations: conversations || [],
        total: conversations ? conversations.length : 0
      };
    } catch (error) {
      console.error('Error fetching conversations:', error);
      return { conversations: [], total: 0 };
    }
  },
  getConversation: async (conversationId: string): Promise<Conversation> => {
    try {
      // Get messages for the conversation and construct the conversation object
      const response = await messagesApi.getMessages(conversationId, { limit: 1 });
      
      if (response.messages.length === 0) {
        throw new Error('No messages found for this conversation');
      }
      
      const lastMessage = response.messages[0];
      
      // This is a simplified version - in a real app, you'd want to fetch the full conversation details
      return {
        id: conversationId,
        participants: [], // You'll need to fetch participants from the backend
        lastMessage: {
          _id: lastMessage.id,
          content: lastMessage.content,
          sender: lastMessage.senderId,
          read: lastMessage.isRead,
          createdAt: lastMessage.createdAt
        },
        unreadCount: 0,
        updatedAt: lastMessage.updatedAt
      };
    } catch (error) {
      console.error(`Error fetching conversation ${conversationId}:`, error);
      throw error;
    }
  },
};

// ... (rest of the code remains the same)
type Message = {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  conversationId: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
};

type MessageListResponse = {
  messages: Message[];
  total: number;
  hasMore: boolean;
};

type SendMessageData = {
  content: string;
  receiverId: string;
  conversationId?: string;
};

type MarkAsReadResponse = {
  success: boolean;
  updatedCount: number;
};

export const messagesApi = {
  getMessages: async (
    conversationId: string, 
    params?: { page?: number; limit?: number; receiverId?: string }
  ): Promise<MessageListResponse> => {
    try {
      // If it's a direct message (no conversationId but has receiverId)
      if (conversationId.startsWith('user/') && !conversationId.includes('undefined')) {
        const receiverId = conversationId.replace('user/', '');
        // First, find or create a conversation with this user
        const conversationResponse = await api.post<{conversation: {_id: string}}>(
          '/conversations',
          { participantId: receiverId }
        );
        
        // Then get messages for this conversation
        const response = await api.get<MessageListResponse>(
          `/messages/${conversationResponse.data.conversation._id}`,
          { params: { ...params, limit: 50 } } // Default to 50 messages
        );
        return response.data;
      }
      
      // If it's an existing conversation
      const response = await api.get<MessageListResponse>(
        `/messages/${conversationId}`,
        { params: { ...params, limit: 50 } } // Default to 50 messages
      );
      return response.data;
    } catch (error) {
      console.error('Error in getMessages:', error);
      return handleApiError(error);
    }
  },
  
  sendMessage: async (data: SendMessageData): Promise<Message> => {
    try {
      const payload = {
        content: data.content,
        receiverId: data.receiverId,
        ...(data.conversationId && { conversationId: data.conversationId })
      };
      
      const response = await api.post<Message>(
        ENDPOINTS.MESSAGES.BASE, 
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      
      if (!response.data) {
        throw new Error('No data received from server');
      }
      
      return response.data;
    } catch (error) {
      console.error('Error in sendMessage:', error);
      return handleApiError(error);
    }
  },
  
  markAsRead: async (messageIds: string[]): Promise<MarkAsReadResponse> => {
    try {
      const response = await api.put<MarkAsReadResponse>(
        ENDPOINTS.MESSAGES.READ, 
        { messageIds }
      );
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },
};

export default api;
