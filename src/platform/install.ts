export function useInstall(): { how: string[]; install: (() => void) | null; done: boolean } {
  return { how: ['You are already in the app.'], install: null, done: true }
}
