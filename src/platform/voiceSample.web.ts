/** The address of a voice sample that comes with the site, or nothing when it is missing. */
export async function sampleOf(id: string): Promise<string> {
  const url = `${process.env.EXPO_BASE_URL ?? ''}/voices/${id}.mp3`
  try { const r = await fetch(url); return r.ok && /^audio\//.test(r.headers.get('content-type') ?? '') ? url : '' } catch { return '' }
}
