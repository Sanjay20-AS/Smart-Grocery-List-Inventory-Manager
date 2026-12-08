const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
export function token() { if (typeof window === 'undefined') return ''; return localStorage.getItem('grocery_token') || ''; }
export async function api(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  if (token()) headers.set('Authorization', `Bearer ${token()}`);
  const response = await fetch(`${API}${path}`, { ...options, headers, cache: 'no-store' });
  if (!response.ok) { const msg = await response.text(); throw new Error(msg || `Request failed (${response.status})`); }
  return response.status === 204 ? null : response.json();
}
export const saveToken = (value: string) => localStorage.setItem('grocery_token', value);
