import React, { createContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi, usersApi } from '../services/api';
import { socketService } from '../services/socket';

interface User {
  id: string;
  username: string;
  email: string;
  isOnline: boolean;
  lastSeen?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<{ user: User; token: string }>;
  logout: () => Promise<void>;
  updateUserStatus: (isOnline: boolean) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Check if user is logged in on app start
    const loadUser = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('@auth_token');
        if (storedToken) {
          const user = await authApi.getMe();
          setUser(user);
          setToken(storedToken);
          
          // Initialize socket connection
          try {
            await socketService.initialize();
            // Update user status to online
            await usersApi.updateStatus(true);
          } catch (socketError) {
            console.error('Socket initialization failed:', socketError);
          }
        }
      } catch (error) {
        console.error('Failed to load user', error);
        await AsyncStorage.removeItem('@auth_token');
      } finally {
        setIsLoading(false);
      }
    };

    loadUser();

    // Cleanup function
    return () => {
      const cleanup = async () => {
        if (user) {
          await usersApi.updateStatus(false);
          socketService.disconnect();
        }
      };
      cleanup();
    };
  }, []);

  const login = async (email: string, password: string) => {
    try {
      console.log('Attempting login with:', { email });
      const response = await authApi.login({ email, password });
      console.log('Login response:', response);
      
      // The API response is already the data we need (token and user)
      const { token, user } = response;
      
      if (!token || !user) {
        throw new Error('Invalid response from server: Missing token or user data');
      }
      
      console.log('Storing token and initializing socket...');
      // Store token and user data
      await AsyncStorage.setItem('@auth_token', token);
      
      try {
        // Initialize socket connection
        await socketService.initialize();
        
        // Update user status to online
        await usersApi.updateStatus(true);
        
        // Update state
        setUser(user);
        setToken(token);
        console.log('Login successful, user:', user.username);
      } catch (socketError) {
        console.error('Socket initialization failed, but login was successful:', socketError);
        // Still proceed with login even if socket fails
        setUser(user);
        setToken(token);
      }
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const register = async (username: string, email: string, password: string) => {
    try {
      const { token, user } = await authApi.register({ username, email, password });
      
      // Store token and user data
      await AsyncStorage.setItem('@auth_token', token);
      
      try {
        // Initialize socket connection
        await socketService.initialize();
        
        // Update user status to online
        await usersApi.updateStatus(true);
      } catch (socketError) {
        console.error('Socket initialization failed, but registration was successful:', socketError);
      }
      
      setUser(user);
      setToken(token);
      return { user, token };
    } catch (error) {
      console.error('Registration failed', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      // Update user status to offline
      if (user) {
        await usersApi.updateStatus(false);
      }
      
      // Disconnect socket
      socketService.disconnect();
      
      // Clear storage
      await AsyncStorage.removeItem('@auth_token');
      
      // Reset state
      setUser(null);
      setToken(null);
    } catch (error) {
      console.error('Logout failed', error);
      throw error;
    }
  };

  const updateUserStatus = async (isOnline: boolean) => {
    try {
      if (user) {
        await usersApi.updateStatus(isOnline);
        setUser(prev => prev ? { ...prev, isOnline } : null);
      }
    } catch (error) {
      console.error('Failed to update user status', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        updateUserStatus,
      }}
    >
      {!isLoading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
