import { MORE, EXTRA } from '../core/languages'
import { WORLD } from '../core/world'
import { LANGUAGES } from '../core/places'
const byName=new Map(WORLD.map(l=>[l.name.toLowerCase(),l.iso]))
for(const [code,label] of Object.entries({...MORE,...EXTRA,...LANGUAGES}))byName.set(label.toLowerCase(),code)
export function familiarCode(label:string){
  const name=label.split(' (')[0]!.trim().toLowerCase()
  return name==='filipino'?'tl':byName.get(label.toLowerCase()) ?? byName.get(name)
}
export const homeCode = (native:string,target:string,also:string[]=[]) =>
  [native,...also].map(familiarCode).find(code=>code && code!==target) ?? (target==='en'?'tl':'en')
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

// A starter conversation for the demo when generation is unavailable.
export const firstHello = [
  'जेम्स, कल न्यू यॉर्क के एक कैफ़े में किसी ने मेरा हाल पूछा। मैंने उन्हें समय बता दिया।',
  'Ten thirty?',
  'बिलकुल सही। हाथ में घड़ी थी और दिमाग़ अभी तक सो रहा था। उन्होंने मुस्कुराकर ये पूछा था।',
  'Hi, how’s it going?',
  'यानी, क्या हाल है? अब आप बताइए, अगर सुबह अच्छी जा रही है तो क्या कहेंगे?',
  'Pretty good, thanks. How about you?',
  'अच्छा हूँ, शुक्रिया। और आप? इस बार आप कैफ़े वाले बनिए। मैं जवाब दूँगी।',
  'Hey, how’s it going?',
  'थोड़ी नींद आ रही है। एक कॉफ़ी मिल सकती है?',
  'A little sleepy. I could use a coffee.',
  'थोड़ी नींद आ रही है और एक कॉफ़ी चाहिए। चलिए, अब किसी से पहली बार मिलते हैं।',
  'Hi, I’m James. Nice to meet you.',
  'मैं अदिति हूँ। मुझे भी आपसे मिलकर अच्छा लगा।',
  'You can reply with “Nice to meet you too.”',
  'आख़िर में जोड़ा गया छोटा सा शब्द बताता है कि मुझे भी आपसे मिलकर अच्छा लगा। अब अगर नाम सुनाई नहीं दिया तो?',
  'Sorry, could you say your name again?',
  'बढ़िया। अब श्रोताओं की बारी। अपना नाम बताइए और मेरा हाल पूछिए।',
  'Hi there, I’m James. What’s your name?',
  'आज किसी से मिलें तो उनका हाल पूछकर जवाब ध्यान से सुनिएगा। और जेम्स, अब समय क्या हुआ है?',
  'Ten thirty. Finally, the right answer!'
]
