import React, {Component, type ErrorInfo, type ReactNode} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useAppTheme} from '../ui/theme';

interface Props {
  children: ReactNode;
  featureName: string;
}

interface State {
  hasError: boolean;
}

export class FeatureErrorBoundary extends Component<Props, State> {
  state: State = {hasError: false};

  static getDerivedStateFromError(): State {
    return {hasError: true};
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`The ${this.props.featureName} screen failed.`, error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <FeatureErrorFallback
          onRetry={() => this.setState({hasError: false})}
        />
      );
    }
    return this.props.children;
  }
}

function FeatureErrorFallback({
  onRetry,
}: {
  onRetry: () => void;
}): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View style={[styles.container, {backgroundColor: theme.background}]}>
      <Text style={[styles.title, {color: theme.text}]}>
        This screen hit a snag.
      </Text>
      <Text style={[styles.message, {color: theme.muted}]}>
        Your saved breed data is safe. Try opening the screen again.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={onRetry}
        style={[styles.button, {backgroundColor: theme.primary}]}
      >
        <Text style={[styles.buttonText, {color: theme.primaryText}]}>
          Try again
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    marginTop: 9,
    textAlign: 'center',
  },
  button: {
    borderRadius: 14,
    marginTop: 20,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
