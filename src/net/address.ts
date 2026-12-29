/** Supabase shows its address in several forms; keep only the part before the path. */
export function projectUrl(raw: string): string {
  const s = raw.trim()
  return new URL(/^https?:\/\//.test(s) ? s : `https://${s}`).origin
}
