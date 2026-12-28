/**
 * Storage for the Firebase login, kept in the phone's secure storage (Keychain / Keystore)
 * instead of plain AsyncStorage. Secure storage limits one value to about 2 KB, and a Firebase
 * session is larger, so values are split into chunks. Anything still in the old plain storage is
 * moved over on first read, so nobody is signed out by the change.
 */
const CHUNK = 1800;

// SecureStore keys may only contain letters, digits, ".", "-" and "_".
const safe = (key) => String(key).replace(/[^A-Za-z0-9._-]/g, '_');

export function createSecureStorage(secure, legacy) {
  const countKey = (key) => `${safe(key)}.n`;
  const chunkKey = (key, i) => `${safe(key)}.${i}`;

  async function readSecure(key) {
    const count = Number(await secure.getItemAsync(countKey(key)));
    if (!Number.isInteger(count) || count < 1) return null;
    let value = '';
    for (let i = 0; i < count; i += 1) {
      const part = await secure.getItemAsync(chunkKey(key, i));
      if (part === null || part === undefined) return null; // incomplete: treat as signed out
      value += part;
    }
    return value;
  }

  async function removeSecure(key) {
    const count = Number(await secure.getItemAsync(countKey(key)));
    if (Number.isInteger(count)) {
      for (let i = 0; i < count; i += 1) await secure.deleteItemAsync(chunkKey(key, i));
    }
    await secure.deleteItemAsync(countKey(key));
  }

  async function writeSecure(key, value) {
    const text = String(value);
    const parts = [];
    for (let i = 0; i < text.length; i += CHUNK) parts.push(text.slice(i, i + CHUNK));
    if (!parts.length) parts.push('');
    // Chunks first, count last: a half-written value is never read as complete.
    for (let i = 0; i < parts.length; i += 1) await secure.setItemAsync(chunkKey(key, i), parts[i]);
    const previous = Number(await secure.getItemAsync(countKey(key)));
    await secure.setItemAsync(countKey(key), String(parts.length));
    if (Number.isInteger(previous)) {
      for (let i = parts.length; i < previous; i += 1) await secure.deleteItemAsync(chunkKey(key, i));
    }
  }

  return {
    async getItem(key) {
      try {
        const value = await readSecure(key);
        if (value !== null) return value;
      } catch {
        /* fall through to the old storage */
      }
      const old = await legacy.getItem(key);
      if (old !== null && old !== undefined) {
        try {
          await writeSecure(key, old);
          await legacy.removeItem(key);
        } catch {
          /* keep using the old copy this time */
        }
      }
      return old ?? null;
    },
    async setItem(key, value) {
      try {
        await writeSecure(key, value);
        await legacy.removeItem(key);
      } catch {
        await legacy.setItem(key, value); // never lose the login because secure storage failed
      }
    },
    async removeItem(key) {
      try {
        await removeSecure(key);
      } catch {
        /* ignore */
      }
      await legacy.removeItem(key);
    },
  };
}
