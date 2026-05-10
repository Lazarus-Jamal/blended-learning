import { getAuth } from 'firebase/auth';

// Adresse du serveur API — ajustez selon votre environnement
// Sur Android Emulator : 10.0.2.2 (pointe vers localhost de la machine hôte)
// Sur appareil physique : mettez l'IP locale de votre PC (ex: 192.168.1.x)
const API_BASE = 'https://www.blended-learning.salaamungroup.com';

// ─── Récupérer le token du user connecté ─────────────────────────────────────

async function getToken(): Promise<string> {
  const currentUser = getAuth().currentUser;
  if (!currentUser) throw new Error('Non authentifié');
  return currentUser.getIdToken();
}

async function apiFetch(path: string, options: RequestInit = {}) {
  const token = await getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`);
  return data;
}

// ─── Users ────────────────────────────────────────────────────────────────────

export const apiUsers = {
  list: () => apiFetch('/api/users'),

  create: (payload: { email: string; password: string; name: string; role: string }) =>
    apiFetch('/api/users', { method: 'POST', body: JSON.stringify(payload) }),

  updateRole: (uid: string, role: string) =>
    apiFetch(`/api/users/${uid}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),

  delete: (uid: string) =>
    apiFetch(`/api/users/${uid}`, { method: 'DELETE' }),
};
