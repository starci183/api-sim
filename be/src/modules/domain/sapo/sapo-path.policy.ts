/** The store a path starts with, as `/tiem-mau/admin/…`, or null for a path that starts with `/admin`. */
export const storeInPath = (path: string): string | null => /^\/([^/]+)\/admin(?:\/|$)/.exec(path)?.[1] ?? null
