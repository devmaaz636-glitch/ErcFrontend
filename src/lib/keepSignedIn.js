import AsyncStorage from '@react-native-async-storage/async-storage';

// "Remember me": whether the login should survive closing the app.
const KEY = '@erc/keep-signed-in';

export const setKeepSignedIn = (keep) => AsyncStorage.setItem(KEY, keep ? '1' : '0').catch(() => {});

export const clearKeepSignedIn = () => AsyncStorage.removeItem(KEY).catch(() => {});

export async function shouldKeepSignedIn() {
  try {
    return (await AsyncStorage.getItem(KEY)) === '1';
  } catch {
    return false;
  }
}
