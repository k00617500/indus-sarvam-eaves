/** Sarvam's Bulbul v3 voices, grouped as Sarvam's own voice guide groups them. Each one can read all eleven languages Bulbul knows. */
export const VOICES: Record<'man' | 'woman', string[]> = {
  man: ['shubh', 'aditya', 'rahul', 'rohan', 'amit', 'dev', 'ratan', 'varun', 'manan', 'sumit', 'kabir', 'aayan', 'ashutosh', 'advait', 'anand', 'tarun', 'sunny', 'mani', 'gokul', 'vijay', 'mohit', 'rehan', 'soham'],
  woman: ['ritu', 'priya', 'neha', 'pooja', 'simran', 'kavya', 'ishita', 'shreya', 'roopa', 'tanya', 'shruti', 'suhani', 'kavitha', 'rupali'],
}
export const GENDERS = { man: 'Man', woman: 'Woman', lgbtqia: 'LGBTQIA+', private: 'Prefer not to say' } as const
export type Gender = keyof typeof GENDERS
export const isGender = (g: unknown): g is Gender => typeof g === 'string' && Object.hasOwn(GENDERS, g)
export const kindOf = (voice?: string) => (['man', 'woman'] as const).find(k => VOICES[k].includes(voice ?? ''))
export const isVoice = (v: unknown): v is string => typeof v === 'string' && !!kindOf(v)
export const sampleLine = (v: string) => `Hello, I’m ${voiceName(v)}. Namaste! Let’s learn to speak together.`
export const voiceName = (v: string) => v[0]!.toUpperCase() + v.slice(1)
/** A man sees the male voices first and a woman the female ones. Everyone else starts with all of them. */
export const groupFor = (g?: Gender): 'man' | 'woman' | 'all' => (g === 'man' || g === 'woman' ? g : 'all')

/** The voice chosen for reading aloud. Kept here so speech can use it from anywhere. */
let current = ''
export const setVoice = (v?: string) => { current = isVoice(v) ? v : '' }
export const chosenVoice = () => current

const nationalities:Record<string,string>={
  filipino:'PH',filipina:'PH',indian:'IN',italian:'IT',american:'US',british:'GB',english:'GB',irish:'IE',canadian:'CA',australian:'AU',singaporean:'SG',nigerian:'NG',kenyan:'KE',ghanaian:'GH',pakistani:'PK',bangladeshi:'BD',mexican:'MX',spanish:'ES',brazilian:'BR',portuguese:'PT',french:'FR',indonesian:'ID',german:'DE',chinese:'CN',japanese:'JP',korean:'KR',taiwanese:'TW',argentinian:'AR',colombian:'CO',egyptian:'EG',malaysian:'MY',vietnamese:'VN',thai:'TH',dutch:'NL','south african':'ZA'
}
const countries = new Map<string,string>()
export function regionOf(value=''){
  const key=value.trim().toLowerCase()
  if(Object.hasOwn(nationalities,key))return nationalities[key]!
  if(/^[a-z]{2}$/.test(key))return key.toUpperCase()
  if(!key || key==='prefer not to say')return ''
  if(!countries.size && typeof Intl.DisplayNames==='function'){
    const names=new Intl.DisplayNames(['en'],{type:'region',fallback:'none'})
    for(let i=0;i<676;i++){
      const code=String.fromCharCode(65+Math.floor(i/26),65+i%26)
      const name=names.of(code)
      if(name)countries.set(name.toLowerCase(),code)
    }
  }
  return countries.get(key)??''
}
let known:string[]=[], region=''
export function setAccent(codes:string[],nationality?:string){
  known=codes
  region=regionOf(nationality)
}
export const accentFor=(lang:string)=>known.includes(lang)?region:''
