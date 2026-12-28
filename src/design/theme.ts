import { createContext, useContext } from 'react'
import { useColorScheme } from 'react-native'
export const dark = {
  bg: '#000000', page: '#000000', panel: '#0E0F13', card: '#151620', soft: '#212232', ink: '#FFFFFF', muted: '#C6C6D6', line: '#282A3D',
  action: '#DFFA56', accent: '#E0F960', onAccent: '#100B2E', danger: '#FF8A73', glass: '#000000BB', signal: '#DCF555', tint: '#212615', land: '#9DF2D1',
  sky: '#17296F', lilac: '#431F69', mint: '#083D49', pane: '#FFFFFF12', rim: '#FFFFFF2E', blue: '#A4CDFF', violet: '#DCC6FF', purple: '#E6B6FF',
}
export type Palette = typeof dark

export const AppearanceContext=createContext<'light'|'dark'|'system'>('dark')
const light:Palette={...dark,bg:'#f6f7f2',page:'#f6f7f2',panel:'#ffffff',card:'#f3f5ec',soft:'#e8edde',ink:'#17261d',muted:'#47584e',line:'#d5dfd6',pane:'#2438200a',rim:'#22331b32',glass:'#ffffffee',accent:'#356301',tint:'#ebf3dc',danger:'#a72d20',violet:'#704797',blue:'#2f58af',purple:'#773480',land:'#147351'}
export function useTheme():Palette {
  const choice=useContext(AppearanceContext),system=useColorScheme()
  return (choice==='system'?system:choice)==='light'?light:dark
}

export const thin = 'Urbanist_300Light'
export const sans = 'Urbanist_400Regular'
/** The owner asked for no bold: emphasis stops at medium. */
export const semibold = 'Urbanist_500Medium'
export const medium = 'Urbanist_500Medium'
export const serif = 'Newsreader_400Regular'
export const display = 'Newsreader_500Medium'
