import { useId } from 'react'
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg'

export type Art = 'scan' | 'camera' | 'folder'

const LINES = '#c9ccdc'

/** The soft white paper style of the Convert folder, drawn once for the web, Android and iOS. */
export function CaptureArt({ kind, size = 132 }: { kind: Art; size?: number }) {
  // Two pictures on one page must not share their gradients.
  const id = 'art' + useId().replace(/[^a-z0-9]/gi, ''), fill = (name: string) => `url(#${id}${name})`
  const sheet = (turn: number) => <Rect x="45" y="22" width="50" height="64" rx="7" fill={fill('back')} transform={`rotate(${turn} 70 78)`} />
  return <Svg width={size} height={size * 112 / 140} viewBox="0 0 140 112" aria-hidden>
    <Defs>
      <LinearGradient id={id + 'front'} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#ffffff" /><Stop offset="1" stopColor="#d7d9e4" /></LinearGradient>
      <LinearGradient id={id + 'back'} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#9ca1b5" /><Stop offset="1" stopColor="#e6e8f7" /></LinearGradient>
      <LinearGradient id={id + 'beam'} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#a9a4ee" stopOpacity="0" /><Stop offset="1" stopColor="#a9a4ee" stopOpacity=".55" /></LinearGradient>
      <RadialGradient id={id + 'glass'} cx=".36" cy=".3" r=".8"><Stop offset="0" stopColor="#a9a4ee" /><Stop offset=".45" stopColor="#565a7c" /><Stop offset="1" stopColor="#23253a" /></RadialGradient>
      <RadialGradient id={id + 'shade'} cx=".5" cy=".5" r=".5"><Stop offset="0" stopColor="#000000" stopOpacity=".42" /><Stop offset="1" stopColor="#000000" stopOpacity="0" /></RadialGradient>
    </Defs>
    <Ellipse cx="70" cy="102" rx="52" ry="8" fill={fill('shade')} />
    {kind === 'scan' ? <>
      {sheet(-13)}{sheet(13)}
      <Rect x="42" y="14" width="56" height="78" rx="8" fill={fill('front')} />
      <Path d="M52 30H88M52 41H88M52 52H80M52 74H84" stroke={LINES} strokeWidth="3.4" strokeLinecap="round" />
      <Rect x="34" y="42" width="72" height="22" fill={fill('beam')} />
      <Rect x="32" y="62" width="76" height="4.5" rx="2.25" fill="#ffffff" />
      <Path d="M32 8H24Q17 8 17 15V23M108 8H116Q123 8 123 15V23M32 98H24Q17 98 17 91V83M108 98H116Q123 98 123 91V83" fill="none" stroke="#8d91a8" strokeWidth="7" strokeLinecap="round" transform="translate(0 1.6)" />
      <Path d="M32 8H24Q17 8 17 15V23M108 8H116Q123 8 123 15V23M32 98H24Q17 98 17 91V83M108 98H116Q123 98 123 91V83" fill="none" stroke="#f7f8ff" strokeWidth="6" strokeLinecap="round" />
    </> : kind === 'camera' ? <>
      <G transform="translate(0 -8)">{sheet(-16)}{sheet(16)}</G>
      <Rect x="47" y="6" width="46" height="50" rx="6" fill="#fafbff" />
      <Path d="M55 16H85M55 24H78" stroke={LINES} strokeWidth="3" strokeLinecap="round" />
      <Rect x="28" y="34" width="16" height="10" rx="4" fill={fill('back')} />
      <Path d="M20 50Q20 40 30 40H48L53 33Q55 30 59 30H81Q85 30 87 33L92 40H110Q120 40 120 50V90Q120 100 110 100H30Q20 100 20 90Z" fill={fill('front')} />
      <Circle cx="70" cy="68" r="23" fill={fill('back')} />
      <Circle cx="70" cy="67" r="20" fill="#fafbff" />
      <Circle cx="70" cy="67" r="15.5" fill={fill('glass')} />
      <Circle cx="64.5" cy="61.5" r="3.6" fill="#ffffff" opacity=".85" />
      <Rect x="101" y="47" width="10" height="6" rx="3" fill={LINES} />
    </> : <>
      <Rect x="24" y="30" width="92" height="66" rx="9" fill={fill('back')} />
      {sheet(-14)}{sheet(14)}
      <Rect x="43" y="10" width="54" height="66" rx="7" fill="#fafbff" />
      <Path d="M52 24H88M52 34H88" stroke={LINES} strokeWidth="3" strokeLinecap="round" />
      <Path d="M22 48H118Q124 48 123 54L118 92Q117 100 109 100H31Q23 100 22 92L17 54Q16 48 22 48Z" fill={fill('front')} />
    </>}
  </Svg>
}
