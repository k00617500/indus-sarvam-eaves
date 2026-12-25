export function useInstall(): { how: string; install: (() => void) | null } {
  return { how: 'You are already in the app.', install: null }
}
