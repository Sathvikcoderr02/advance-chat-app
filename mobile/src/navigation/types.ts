import { NativeStackScreenProps } from '@react-navigation/native-stack';

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Chat: { 
    conversationId?: string; 
    userId: string; 
    username: string; 
    isOnline?: boolean;
  };
  Profile: undefined;
  EditProfile: undefined;
  ChangePassword: undefined;
  Notifications: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  Conversations: undefined;
  Contacts: undefined;
  Profile: undefined;
};

// Screen props types
export type LoginScreenProps = NativeStackScreenProps<AuthStackParamList, 'Login'>;
export type RegisterScreenProps = NativeStackScreenProps<AuthStackParamList, 'Register'>;
export type ChatScreenProps = NativeStackScreenProps<RootStackParamList, 'Chat'>;
export type MainScreenProps = NativeStackScreenProps<RootStackParamList, 'Main'>;
export type ProfileScreenProps = NativeStackScreenProps<RootStackParamList, 'Profile'>;

// Re-export for convenience
export * from '@react-navigation/native';

// Extend the theme types to include our custom colors
declare module 'react-native-paper' {
  interface ThemeColors {
    // Add any custom colors that are not in the default theme
    online: string;
    offline: string;
    textSecondary: string;
  }
}
