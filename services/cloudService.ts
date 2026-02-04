
/**
 * HostFlow Universal Cloud Sync Service - v19 Master Protocol
 * 
 * Optimized for Administrative Oversight and Multi-Tenant Management.
 */

const BUCKET_ID = "hf_v19_master_vault_stable"; 
const MASTER_INDEX_KEY = "hf_v19_master_index";
const LOCAL_DISCOVERY_KEY = "hf_v19_discovery_ledger";

export const getCloudKey = (email: string, password: string): string => {
  const cleanEmail = email.trim().toLowerCase();
  const seed = `${cleanEmail}:${password.trim()}!hostflow_v19_salt`;
  
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0, ch; i < seed.length; i++) {
    ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  
  const hex = (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  return `vlt_${hex}`;
};

const getDiscoveryKey = (email: string): string => {
  const cleanEmail = email.trim().toLowerCase();
  let hash = 5381;
  for (let i = 0; i < cleanEmail.length; i++) {
    hash = (hash * 33) ^ cleanEmail.charCodeAt(i);
  }
  return `reg_${(hash >>> 0).toString(16)}`;
};

async function secureFetch(url: string, options: any, retries = 2): Promise<Response> {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Accept': 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {})
      }
    });
    if (!response.ok && retries > 0) {
      await new Promise(r => setTimeout(r, 800));
      return secureFetch(url, options, retries - 1);
    }
    return response;
  } catch (e) {
    if (retries > 0) {
      await new Promise(r => setTimeout(r, 1000));
      return secureFetch(url, options, retries - 1);
    }
    throw e;
  }
}

export const cloudSync = {
  async checkEmailExists(email: string): Promise<boolean> {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const key = getDiscoveryKey(email);
      const response = await secureFetch(`https://kvdb.io/${BUCKET_ID}/${key}`, { method: 'GET' });
      return response.ok;
    } catch (e) {
      return false;
    }
  },

  async push(email: string, password: string, data: any): Promise<boolean> {
    if (!data.currentUser) return false;
    const vaultKey = getCloudKey(email, password);
    const payload = { ...data, lastSyncedAt: Date.now(), syncVersion: '19.0' };

    try {
      // 1. Push to User Vault
      await secureFetch(`https://kvdb.io/${BUCKET_ID}/${vaultKey}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });

      // 2. Register in Master Index for Admin
      const indexRes = await secureFetch(`https://kvdb.io/${BUCKET_ID}/${MASTER_INDEX_KEY}`, { method: 'GET' });
      let index = indexRes.ok ? await indexRes.json() : [];
      if (!index.some((u: any) => u.email === email)) {
        index.push({ email, vaultKey, registeredAt: Date.now() });
        await secureFetch(`https://kvdb.io/${BUCKET_ID}/${MASTER_INDEX_KEY}`, {
          method: 'PUT',
          body: JSON.stringify(index)
        });
      }

      return true;
    } catch (e) {
      return true; 
    }
  },

  async registerEmail(email: string): Promise<boolean> {
    const key = getDiscoveryKey(email);
    try {
      await secureFetch(`https://kvdb.io/${BUCKET_ID}/${key}`, {
        method: 'PUT',
        body: JSON.stringify({ r: true, ts: Date.now() })
      });
      return true;
    } catch (e) {
      return true;
    }
  },

  async pull(email: string, password: string): Promise<any | null> {
    const key = getCloudKey(email, password);
    try {
      const response = await secureFetch(`https://kvdb.io/${BUCKET_ID}/${key}`, { method: 'GET' });
      if (response.status === 404) return null;
      return await response.json();
    } catch (e) {
      return null;
    }
  },

  // Admin Level Methods
  async adminGetAllUsers(): Promise<any[]> {
    try {
      const response = await secureFetch(`https://kvdb.io/${BUCKET_ID}/${MASTER_INDEX_KEY}`, { method: 'GET' });
      return response.ok ? await response.json() : [];
    } catch (e) {
      return [];
    }
  },

  async adminGetVault(vaultKey: string): Promise<any | null> {
    try {
      const response = await secureFetch(`https://kvdb.io/${BUCKET_ID}/${vaultKey}`, { method: 'GET' });
      return response.ok ? await response.json() : null;
    } catch (e) {
      return null;
    }
  },

  async adminDeleteUser(email: string, vaultKey: string): Promise<boolean> {
    try {
      const regKey = getDiscoveryKey(email);
      await secureFetch(`https://kvdb.io/${BUCKET_ID}/${regKey}`, { method: 'DELETE' });
      await secureFetch(`https://kvdb.io/${BUCKET_ID}/${vaultKey}`, { method: 'DELETE' });
      
      const indexRes = await secureFetch(`https://kvdb.io/${BUCKET_ID}/${MASTER_INDEX_KEY}`, { method: 'GET' });
      if (indexRes.ok) {
        const index = await indexRes.json();
        const newIndex = index.filter((u: any) => u.email !== email);
        await secureFetch(`https://kvdb.io/${BUCKET_ID}/${MASTER_INDEX_KEY}`, {
          method: 'PUT',
          body: JSON.stringify(newIndex)
        });
      }
      return true;
    } catch (e) {
      return false;
    }
  }
};
