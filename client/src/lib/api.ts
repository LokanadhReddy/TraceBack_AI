import { getFirebaseClientAuth } from './firebase';

const DEMO_USER_KEY = 'traceback_demo_user_id';

export function getStoredDemoUserId(): string | null {
  return localStorage.getItem(DEMO_USER_KEY);
}

export function setStoredDemoUserId(uid: string | null) {
  if (uid) localStorage.setItem(DEMO_USER_KEY, uid);
  else localStorage.removeItem(DEMO_USER_KEY);
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  const fbAuth = getFirebaseClientAuth();
  if (fbAuth?.currentUser) {
    const token = await fbAuth.currentUser.getIdToken();
    headers['Authorization'] = `Bearer ${token}`;
  } else {
    const demoUid = getStoredDemoUserId();
    if (demoUid) {
      headers['x-demo-user-id'] = demoUid;
    }
  }
  return headers;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const authHeaders = await getAuthHeaders();
  const isFormData = options.body instanceof FormData;

  const res = await fetch(`/api${path}`, {
    ...options,
    headers: {
      ...authHeaders,
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
