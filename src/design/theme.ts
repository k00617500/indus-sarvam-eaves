import { useColorScheme } from 'react-native'
import { useApp } from '../state'

// Editorial and quiet by default: warm paper, near-black ink, one orange accent used sparingly.
// The glow cards from the owner's reference images stay as the dark, lit moments.
export const light = {
  bg: '#F3F3F1', card: '#FFFFFF', soft: '#EAEAE5', ink: '#121211', muted: '#63635F', line: '#EBEBE8',
  accent: '#B4500A', onAccent: '#FFFFFF', danger: '#B0301A', stage: '#0B0B2A', onStage: '#FFFFFF', stageMuted: '#C9C6E6', dot: '#121211',
}
export const dark: typeof light = {
  bg: '#0C0C0B', card: '#171716', soft: '#232321', ink: '#F2F2EF', muted: '#A3A39E', line: '#272725',
  accent: '#FF8A3D', onAccent: '#1C0E02', danger: '#FF8A73', stage: '#0B0B2A', onStage: '#FFFFFF', stageMuted: '#C9C6E6', dot: '#FFFFFF',
}
export type Palette = typeof dark

/** Edge colour to centre colour. White text passes contrast on every centre. */
export const GLOWS = {
  blue: ['#5563E8', '#0B0B2A'], rose: ['#C4509C', '#2A0920'], violet: ['#7D54C9', '#190C33'], ember: ['#D2482E', '#220806'], teal: ['#1D9A99', '#05272B'],
} as const
export type Glow = keyof typeof GLOWS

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
