/** Keep browser API calls under the build's optional preview base path. */
export function apiFetch(path: string, init?: RequestInit) {
  return fetch(`${process.env.NEXT_PUBLIC_BASE_PATH || ""}${path}`, init);
}
