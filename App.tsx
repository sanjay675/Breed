import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  type Theme,
} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import React, {useMemo} from 'react';
import {StatusBar, useColorScheme} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {FeatureErrorBoundary} from './src/components/FeatureErrorBoundary';
import {BreedDetailsScreen} from './src/screens/BreedDetailsScreen';
import {BreedListScreen} from './src/screens/BreedListScreen';
import {BreedProvider} from './src/state/BreedProvider';
import {useAppTheme} from './src/ui/theme';
import type {RootStackParamList} from './src/navigation/types';

const Stack = createNativeStackNavigator<RootStackParamList>();

function AppNavigation(): React.JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';
  const theme = useAppTheme();
  const navigationTheme = useMemo<Theme>(() => {
    const baseTheme = isDarkMode ? DarkTheme : DefaultTheme;
    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        background: theme.background,
        border: theme.border,
        card: theme.background,
        notification: theme.accent,
        primary: theme.primary,
        text: theme.text,
      },
    };
  }, [isDarkMode, theme]);

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        screenOptions={{
          animation: 'slide_from_right',
          contentStyle: {backgroundColor: theme.background},
          headerShown: false,
        }}
      >
        <Stack.Screen name="Browse">
          {props => (
            <FeatureErrorBoundary featureName="breed explorer">
              <BreedListScreen navigation={props.navigation} />
            </FeatureErrorBoundary>
          )}
        </Stack.Screen>
        <Stack.Screen name="BreedDetails">
          {props => (
            <FeatureErrorBoundary featureName="breed details">
              <BreedDetailsScreen
                navigation={props.navigation}
                route={props.route}
              />
            </FeatureErrorBoundary>
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function App(): React.JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';
  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <BreedProvider>
        <AppNavigation />
      </BreedProvider>
    </SafeAreaProvider>
  );
}

export default App;
