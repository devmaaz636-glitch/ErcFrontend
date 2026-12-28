import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithCredential,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth';
import { api } from './api';
import { clearKeepSignedIn } from './keepSignedIn';
import { unregisterCurrentPushDevice } from './pushNotifications';
import { getNativeGoogleIdToken, nativeGoogleAvailable, signOutNativeGoogle } from './googleNative';
import { auth } from './firebase';
import {
  confirmNewPassword,
  requestResetCode,
  resetErrorMessage,
  verifyResetCode,
} from './passwordReset';

function isRateLimitedError(error) {
  return (
    error?.code === 'auth/too-many-requests' ||
    /too many attempts|too-many-requests/i.test(String(error?.message || ''))
  );
}

function isNetworkError(error) {
  return (
    error?.code === 'auth/network-request-failed' ||
    error?.code === 'ECONNABORTED' ||
    error?.code === 'ERR_NETWORK' ||
    !error?.response && Boolean(error?.request)
  );
}

/** Web uses the Google pop-up; phones use the native Google Sign-In (installed builds only, not Expo Go). */
export const GOOGLE_SIGN_IN_AVAILABLE = Platform.OS === 'web' || nativeGoogleAvailable();

export function signInWithEmail(email, password) {
  // The token issued by sign-in already carries the account's claims.
  return signInWithEmailAndPassword(auth, String(email || '').trim(), String(password || ''));
}

/**
 * Sign in (or register) with Google. First-time accounts are made patients by
 * the backend; existing roles are never changed.
 * Web uses a pop-up; phones use the native Google Sign-In library.
 */
export async function signInWithGoogle() {
  let result;
  if (Platform.OS === 'web') {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    result = await signInWithPopup(auth, provider);
  } else {
    // Native account picker, then hand the Google token to Firebase.
    const idToken = await getNativeGoogleIdToken();
    result = await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
  }

  const token = await result.user.getIdTokenResult(false);
  if (!token.claims?.role) {
    try {
      await api.post(
        '/api/auth/google/complete',
        {},
        { headers: { Authorization: `Bearer ${token.token}` } }
      );
      // Pick up the freshly assigned role claim.
      await result.user.getIdToken(true);
    } catch (error) {
      // Never stay signed in to an account that could not be given a role.
      await signOutNativeGoogle();
      await signOut(auth).catch(() => {});
      throw error;
    }
  }
  return result;
}

export function isGoogleCancelled(error) {
  return (
    error?.code === 'auth/popup-closed-by-user' ||
    error?.code === 'auth/cancelled-popup-request' ||
    error?.code === 'auth/user-cancelled'
  );
}

/**
 * Patient-only signup. The patient signs in from the Sign In screen after
 * account creation; incomplete profile routing is handled after authentication.
 */
export async function signUpPatient({ fullName, email, password, confirmPassword }) {
  const nextEmail = String(email || '').trim().toLowerCase();
  const nextPassword = String(password || '');
  const nextConfirm = String(confirmPassword || '');
  const name = String(fullName || '').trim();

  const { data } = await api.post('/api/auth/patient/signup', {
    fullName: name,
    email: nextEmail,
    password: nextPassword,
    confirmPassword: nextConfirm,
  });

  if (!data?.ok && !data?.uid) {
    throw Object.assign(new Error('Could not create account.'), { code: 'auth/signup-failed' });
  }

  return {
    profile: {
      uid: data.uid || null,
      email: data.email || nextEmail,
      name: data.name || name,
      role: 'patient',
    },
  };
}

export function requestPasswordReset(email) {
  return requestResetCode(email);
}

export function verifyPasswordResetCode(email, code) {
  return verifyResetCode(email, code);
}

export function saveNewPassword(_email, password, resetToken) {
  return confirmNewPassword(resetToken, password);
}

export async function signOutUser() {
  // Needs the still-valid session, so it goes first (and never for longer than 3 s).
  await Promise.race([unregisterCurrentPushDevice(), new Promise((resolve) => setTimeout(resolve, 3000))]);
  await clearKeepSignedIn();
  await signOutNativeGoogle();
  return signOut(auth);
}

export async function changePassword(currentPassword, newPassword) {
  const user = auth.currentUser;
  if (!user?.email) {
    throw new Error('You must be signed in to change your password.');
  }

  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
}

/** True when the signed-in account has a password (not Google only). */
export function usesPassword() {
  const providers = auth.currentUser?.providerData;
  return !providers?.length || providers.some((p) => p.providerId === 'password');
}

/**
 * Delete the signed-in patient's account. The person proves who they are again
 * first; the backend refuses an old sign-in.
 */
export async function deleteAccount(password) {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in again.');

  if (usesPassword()) {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  } else if (Platform.OS === 'web') {
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
  } else {
    throw new Error('Delete this Google account from the web version of the app.');
  }

  const token = await user.getIdToken(true);
  const { data } = await api.delete('/api/patient/account', {
    headers: { Authorization: `Bearer ${token}` },
    timeout: 60000,
  });

  // Nothing about this person stays on the phone.
  const keys = await AsyncStorage.getAllKeys().catch(() => []);
  const own = keys.filter((key) => key.includes(user.uid) || key === '@erc/remembered-email');
  await Promise.all(own.map((key) => AsyncStorage.removeItem(key).catch(() => {})));
  await signOutUser().catch(() => {});
  return data;
}

export function authErrorMessage(error) {
  const resetMessage = resetErrorMessage(error);

  if (error?.response?.data?.message || error?.response?.data?.error) {
    const apiMessage = error.response.data.message || error.response.data.error;
    if (error.response?.data?.error === 'INVALID_CREDENTIALS') {
      return 'Email or password is incorrect.';
    }
    if (error.response?.status === 401) {
      return 'Your session has ended. Please sign in again.';
    }
    return typeof apiMessage === 'string' ? apiMessage : resetMessage;
  }

  if (isNetworkError(error)) return 'Check your connection and try again.';
  if (isRateLimitedError(error)) return 'Too many attempts. Wait a minute, then try again.';

  switch (error?.code) {
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/missing-password':
      return 'Enter your password.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email or password is incorrect.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google window. Allow pop-ups and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'An account with this email already exists. Sign in with your password instead.';
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not enabled yet. Turn on the Google provider in Firebase Authentication.';
    case 'auth/unauthorized-domain':
      return 'This website address is not allowed for Google sign-in. Add it under Firebase Authentication > Settings > Authorized domains.';
    case 'auth/google-native-unavailable':
      return 'Google sign-in on phones needs a development build with Google Sign-In set up. Use email and password for now.';
    case 'EMAIL_STAFF':
      return 'This email is registered for staff access. Sign in with your password.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/weak-password':
      return 'Use at least 8 characters with a letter and a number.';
    case 'auth/requires-recent-login':
      return 'For your security, sign in again before changing your password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Sign in instead.';
    case 'auth/signup-failed':
      return 'Could not create your account. Please try again.';
    default:
      return resetMessage;
  }
}
