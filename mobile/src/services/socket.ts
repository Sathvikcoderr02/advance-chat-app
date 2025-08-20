import { io, Socket } from 'socket.io-client';
import { SOCKET_URL, SOCKET_EVENTS } from '@/constants/config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import sagaEffects from 'redux-saga/effects';

// Debug logging
console.log('[Socket] Initializing with SOCKET_URL:', SOCKET_URL);

// Custom event channel implementation for redux-saga v1.x
type Channel<T> = {
  take(cb: (message: T) => void): void;
  close(): void;
};

function createEventChannel<T>(subscribe: (emit: (input: T) => void) => () => void): Channel<T> {
  let unsubscribe: (() => void) | null = null;
  const listeners: ((message: T) => void)[] = [];
  let isClosed = false;

  const channel: Channel<T> = {
    take(cb: (message: T) => void) {
      if (isClosed) return;
      listeners.push(cb);
    },
    close() {
      if (isClosed) return;
      isClosed = true;
      if (unsubscribe) {
        unsubscribe();
      }
      listeners.length = 0;
    },
  };

  const emit = (message: T) => {
    if (isClosed) return;
    const safeListeners = listeners.slice();
    for (const listener of safeListeners) {
      try {
        listener(message);
      } catch (err) {
        console.error('Channel listener error:', err);
      }
    }
  };

  // Start the subscription
  unsubscribe = subscribe(emit);

  return channel;
}

// Declare __DEV__ for TypeScript
declare const __DEV__: boolean;

// Types
type MessageData = {
  id: string;
  content: string;
  sender: {
    id: string;
    username: string;
  };
  receiver: {
    id: string;
    username: string;
  };
  isRead: boolean;
  createdAt: string;
  conversationId?: string;
};

type TypingData = {
  conversationId: string;
  userId: string;
  username: string;
};

type UserStatusData = {
  userId: string;
  isOnline: boolean;
  lastSeen?: string;
};

type MessageReadData = {
  messageIds: string[];
  conversationId: string;
  readerId: string;
};

// Get the appropriate socket URL based on the platform and environment
const getSocketUrl = () => {
  // In development, use the configured SOCKET_URL
  if (__DEV__) {
    let url = SOCKET_URL;
    
    // Handle Android emulator specifically
    if (Platform.OS === 'android' && (url.includes('localhost') || url.includes('127.0.0.1'))) {
      // For Android emulator, replace localhost with 10.0.2.2
      url = url.replace(/(https?:\/\/)(localhost|127\.0\.0\.1)(:\d+)?/, '$110.0.2.2$3');
      console.log(`[Socket] Android emulator detected, using URL: ${url}`);
    }
    
    return url;
  }
  
  // In production, use the production URL
  return SOCKET_URL;
};

class SocketService {
  private socket: Socket | null = null;
  private listeners: Record<string, ((data: any) => void)[]> = {};
  private isInitialized = false;
  private connectionPromise: Promise<void> | null = null;

  // Singleton pattern
  private static instance: SocketService;

  private constructor() {}

  public static getInstance(): SocketService {
    if (!SocketService.instance) {
      SocketService.instance = new SocketService();
    }
    return SocketService.instance;
  }

  // Initialize socket connection
  public async initialize(): Promise<void> {
    if (this.isInitialized && this.socket?.connected) {
      console.log('[Socket] Already initialized and connected');
      return Promise.resolve();
    }

    if (this.connectionPromise) {
      console.log('[Socket] Connection already in progress');
      return this.connectionPromise;
    }

    console.log('[Socket] Initializing socket connection...');
    
    this.connectionPromise = new Promise<void>(async (resolve, reject) => {
      try {
        const token = await AsyncStorage.getItem('@auth_token');
        if (!token) {
          const error = new Error('No authentication token found');
          console.error('[Socket]', error.message);
          reject(error);
          return;
        }

        const socketUrl = getSocketUrl();
        console.log(`[Socket] Connecting to ${socketUrl}`);

        // Disconnect existing socket if any
        if (this.socket) {
          console.log('[Socket] Disconnecting existing socket');
          this.socket.disconnect();
          this.socket = null;
        }

        // Create new socket connection
        this.socket = io(socketUrl, {
          transports: ['websocket', 'polling'], // Try both transports
          autoConnect: false,
          reconnection: true,
          reconnectionAttempts: 5,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          timeout: 20000,
          forceNew: true,
          query: { token },
          withCredentials: false,
          extraHeaders: {
            'Access-Control-Allow-Origin': '*',
          },
        });

        // Set up event listeners
        this.setupDefaultListeners();

        // Connection success handler
        const onConnect = () => {
          console.log('[Socket] Connected successfully');
          this.isInitialized = true;
          this.socket?.off('connect', onConnect);
          resolve();
        };

        // Connection error handler
        const onConnectError = (error: Error) => {
          console.error('[Socket] Connection error:', error);
          this.socket?.off('connect_error', onConnectError);
          reject(error);
        };

        // Set up one-time event listeners
        this.socket.once('connect', onConnect);
        this.socket.once('connect_error', onConnectError);

        // General error handler
        this.socket.on('error', (error) => {
          console.error('[Socket] General error:', error);
        });

        // Connect the socket
        console.log('[Socket] Attempting to connect...');
        this.socket.connect();

        // Set a timeout for the connection attempt
        const timeout = setTimeout(() => {
          if (!this.socket?.connected) {
            const error = new Error('Connection timeout');
            console.error('[Socket]', error.message);
            this.socket?.disconnect();
            reject(error);
          }
        }, 10000); // 10 second timeout

        // Clean up timeout on success or failure
        this.socket.once('connect', () => clearTimeout(timeout));
        this.socket.once('connect_error', () => clearTimeout(timeout));

      } catch (error) {
        console.error('[Socket] Initialization error:', error);
        this.connectionPromise = null;
        reject(error);
      }
    });

    // Clean up the connection promise when done
    this.connectionPromise
      .then(() => {
        this.connectionPromise = null;
      })
      .catch(() => {
        this.connectionPromise = null;
      });

    return this.connectionPromise;
  }

  // Set up default socket event listeners
  private setupDefaultListeners(): void {
    if (!this.socket) return;

    // Handle incoming messages
    this.socket.on(SOCKET_EVENTS.MESSAGE_NEW, (data: MessageData) => {
      this.emit(SOCKET_EVENTS.MESSAGE_NEW, data);
    });

    // Handle typing indicators
    this.socket.on(SOCKET_EVENTS.TYPING_STARTED, (data: TypingData) => {
      this.emit(SOCKET_EVENTS.TYPING_STARTED, data);
    });

    this.socket.on(SOCKET_EVENTS.TYPING_STOPPED, (data: TypingData) => {
      this.emit(SOCKET_EVENTS.TYPING_STOPPED, data);
    });

    // Handle user status updates
    this.socket.on(SOCKET_EVENTS.USER_STATUS, (data: UserStatusData) => {
      this.emit(SOCKET_EVENTS.USER_STATUS, data);
    });

    // Handle message read receipts
    this.socket.on(SOCKET_EVENTS.MESSAGES_READ, (data: MessageReadData) => {
      this.emit(SOCKET_EVENTS.MESSAGES_READ, data);
    });
  }

  // Authenticate with the server
  private authenticate(token: string): void {
    if (!this.socket) return;
    this.socket.emit(SOCKET_EVENTS.AUTHENTICATE, { token });
  }

  // Add event listener
  public on<T = any>(event: string, callback: (data: T) => void): () => void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }

    this.listeners[event].push(callback);

    // Return unsubscribe function
    return () => {
      this.off(event, callback);
    };
  }

  // Remove event listener
  public off(event: string, callback: (data: any) => void): void {
    if (!this.listeners[event]) return;

    const index = this.listeners[event].indexOf(callback);
    if (index !== -1) {
      this.listeners[event].splice(index, 1);
    }
  }

  // Emit event to listeners
  private emit(event: string, data: any): void {
    if (!this.listeners[event]) return;

    for (const callback of this.listeners[event]) {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in ${event} listener:`, error);
      }
    }
  }

  // Send a message
  public sendMessage(data: {
    content: string;
    receiverId: string;
    conversationId?: string;
  }): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.socket || !this.isInitialized) {
        reject(new Error('Socket not connected'));
        return;
      }

      this.socket.emit(SOCKET_EVENTS.MESSAGE_SEND, data, (response: { success: boolean; error?: string }) => {
        if (response.success) {
          resolve();
        } else {
          reject(new Error(response.error || 'Failed to send message'));
        }
      });
    });
  }

  // Start typing indicator
  public startTyping(conversationId: string, userId: string): void {
    if (!this.socket || !this.isInitialized) return;
    this.socket.emit(SOCKET_EVENTS.TYPING_START, { conversationId, userId });
  }

  // Stop typing indicator
  public stopTyping(conversationId: string, userId: string): void {
    if (!this.socket || !this.isInitialized) return;
    this.socket.emit(SOCKET_EVENTS.TYPING_STOP, { conversationId, userId });
  }

  // Mark messages as read
  public markMessagesAsRead(messageIds: string[], conversationId: string): void {
    if (!this.socket || !this.isInitialized) return;
    this.socket.emit(SOCKET_EVENTS.MESSAGE_READ, { messageIds, conversationId, readerId: this.socket.id });
  }

  // Update user online status
  public updateOnlineStatus(isOnline: boolean): void {
    if (!this.socket || !this.isInitialized) return;
    this.socket.emit('user:status', { isOnline });
  }

  /**
   * Disconnect the socket and clean up resources
   */
  public disconnect(): void {
    try {
      if (this.socket) {
        this.socket.disconnect();
        this.socket = null;
        this.isInitialized = false;
        this.connectionPromise = null;
        this.listeners = {}; // Clear all listeners
      }
    } catch (error) {
      console.error('Error disconnecting socket:', error);
      // Even if there's an error, we should still clean up
      this.socket = null;
      this.isInitialized = false;
      this.connectionPromise = null;
      this.listeners = {};
    }
  }

  // Check if socket is connected
  public isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // Create a custom event channel for Redux Saga
  public createSocketChannel(): Channel<{ type: string; payload: unknown }> {
    return createEventChannel((emit) => {
      if (!this.socket || !this.socket.connected) {
        const error = new Error('Socket not initialized or not connected');
        console.error(error);
        throw error;
      }

      type EventHandler = (data: unknown) => void;
      type EventHandlers = Record<string, EventHandler>;

      const eventHandlers: EventHandlers = {
        [SOCKET_EVENTS.MESSAGE_NEW]: (data: unknown) => {
          const message = data as MessageData;
          emit({ type: SOCKET_EVENTS.MESSAGE_NEW, payload: message });
        },
        [SOCKET_EVENTS.TYPING_STARTED]: (data: unknown) => {
          const typingData = data as TypingData;
          emit({ type: SOCKET_EVENTS.TYPING_STARTED, payload: typingData });
        },
        [SOCKET_EVENTS.TYPING_STOPPED]: (data: unknown) => {
          const typingData = data as TypingData;
          emit({ type: SOCKET_EVENTS.TYPING_STOPPED, payload: typingData });
        },
        [SOCKET_EVENTS.MESSAGES_READ]: (data: unknown) => {
          const readData = data as MessageReadData;
          emit({ type: SOCKET_EVENTS.MESSAGES_READ, payload: readData });
        },
        [SOCKET_EVENTS.USER_STATUS]: (data: unknown) => {
          const statusData = data as UserStatusData;
          emit({ type: SOCKET_EVENTS.USER_STATUS, payload: statusData });
        },
        [SOCKET_EVENTS.CONVERSATION_UPDATED]: (data: unknown) => {
          emit({ type: SOCKET_EVENTS.CONVERSATION_UPDATED, payload: data });
        },
      };

      try {
        // Set up event listeners
        Object.entries(eventHandlers).forEach(([event, handler]) => {
          this.socket?.on(event, handler);
        });
      } catch (error) {
        console.error('Error setting up socket event listeners:', error);
        throw error;
      }

      // Return cleanup function
      return () => {
        try {
          Object.entries(eventHandlers).forEach(([event, handler]) => {
            this.socket?.off(event, handler);
          });
        } catch (error) {
          console.error('Error cleaning up socket event listeners:', error);
        }
      };
    });
  }

  // Get the socket instance (for direct access if needed)
  public getSocket(): Socket | null {
    return this.socket;
  }
}

export const socketService = SocketService.getInstance();
