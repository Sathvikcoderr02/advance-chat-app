import { DefaultTheme as NavigationDefaultTheme } from '@react-navigation/native';
import { MD3LightTheme, adaptNavigationTheme } from 'react-native-paper';

// Merge React Navigation and React Native Paper themes
const { LightTheme } = adaptNavigationTheme({
  reactNavigationLight: NavigationDefaultTheme,
});

// Define custom colors
const colors = {
  // Brand colors
  primary: '#6200ee',
  primaryDark: '#3700b3',
  primaryLight: '#bb86fc',
  secondary: '#03dac6',
  
  // Background and surface
  background: '#ffffff',
  surface: '#ffffff',
  
  // Status colors
  error: '#b00020',
  success: '#4caf50',
  warning: '#ff9800',
  info: '#2196f3',
  
  // Text colors
  text: '#000000',
  onBackground: '#000000',
  onSurface: '#000000',
  
  // UI colors
  disabled: '#9e9e9e',
  placeholder: '#9e9e9e',
  backdrop: 'rgba(0, 0, 0, 0.5)',
  notification: '#f50057',
  divider: 'rgba(0, 0, 0, 0.12)',
  
  // Status indicators
  online: '#4caf50',
  offline: '#9e9e9e',
  away: '#ff9800',
  
  // Message colors
  messageIncoming: '#f5f5f5',
  messageOutgoing: '#e3f2fd',
  messageText: '#000000',
  messageTime: '#757575',
  
  // Input colors
  inputBackground: '#f5f5f5',
  inputText: '#000000',
  inputPlaceholder: '#9e9e9e',
} as const;

// Extend the theme type to include custom colors
declare global {
  namespace ReactNativePaper {
    interface ThemeColors extends Record<keyof typeof colors, string> {}
  }
}

// Create theme by extending MD3LightTheme
const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    ...LightTheme.colors,
    ...colors,
  },
  // Add custom properties
  spacing: {
    xs: 4,
    s: 8,
    m: 16,
    l: 24,
    xl: 32,
  },
  borderRadius: {
    s: 4,
    m: 8,
    l: 16,
    xl: 24,
    round: 9999,
  },
  // Typography
  fontSizes: {
    xs: 12,
    s: 14,
    m: 16,
    l: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  fontWeights: {
    regular: '400' as const,
    medium: '500' as const,
    semiBold: '600' as const,
    bold: '700' as const,
  },
};

export default theme;
