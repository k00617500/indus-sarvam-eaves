import { useColorScheme } from 'react-native'
import { useApp } from '../state'

// The reference images lead: near-black, large rounded cards that glow at the edges, dot numerals.
export const dark = {
  bg: '#08080B', card: '#141419', soft: '#1E1E26', ink: '#F4F3F8', muted: '#A3A1B2', line: '#292932',
  accent: '#D9EC5B', onAccent: '#14160A', danger: '#FF8A73', stage: '#0B0B2A', onStage: '#FFFFFF', stageMuted: '#C9C6E6', dot: '#FFFFFF',
}
export const light: typeof dark = {
  bg: '#F3F3F7', card: '#FFFFFF', soft: '#E9E8F1', ink: '#121218', muted: '#585766', line: '#DCDBE6',
  accent: '#2B33B5', onAccent: '#FFFFFF', danger: '#B0301A', stage: '#0B0B2A', onStage: '#FFFFFF', stageMuted: '#C9C6E6', dot: '#121218',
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
export const sans = 'Urbanist_500Medium'
export const bold = 'Urbanist_700Bold'
export const display = 'Urbanist_600SemiBold'
