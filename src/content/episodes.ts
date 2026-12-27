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

// A starter conversation for the demo when generation is unavailable.
export const firstHello = [
  'कबीर, कल कैफ़े में मेरे पीछे एक लंबी लाइन थी। सामने वाली लड़की ने पूछा, Hi, how’s it going? मैंने घड़ी देखी और कहा, Ten thirty.',
  'अरे! आपने सुना क्या था? What time is it?',
  'बिल्कुल। एक पल तो लगा कि अब चुप ही रहूँ। फिर मैंने कहा, Sorry, could you say that again? यानी माफ़ कीजिए, क्या आप फिर से कह सकती हैं?',
  'तो पहली काम की बात यही है। मुझे हर शब्द समझ में नहीं आया, फिर भी मैं बात जारी रख सकता हूँ। Sorry, could you say that again?',
  'हाँ। अब मैं कैफ़े वाली लड़की हूँ। Hi, how’s it going?',
  'It’s going to the station! नहीं, रुकिए। आप पूछ रही हैं कि मेरा हाल कैसा है। Pretty good, thanks. How about you?',
  'एकदम सही। Pretty good, thanks. मतलब काफ़ी अच्छा हूँ, शुक्रिया। How about you? यानी और आप? जवाब के बाद ये छोटा सा सवाल सामने वाले को भी बोलने की जगह देता है।',
  'लेकिन अगर दिन अच्छा नहीं जा रहा है? मुझे झूठ बोलना तो नहीं पड़ेगा?',
  'बिल्कुल नहीं। आप कह सकते हैं, A bit tired, but I’m okay. थोड़ा थका हूँ, पर ठीक हूँ। सुनिए, A bit tired, but I’m okay.',
  'और अगर मैं पहली बार अपने नए मैनेजर से मिल रहा हूँ, तो भी वही बोलूँ?',
  'वहाँ शुरुआत कुछ ऐसी कर सकते हैं। Good morning, I’m Priya. Nice to meet you. यानी सुप्रभात, मैं प्रिया हूँ। आपसे मिलकर खुशी हुई। अब आपकी बारी।',
  'Good morning, I’m Kabir. Nice to meet you.',
  'Nice to meet you too. इसमें आख़िर का too बताता है कि मुझे भी आपसे मिलकर खुशी हुई। अब सुनने वाले अपनी बारी आज़माएँ। अगर मेरी बात साफ़ नहीं सुनाई दे तो आप क्या कहेंगे?',
  'मैं दो सेकंड रुकता हूँ। पहले आप बोलिए।',
  'Sorry, could you say that again? और अगर आपको बस एक शब्द समझ में नहीं आया, तो वही दोहरा कर पूछिए। जैसे, Did you say ten thirty?',
  'अब मुझे समझ आया कि उस कैफ़े में आपने समय क्यों बताया। मगर आपने कॉफ़ी तो ली ना?',
  'हाँ, और आज फिर वहीं गई। इस बार मैंने पहले कहा, Hi, how’s it going? उसने कहा, Pretty good, thanks. और हाँ, आज भी साढ़े दस ही बजे थे।',
  'आज की छोटी सी चुनौती है कि आप किसी से अंग्रेज़ी में हाल पूछें। एक जवाब ध्यान से सुनें। और ज़रूरत पड़े तो फिर से पूछें। यही तो बातचीत है।'
]
