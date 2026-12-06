module.exports = {
  preset: '@react-native/jest-preset',
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-fs|react-native-safe-area-context|react-native-screens|@react-native-async-storage|standard-navigation|use-latest-callback)/)',
  ],
};
