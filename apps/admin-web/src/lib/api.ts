const origin = (import.meta.env.VITE_API_BASE ?? '').replace(/\/+$/, '');

export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${origin}${path}`, init);
}
