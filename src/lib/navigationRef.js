import { createNavigationContainerRef } from '@react-navigation/native';

/** Lets non-screen code (such as the API client) move the app between screens. */
export const navigationRef = createNavigationContainerRef();

export function resetToSignIn(params = {}) {
  if (navigationRef.isReady()) {
    navigationRef.reset({ index: 0, routes: [{ name: 'SignIn', params }] });
  }
}
