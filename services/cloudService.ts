
/**
 * HostFlow Cloud Engine - Simplified Sync Protocol
 * 
 * Manages standard user accounts and cross-device data persistence.
 */

const BUCKET_ID = "hf_v22_standard_prod"; 
const USERS_INDEX = "accounts_index";

const getStorageKey = (email: string) => `data_${email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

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
  async login(email: string, password: string): Promise<any | null> {
    try {
      const indexRes = await secureFetch(`https://kvdb.io/${BUCKET_ID}/${USERS_INDEX}`, { method: 'GET' });
      if (!indexRes.ok) return null;
      
      const accounts = await indexRes.json();
      const account = accounts.find((a: any) => a.email.toLowerCase() === email.toLowerCase());
      
      if (account && account.password === password) {
        const dataRes = await secureFetch(`https://kvdb.io/${BUCKET_ID}/${getStorageKey(email)}`, { method: 'GET' });
        return dataRes.ok ? await dataRes.json() : null;
      }
      return null;
    } catch (e) {
      return null;
    }
  },

  async createAccount(email: string, password: string, initialData: any): Promise<boolean> {
    try {
      const indexRes = await secureFetch(`https://kvdb.io/${BUCKET_ID}/${USERS_INDEX}`, { method: 'GET' });
      let accounts = indexRes.ok ? await indexRes.json() : [];
      
      if (accounts.some((a: any) => a.email.toLowerCase() === email.toLowerCase())) {
        return false;
      }

      accounts.push({ email: email.toLowerCase(), password, createdAt: Date.now() });
      
      await secureFetch(`https://kvdb.io/${BUCKET_ID}/${USERS_INDEX}`, {
        method: 'PUT',
        body: JSON.stringify(accounts)
      });

      await this.saveData(email, initialData);
      return true;
    } catch (e) {
      return false;
    }
  },

  async saveData(email: string, data: any): Promise<void> {
    try {
      await secureFetch(`https://kvdb.io/${BUCKET_ID}/${getStorageKey(email)}`, {
        method: 'PUT',
        body: JSON.stringify({ ...data, lastSynced: Date.now() })
      });
    } catch (e) {
      console.warn("Sync deferred");
    }
  },

  // Added administrative methods to resolve missing property errors in MasterAdmin.tsx
  async adminListAccounts(): Promise<any[]> {
    try {
      const indexRes = await secureFetch(`https://kvdb.io/${BUCKET_ID}/${USERS_INDEX}`, { method: 'GET' });
      return indexRes.ok ? await indexRes.json() : [];
    } catch (e) {
      return [];
    }
  },

  async adminGetUserData(email: string): Promise<any | null> {
    try {
      const dataRes = await secureFetch(`https://kvdb.io/${BUCKET_ID}/${getStorageKey(email)}`, { method: 'GET' });
      return dataRes.ok ? await dataRes.json() : null;
    } catch (e) {
      return null;
    }
  },

  async adminDeleteAccount(email: string): Promise<void> {
    try {
      const indexRes = await secureFetch(`https://kvdb.io/${BUCKET_ID}/${USERS_INDEX}`, { method: 'GET' });
      if (!indexRes.ok) return;
      
      let accounts = await indexRes.json();
      accounts = accounts.filter((a: any) => a.email.toLowerCase() !== email.toLowerCase());
      
      await secureFetch(`https://kvdb.io/${BUCKET_ID}/${USERS_INDEX}`, {
        method: 'PUT',
        body: JSON.stringify(accounts)
      });
    } catch (e) {
      console.warn("Delete failed");
    }
  }
};
