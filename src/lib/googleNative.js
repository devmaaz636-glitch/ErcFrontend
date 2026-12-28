import { Platform } from 'react-native';

/**
 * Native Google Sign-In for phones (development / store builds only).
 * The library is loaded lazily and defensively: Expo Go and the web build do not
 * contain it, and the app must still start there.
 *
 * Needs EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: the "Web client ID" of the Firebase project
 * (Firebase console > Authentication > Sign-in method > Google > Web SDK configuration).
 */
export const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';

let module_ = null;
let tried = false;

function load() {
  if (tried) return module_;
  tried = true;
  if (Platform.OS === 'web' || !GOOGLE_WEB_CLIENT_ID) return null;
  try {
    // eslint-disable-next-line global-require
    const lib = require('@react-native-google-signin/google-signin');
    lib.GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
    module_ = lib;
  } catch {
    module_ = null; // Expo Go: the native module is not there
  }
  return module_;
}

export function nativeGoogleAvailable() {
  return Boolean(load());
}

/** Opens the Google account picker and returns the Google ID token. */
export async function getNativeGoogleIdToken() {
  const lib = load();
  if (!lib) {
    throw Object.assign(
      new Error('Google sign-in needs the installed app build. It is not available in Expo Go.'),
      { code: 'auth/google-native-unavailable' }
    );
  }
  const { GoogleSignin, statusCodes } = lib;
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (response?.type !== 'success') {
      throw Object.assign(new Error('Cancelled.'), { code: 'auth/user-cancelled' });
    }
    const idToken = response.data?.idToken || (await GoogleSignin.getTokens()).idToken;
    if (!idToken) {
      throw Object.assign(new Error('Google did not return a sign-in token.'), { code: 'auth/google-no-token' });
    }
    return idToken;
  } catch (error) {
    if (error?.code === statusCodes.SIGN_IN_CANCELLED) {
      throw Object.assign(error, { code: 'auth/user-cancelled' });
    }
    throw error;
  }
}

/** Forget the chosen Google account so the next sign-in shows the picker again. */
export async function signOutNativeGoogle() {
  try {
    const lib = load();
    if (lib) await lib.GoogleSignin.signOut();
  } catch {
    /* nothing to sign out */
  }
}
