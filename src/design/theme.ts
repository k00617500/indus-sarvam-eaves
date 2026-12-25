import { useColorScheme } from 'react-native'
import { useApp } from '../state'

export const light = {
  bg: '#FFFFFF', page: '#F1F1EF', panel: '#FFFFFF', card: '#FFFFFF', soft: '#EBEDF5', ink: '#171824', muted: '#5C6075', line: '#E1E3EF',
  action: '#DCF64D', accent: '#482DAA', onAccent: '#FFFFFF', danger: '#B0301A', glass: '#FFFFFFB8', signal: '#675AED', tint: '#EBE8FF', land: '#453CB1',
  sky: '#B6D3FF', lilac: '#E6C4FF', mint: '#AEF0E9', pane: '#FFFFFF8C', rim: '#17182421', blue: '#194FD7', violet: '#7752E8', purple: '#7931BB',
}
export const dark: typeof light = {
  bg: '#000000', page: '#000000', panel: '#0E0F13', card: '#151620', soft: '#212232', ink: '#FFFFFF', muted: '#C6C6D6', line: '#282A3D',
  action: '#DFFA56', accent: '#E0F960', onAccent: '#100B2E', danger: '#FF8A73', glass: '#000000BB', signal: '#DCF555', tint: '#212615', land: '#9DF2D1',
  sky: '#17296F', lilac: '#431F69', mint: '#083D49', pane: '#FFFFFF12', rim: '#FFFFFF2E', blue: '#A4CDFF', violet: '#DCC6FF', purple: '#E6B6FF',
}
export type Palette = typeof dark

export function useIsDark() {
  const system = useColorScheme()
  const { theme } = useApp().data
  return theme === 'system' ? system !== 'light' : theme === 'dark'
}
export const useTheme = (): Palette => (useIsDark() ? dark : light)

export const thin = 'Urbanist_300Light'
export const sans = 'Urbanist_400Regular'
/** The owner asked for no bold: emphasis stops at medium. */
export const semibold = 'Urbanist_500Medium'
export const medium = 'Urbanist_500Medium'
export const serif = 'Newsreader_400Regular'
export const display = 'Newsreader_500Medium'
