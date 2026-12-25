import Feather from '@expo/vector-icons/Feather'
import type { ComponentProps } from 'react'
import Svg, { Path } from 'react-native-svg'

export type Icon = ComponentProps<typeof Feather>['name']

// Eaves navigation silhouettes, with open counters to stay legible on a small tab bar.
const paths: Partial<Record<Icon, string>> = {
  compass: 'M12 1a11 11 0 1 0 0 22 11 11 0 1 0 0-22ZM5.7 18.3 9 9l9.3-3.3L15 15Zm4.7-6.3a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0Z',
  repeat: 'M2 3Q2 1 4 1H14Q16 1 16 3V13Q16 15 14 15H8L3 18V15Q2 15 2 13ZM5 12H7L7.7 10H11L11.7 12H13.7L10.5 4H8.2ZM8.3 8.5 9.35 5.8 10.4 8.5ZM18 7H20Q23 7 23 10V19Q23 21 21 21V23.6L16 21H11Q9 21 9 19V17H14Q18 17 18 13Z',
  'book-open': 'M1 5Q1 3 3 3Q7 3 11 5V22Q7 19 3 19Q1 19 1 17ZM13 5Q17 3 21 3Q23 3 23 5V17Q23 19 21 19Q17 19 13 22ZM16 8V10L21 9V7ZM16 12V14L21 13V11Z',
  'bar-chart-2': 'M2 14a2.7 2.7 0 0 1 5.4 0v5a2.7 2.7 0 0 1-5.4 0ZM9.3 9a2.7 2.7 0 0 1 5.4 0v10a2.7 2.7 0 0 1-5.4 0ZM16.6 4a2.7 2.7 0 0 1 5.4 0v15a2.7 2.7 0 0 1-5.4 0Z',
  user: 'M7 6a5 5 0 1 0 10 0A5 5 0 1 0 7 6ZM2 20C2 10 22 10 22 20Q22 22 20 22H4Q2 22 2 20Z',
  mic: 'M7.7 5a4.3 4.3 0 0 1 8.6 0v6a4.3 4.3 0 0 1-8.6 0ZM3 10H5.5V11A6.5 6.5 0 0 0 18.5 11V10H21V11Q21 18.6 13.3 20V23H10.7V20Q3 18.6 3 11Z',
  camera: 'M1 8Q1 5 4 5H7L9 2H15L17 5H20Q23 5 23 8V18Q23 21 20 21H4Q1 21 1 18ZM6.5 13A5.5 5.5 0 1 0 17.5 13A5.5 5.5 0 1 0 6.5 13ZM8.8 13A3.2 3.2 0 1 0 15.2 13A3.2 3.2 0 1 0 8.8 13Z',
  book: 'M4 5Q4 1 8 1H20V17H8Q5 17 6.5 20H20V22H8Q4 22 4 18ZM9 6V8H17V6Z',
  map: 'M1 5L7 2V19L1 22ZM9 2L15 5V22L9 19ZM17 5L23 2V19L17 22Z',
  bookmark: 'M4 5Q4 2 7 2H17Q20 2 20 5V23L12 17L4 23Z',
  play: 'M6 4.2Q6 2 8 3.1L20.4 10.6Q22 12 20.4 13.4L8 20.9Q6 22 6 19.8Z',
  moon: 'M20.5 16A10 10 0 0 1 9 1.8A10.5 10.5 0 1 0 20.5 16Z',
}
export function Glyph({ name, color, size = 22 }: { name: Icon; color: string; size?: number }) {
  const path = paths[name]
  return path ? <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <Path d={path} fill={color} fillRule="evenodd" />
  </Svg> : <Feather name={name} size={size} color={color} />
}
