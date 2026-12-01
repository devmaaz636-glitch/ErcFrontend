import { Alert, Platform } from 'react-native';

/**
 * React Native's Alert does nothing on web, so confirmations (cancel an
 * appointment) and error messages silently vanished there. Map them to the
 * browser's own dialogs. Phones keep the native alert.
 */
if (Platform.OS === 'web') {
  Alert.alert = (title, message, buttons) => {
    const text = [title, message].filter(Boolean).join('\n\n');
    if (!buttons || buttons.length < 2) {
      window.alert(text);
      buttons?.[0]?.onPress?.();
      return;
    }
    const dismiss = buttons.find((button) => button.style === 'cancel') || buttons[0];
    const accept = buttons.find((button) => button !== dismiss);
    (window.confirm(text) ? accept : dismiss)?.onPress?.();
  };
}
