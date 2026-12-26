import { Share } from 'react-native'
export interface CardFacts { title: string; stats: [string, string][]; streak: number; week: boolean[]; avatar?: string }
export const canSaveImage = false
export const APP_URL = 'https://eaves-main.vercel.app/'
export const cardText = (f: CardFacts) => `${f.title}. ${f.stats.map(s => s.join(' ')).join(', ')}${f.streak > 1 ? `, ${f.streak} days in a row` : ''}. ${APP_URL}`
export const drawCard = async (_f: CardFacts) => ''
export const saveImage = async (_url: string) => {}
export const shareCard = async (f: CardFacts, _url: string): Promise<'shared' | 'closed' | 'saved'> => { await Share.share({ message: cardText(f) }); return 'shared' }
export const copyText = async (text: string) => { await Share.share({ message: text }) }
export const saveFile = async (_name: string, text: string) => { await Share.share({ message: text }) }
