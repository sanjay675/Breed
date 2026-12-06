import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {Text} from 'react-native';
import App from '../App';

jest.mock('@react-navigation/native', () => {
  const baseTheme = {
    dark: false,
    colors: {
      primary: '',
      background: '',
      card: '',
      text: '',
      border: '',
      notification: '',
    },
  };
  return {
    DarkTheme: {...baseTheme, dark: true},
    DefaultTheme: baseTheme,
    NavigationContainer: ({children}: React.PropsWithChildren) => children,
  };
});

jest.mock('@react-navigation/native-stack', () => {
  const ReactActual = jest.requireActual<typeof import('react')>('react');
  return {
    createNativeStackNavigator: () => ({
      Navigator: ({children}: React.PropsWithChildren) =>
        ReactActual.Children.toArray(children)[0] ?? null,
      Screen: ({
        children,
        name,
      }: {
        children:
          | React.ReactNode
          | ((props: {
              navigation: {navigate: jest.Mock; goBack: jest.Mock};
              route: {params?: {breedId: string}};
            }) => React.ReactNode);
        name: string;
      }) =>
        typeof children === 'function'
          ? children({
              navigation: {navigate: jest.fn(), goBack: jest.fn()},
              route: {
                params: name === 'BreedDetails' ? {breedId: 'test'} : undefined,
              },
            })
          : children,
    }),
  };
});

jest.mock('react-native-safe-area-context', () => {
  const ReactActual = jest.requireActual<typeof import('react')>('react');
  return {
    SafeAreaProvider: ({children}: React.PropsWithChildren) =>
      ReactActual.createElement(ReactActual.Fragment, null, children),
  };
});

jest.mock('../src/state/BreedProvider', () => {
  const ReactActual = jest.requireActual<typeof import('react')>('react');
  return {
    BreedProvider: ({children}: React.PropsWithChildren) =>
      ReactActual.createElement(ReactActual.Fragment, null, children),
  };
});

jest.mock('../src/screens/BreedListScreen', () => {
  const ReactActual = jest.requireActual<typeof import('react')>('react');
  const ReactNative =
    jest.requireActual<typeof import('react-native')>('react-native');
  return {
    BreedListScreen: () =>
      ReactActual.createElement(ReactNative.Text, null, 'Breed explorer'),
  };
});

jest.mock('../src/screens/BreedDetailsScreen', () => ({
  BreedDetailsScreen: () => null,
}));

test('renders the breed explorer entry screen', async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<App />);
  });
  expect(renderer?.root.findByType(Text).props.children).toBe('Breed explorer');
});
