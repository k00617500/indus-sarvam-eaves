import { createContext, useContext } from 'react'
import messages from '../content/interface.json'

export const InterfaceContext = createContext('en')
export function useUI() {
  const code = useContext(InterfaceContext)
  const dictionary = (messages as Record<string, Record<string, string>>)[code]
  return (label: string) => dictionary && Object.hasOwn(dictionary, label) ? dictionary[label]! : label
}
