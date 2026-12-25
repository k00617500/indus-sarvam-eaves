import { useColorScheme } from 'react-native'
import { useApp } from '../state'

// Editorial and quiet by default: warm paper, near-black ink, one orange accent used sparingly.
// The glow cards from the owner's reference images stay as the dark, lit moments.
export const light = {
  bg: '#FFFFFF', card: '#FFFFFF', soft: '#F3F3F1', ink: '#121211', muted: '#6B6B68', line: '#EBEBE8',
  accent: '#B4500A', onAccent: '#FFFFFF', danger: '#B0301A', stage: '#F3F3F1', onStage: '#121211', stageMuted: '#6B6B68', dot: '#121211',
}
export const dark: typeof light = {
  bg: '#0C0C0B', card: '#141413', soft: '#20201E', ink: '#F2F2EF', muted: '#A3A39E', line: '#262624',
  accent: '#FF8A3D', onAccent: '#1C0E02', danger: '#FF8A73', stage: '#171716', onStage: '#F2F2EF', stageMuted: '#A3A39E', dot: '#FFFFFF',
}
export type Palette = typeof dark

export function useIsDark() {
  const system = useColorScheme()
  const { theme } = useApp().data
  return theme === 'system' ? system !== 'light' : theme === 'dark'
}
export const useTheme = (): Palette => (useIsDark() ? dark : light)
/** Nothing heavier than medium (500). */
export const sans = 'Urbanist_400Regular'
export const medium = 'Urbanist_500Medium'
export const serif = 'Newsreader_400Regular'
export const display = 'Newsreader_500Medium'
