import {useColorScheme} from 'react-native';

export interface AppTheme {
  background: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  muted: string;
  border: string;
  primary: string;
  primaryText: string;
  accent: string;
  warning: string;
  warningSurface: string;
  positive: string;
}

const lightTheme: AppTheme = {
  background: '#F6F5EF',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF0E8',
  text: '#1C2A22',
  muted: '#667269',
  border: '#DDE2D9',
  primary: '#27664B',
  primaryText: '#FFFFFF',
  accent: '#DDF0B8',
  warning: '#80551C',
  warningSurface: '#FFF1D6',
  positive: '#2F7555',
};

const darkTheme: AppTheme = {
  background: '#111A15',
  surface: '#1B2820',
  surfaceMuted: '#24352A',
  text: '#EFF5EF',
  muted: '#A8B6AA',
  border: '#34463A',
  primary: '#9AD2A8',
  primaryText: '#14231A',
  accent: '#304A32',
  warning: '#F4CB87',
  warningSurface: '#3D321F',
  positive: '#A4D8AE',
};

export function useAppTheme(): AppTheme {
  return useColorScheme() === 'dark' ? darkTheme : lightTheme;
}
