import { LANGUAGES } from '../core/places'
export const homeCode = (native:string, target:string) => Object.entries(LANGUAGES).find(([code,name])=>name===native && code!==target)?.[0] ?? (target==='en'?'tl':'en')
export const episodes = [
  'A first hello', 'At the auto stand', 'A seat on the train', 'The breakfast menu', 'Asking for a taste',
  'Finding the right street', 'Counting change', 'A room for the night', 'Meeting the neighbours', 'The missing bag',
  'A market bargain', 'A bus in the rain', 'Reading a shop sign', 'Ordering tea for friends', 'The wrong platform',
  'An invitation to dinner', 'A call to the landlord', 'A day at the office', 'Describing a hometown', 'A last-minute change',
  'Telling a funny story', 'Returning a purchase', 'Asking a favour', 'Understanding local idioms', 'A polite disagreement',
  'Making an apology', 'Negotiating a deadline', 'Reading between the lines', 'Saying goodbye'
]
