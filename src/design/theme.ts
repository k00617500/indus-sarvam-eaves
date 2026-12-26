export const dark = {
  bg: '#060D10', page: '#060D10', panel: '#0B151B', card: '#102129', soft: '#193641', ink: '#FFFFFF', muted: '#B2CACB', line: '#274149',
  action: '#80ED99', accent: '#57CC99', onAccent: '#05231D', danger: '#FF8A73', glass: '#060D10BB', signal: '#80ED99', tint: '#12382F', land: '#9DF2D1',
  sky: '#124170', lilac: '#26667F', mint: '#083D49', pane: '#FFFFFF12', rim: '#FFFFFF2E', blue: '#94D9DF', violet: '#DFF5E9', purple: '#66C299',
}
export type Palette = typeof dark

export const useTheme = (): Palette => dark

export const thin = 'Urbanist_300Light'
export const sans = 'Urbanist_400Regular'
/** The owner asked for no bold: emphasis stops at medium. */
export const semibold = 'Urbanist_500Medium'
export const medium = 'Urbanist_500Medium'
export const serif = 'Newsreader_400Regular'
export const display = 'Newsreader_500Medium'
