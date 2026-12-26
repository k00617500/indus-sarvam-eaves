import { CITIES } from '../core/cities'

/** Places shown on the globe: name, longitude, latitude, a language heard there and how it says hello. */
export interface Pin { city: string; country: string; lon: number; lat: number; lang: string; hello: string }
const row = (city: string, country: string, lon: number, lat: number, lang: string, hello: string): Pin => ({ city, country, lon, lat, lang, hello })
const FIRST: Pin[] = [
  row('Manila', 'Philippines', 120.98, 14.6, 'tl', 'Kumusta'), row('Cebu City', 'Philippines', 123.89, 10.32, 'ceb', 'Kumusta ka'),
  row('Tokyo', 'Japan', 139.7, 35.7, 'ja', 'こんにちは'), row('Seoul', 'South Korea', 126.98, 37.57, 'ko', '안녕하세요'), row('Beijing', 'China', 116.4, 39.9, 'zh', '你好'),
  row('Bangkok', 'Thailand', 100.5, 13.76, 'th', 'สวัสดี'), row('Jakarta', 'Indonesia', 106.85, -6.21, 'id', 'Halo'), row('Sydney', 'Australia', 151.21, -33.87, 'en', 'Hello'),
  row('Delhi', 'India', 77.21, 28.61, 'hi-IN', 'नमस्ते'), row('Chennai', 'India', 80.27, 13.08, 'ta-IN', 'வணக்கம்'), row('Dubai', 'United Arab Emirates', 55.27, 25.2, 'ar', 'مرحبا'),
  row('Istanbul', 'Türkiye', 28.98, 41.01, 'tr', 'Merhaba'), row('Nairobi', 'Kenya', 36.82, -1.29, 'sw', 'Habari'), row('Lagos', 'Nigeria', 3.38, 6.52, 'pcm', 'How you dey'),
  row('Paris', 'France', 2.35, 48.86, 'fr', 'Bonjour'), row('Berlin', 'Germany', 13.4, 52.52, 'de', 'Hallo'), row('Madrid', 'Spain', -3.7, 40.42, 'es', 'Hola'),
  row('São Paulo', 'Brazil', -46.63, -23.55, 'pt', 'Olá'), row('Mexico City', 'Mexico', -99.13, 19.43, 'es', 'Hola'), row('New York', 'United States', -74, 40.71, 'en', 'Hello'),
]
/** More of every continent, taken from the city list. */
const MORE = ['Mumbai', 'Kolkata', 'Bengaluru', 'Hyderabad', 'Kathmandu', 'Dhaka', 'Colombo', 'Karachi', 'Kabul', 'Tashkent', 'Almaty', 'Tehran', 'Riyadh', 'Baghdad', 'Cairo', 'Casablanca', 'Algiers', 'Dakar', 'Accra', 'Addis Ababa', 'Kinshasa', 'Luanda', 'Harare', 'Antananarivo', 'Cape Town',
  'Moscow', 'Kyiv', 'Athens', 'Rome', 'Lisbon', 'London', 'Stockholm', 'Warsaw', 'Reykjavík', 'Ulan Bator', 'Hanoi', 'Yangon', 'Kuala Lumpur', 'Davao', 'Perth', 'Auckland', 'Port Moresby', 'Suva', 'Montréal', 'Vancouver', 'Los Angeles', 'Havana', 'Bogotá', 'Lima', 'La Paz', 'Santiago', 'Buenos Aires', 'Salvador', 'Manaus', 'Nuuk', 'Anchorage', 'Honolulu', 'Novosibirsk', 'Vladivostok']
export const PINS: Pin[] = [...FIRST, ...MORE.flatMap(n => { const c = CITIES.find(x => x.city === n); return c?.hello ? [{ city: c.city, country: c.country, lon: c.lon, lat: c.lat, lang: c.lang, hello: c.hello }] : [] })]
