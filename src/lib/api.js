import axios from 'axios';
import Constants from 'expo-constants';
import { signOut } from 'firebase/auth';
import { auth } from './firebase';
import { clearKeepSignedIn } from './keepSignedIn';
import { resetToSignIn } from './navigationRef';

function apiBaseUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    Constants.manifest?.debuggerHost ||
    '';
  const host = String(hostUri).split(':')[0];
  if (host && host !== 'localhost' && !host.includes('exp.direct')) {
    return `http://${host}:4000`;
  }

  return 'http://localhost:4000';
}

export const api = axios.create({
  baseURL: apiBaseUrl(),
  timeout: 15000,
});

let endingSession = false;

async function endSession() {
  if (endingSession) return;
  endingSession = true;
  try {
    await clearKeepSignedIn();
    await signOut(auth).catch(() => {});
    resetToSignIn({ sessionEnded: true });
  } finally {
    setTimeout(() => {
      endingSession = false;
    }, 2000);
  }
}

// A 401 on a signed-in request means the token expired or the account was disabled,
// removed or signed out everywhere. Try one fresh token; if that fails, return to sign-in.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config;
    const sentToken = Boolean(config?.headers?.Authorization || config?.headers?.get?.('Authorization'));
    if (error?.response?.status !== 401 || !sentToken || !auth.currentUser || config?._retried) {
      if (error?.response?.status === 401 && sentToken && config?._retried) await endSession();
      return Promise.reject(error);
    }
    try {
      const fresh = await auth.currentUser.getIdToken(true);
      config._retried = true;
      config.headers.Authorization = `Bearer ${fresh}`;
      return await api.request(config);
    } catch (retryError) {
      if (retryError?.response?.status !== 401 && retryError?.response) return Promise.reject(retryError);
      if (retryError?.code?.startsWith?.('auth/') || retryError?.response?.status === 401) await endSession();
      return Promise.reject(retryError?.response ? retryError : error);
    }
  }
);
