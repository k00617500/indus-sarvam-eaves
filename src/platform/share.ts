import { Share } from 'react-native'
export interface CardFacts { title: string; lines: string[] }
export const canSaveImage = false
export const drawCard = async (_f: CardFacts) => ''
export const saveImage = async (_url: string) => {}
export const shareCard = async (f: CardFacts, _url: string) => { await Share.share({ message: [f.title, ...f.lines].join('\n') }) }
export const copyText = async (text: string) => { await Share.share({ message: text }) }
export const saveFile = async (_name: string, text: string) => { await Share.share({ message: text }) }
