import { MD3LightTheme, MD3DarkTheme, adaptNavigationTheme } from 'react-native-paper';
import { DefaultTheme as NavigationDefaultTheme, DarkTheme as NavigationDarkTheme } from '@react-navigation/native';

type CustomColors = {
  primaryDark: string;
  primaryLight: string;
  secondary: string;
  success: string;
  warning: string;
  info: string;
  divider: string;
  online: string;
  offline: string;
  away: string;
  messageIncoming: string;
  messageOutgoing: string;
  messageText: string;
  messageTime: string;
  inputBackground: string;
  inputText: string;
  inputPlaceholder: string;
};

type CustomTheme = {
  colors: typeof MD3LightTheme.colors & CustomColors;
  spacing: {
    xs: number;
    s: number;
    m: number;
    l: number;
    xl: number;
  };
  roundness: number;
};

const { LightTheme: LightNavTheme, DarkTheme: DarkNavTheme } = adaptNavigationTheme({
  reactNavigationLight: NavigationDefaultTheme,
  reactNavigationDark: NavigationDarkTheme,
});

const baseSpacing = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
};

const baseRoundness = 8;

export const lightTheme: CustomTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    ...LightNavTheme.colors,
    primaryDark: '#3700b3',
    primaryLight: '#bb86fc',
    secondary: '#03dac6',
    success: '#4caf50',
    warning: '#ff9800',
    info: '#2196f3',
    divider: 'rgba(0, 0, 0, 0.12)',
    online: '#4caf50',
    offline: '#9e9e9e',
    away: '#ff9800',
    messageIncoming: '#f5f5f5',
    messageOutgoing: '#e3f2fd',
    messageText: '#000000',
    messageTime: '#757575',
    inputBackground: '#f5f5f5',
    inputText: '#000000',
    inputPlaceholder: '#9e9e9e',
  },
  spacing: baseSpacing,
  roundness: baseRoundness,
};

export const darkTheme: CustomTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    ...DarkNavTheme.colors,
    primary: '#BB86FC',
    primaryDark: '#3700B3',
    primaryLight: '#9A67EA',
    secondary: '#03DAC6',
    success: '#4CAF50',
    warning: '#FFA726',
    info: '#29B6F6',
    divider: 'rgba(255, 255, 255, 0.12)',
    online: '#69F0AE',
    offline: '#9e9e9e',
    away: '#FFD54F',
    messageIncoming: '#2d2d2d',
    messageOutgoing: '#0d47a1',
    messageText: '#ffffff',
    messageTime: '#bdbdbd',
    inputBackground: '#2d2d2d',
    inputText: '#ffffff',
    inputPlaceholder: '#9e9e9e',
  },
  spacing: baseSpacing,
  roundness: baseRoundness,
};

declare global {
  namespace ReactNativePaper {
    interface ThemeColors extends CustomColors {}
  }
}

export type AppTheme = typeof lightTheme;
