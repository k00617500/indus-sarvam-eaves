export const dark = {
  bg: '#000000', page: '#000000', panel: '#0E0F13', card: '#151620', soft: '#212232', ink: '#FFFFFF', muted: '#C6C6D6', line: '#282A3D',
  action: '#DFFA56', accent: '#E0F960', onAccent: '#100B2E', danger: '#FF8A73', glass: '#000000BB', signal: '#DCF555', tint: '#212615', land: '#9DF2D1',
  sky: '#17296F', lilac: '#431F69', mint: '#083D49', pane: '#FFFFFF12', rim: '#FFFFFF2E', blue: '#A4CDFF', violet: '#DCC6FF', purple: '#E6B6FF',
}
export type Palette = typeof dark

export const useIsDark = () => true
export const useTheme = (): Palette => dark

export const thin = 'Urbanist_300Light'
export const sans = 'Urbanist_400Regular'
/** The owner asked for no bold: emphasis stops at medium. */
export const semibold = 'Urbanist_500Medium'
export const medium = 'Urbanist_500Medium'
export const serif = 'Newsreader_400Regular'
export const display = 'Newsreader_500Medium'
