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

export const summaries = [
  'Break the silence with a greeting that fits the room.',
  'Agree on the fare and destination before you get in.',
  'Check a seat number and ask to squeeze past.',
  'Ask what’s fresh and order breakfast without pointing.',
  'Try a sample and explain what tastes unfamiliar.',
  'Turn landmarks and directions into a route you can repeat.',
  'Check the price and speak up about missing change.',
  'Ask about availability, rates and check-out times.',
  'Introduce yourself and keep a doorstep conversation going.',
  'Describe what you lost and retrace your steps with a stranger.',
  'Make a counteroffer while keeping the exchange friendly.',
  'Confirm a route and ask someone to call out your stop.',
  'Decode opening hours and ask when to come back.',
  'Keep track of everyone’s order, from milk to sugar.',
  'Recover from a missed announcement and find the next train.',
  'Accept an invitation, check the time and offer to bring something.',
  'Describe a repair and arrange a visit over the phone.',
  'Join a meeting and ask a colleague for clarification.',
  'Paint a picture of home with a sound, a smell and a place.',
  'Explain a delay and suggest another plan.',
  'Build suspense and land a punchline in a new language.',
  'Explain what went wrong and ask for an exchange.',
  'Ask for help while giving the other person room to decline.',
  'Spot a phrase that makes little sense word for word.',
  'Acknowledge a point before offering another view.',
  'Own a mistake and suggest a way to put it right.',
  'Explain a constraint and agree on a realistic date.',
  'Listen for hesitation and check what the speaker means.',
  'Thank a new friend and make a plan to meet again.'
]
