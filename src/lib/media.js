import { auth } from './firebase';
import { api } from './api';
import { readFileBase64 } from './patientPortal';

const SERVER_PATH = '/api/images/';

/** A loadable address for a stored picture, or null (e.g. another phone's file path). */
export function mediaUrl(uri) {
  const value = String(uri || '');
  if (value.startsWith(SERVER_PATH)) return `${api.defaults.baseURL}${value}`;
  return /^(https?:|data:)/.test(value) ? value : null;
}

/** Treatment picture if it has one, otherwise the bundled default. */
export function treatmentSource(item, fallback) {
  const url = mediaUrl(item?.imageUri);
  return url ? { uri: url } : fallback;
}

/**
 * Turn a picture chosen on this phone into one every user can load.
 * Already-stored pictures are returned unchanged.
 */
export async function uploadImage(uri) {
  const value = String(uri || '');
  if (!value) return null;
  if (value.startsWith(SERVER_PATH) || /^https?:/.test(value)) return value;
  try {
    const data = await readFileBase64({ uri: value });
    const headers = { Authorization: `Bearer ${await auth.currentUser.getIdToken()}` };
    const response = await api.post('/api/images', { data }, { headers, timeout: 60000 });
    return response.data.url;
  } catch (error) {
    throw new Error(error?.response?.data?.message || 'Could not upload the picture.');
  }
}
