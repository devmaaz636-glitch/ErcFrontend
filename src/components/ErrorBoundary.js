import React from 'react';
import { Pressable, Text, View } from 'react-native';

/** Shows a calm "try again" screen instead of a blank one when a screen crashes. */
export default class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    // No personal data is logged: only the technical message.
    console.error('[app] screen crashed:', error?.message);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#fff' }}>
        <Text style={{ fontSize: 20, fontWeight: '700', marginBottom: 8, color: '#111' }}>Something went wrong</Text>
        <Text style={{ fontSize: 15, textAlign: 'center', marginBottom: 20, color: '#555' }}>
          Please try again. If this keeps happening, close and reopen the app.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => this.setState({ failed: false })}
          style={{ backgroundColor: '#111', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 }}
        >
          <Text style={{ color: '#fff', fontWeight: '700' }}>Try again</Text>
        </Pressable>
      </View>
    );
  }
}
