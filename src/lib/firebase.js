import { getApp, getApps, initializeApp } from 'firebase/app';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FirebaseAuth from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { createSecureStorage } from './secureStorage';

const firebaseConfig = {
  apiKey: 'AIzaSyDIdGSzIPL_j6iIxsYt9JV-2ZJMYqFaZ98',
  authDomain: 'enfield-royal-app.firebaseapp.com',
  projectId: 'enfield-royal-app',
  storageBucket: 'enfield-royal-app.firebasestorage.app',
  messagingSenderId: '813358301406',
  appId: '1:813358301406:web:d55b1a925e8d68b0ea824f',
  measurementId: 'G-ZEN8K5JJ71',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

const {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  getAuth,
  inMemoryPersistence,
  initializeAuth,
} = FirebaseAuth;

function nativePersistence() {
  // Only present in Firebase's React Native build. The login is kept in secure storage.
  return typeof FirebaseAuth.getReactNativePersistence === 'function'
    ? FirebaseAuth.getReactNativePersistence(createSecureStorage(SecureStore, AsyncStorage))
    : inMemoryPersistence;
}

function createAuth() {
  try {
    // initializeAuth adds no popup support by itself; without the resolver the
    // web Google sign-in fails with auth/argument-error.
    return initializeAuth(
      app,
      Platform.OS === 'web'
        ? {
            persistence: browserLocalPersistence,
            popupRedirectResolver: browserPopupRedirectResolver,
          }
        : { persistence: nativePersistence() }
    );
  } catch {
    return getAuth(app);
  }
}

// The project's Firestore database is named "default" (not the standard "(default)").
const FIRESTORE_DATABASE_ID = 'default';

function createFirestore() {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
      },
      FIRESTORE_DATABASE_ID
    );
  } catch {
    return getFirestore(app, FIRESTORE_DATABASE_ID);
  }
}

export const auth = createAuth();
export const db = createFirestore();
export { app };
