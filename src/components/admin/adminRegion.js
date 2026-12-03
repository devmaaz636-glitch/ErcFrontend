import { useSyncExternalStore } from 'react';

/** The region head office is looking at, shared by every admin screen. '' is all regions. */
let current = '';
const listeners = new Set();

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setAdminRegion(next) {
  current = next || '';
  listeners.forEach((listener) => listener());
}

export function useAdminRegion() {
  return useSyncExternalStore(subscribe, () => current, () => current);
}
