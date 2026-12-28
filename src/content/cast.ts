import { VOICES } from '../core/voices'
import type { Lang } from '../core/places'

// Fictional co-hosts and the setting for each series. Voice IDs stay private to playback.
const casts:Record<Lang,[string,string,string]>={
  en:['Maya','Jamie','New York'], zh:['Yǔtóng','Jiāng','Beijing'], es:['Lucía','Mateo','Madrid'],
  'hi-IN':['Aditi','Rohan','Delhi'],'ta-IN':['Kavya','Arun','Chennai'],'te-IN':['Siri','Ravi','Hyderabad'],
  'gu-IN':['Hiral','Jay','Ahmedabad'],'bn-IN':['Mitali','Arko','Kolkata'],'mr-IN':['Sai','Omkar','Mumbai'],
  'kn-IN':['Divya','Kiran','Bengaluru'],'ml-IN':['Meera','Nikhil','Kochi'],'pa-IN':['Simran','Aman','Amritsar'],
  'od-IN':['Swati','Anil','Bhubaneswar'],'ur-IN':['Sana','Faiz','Lucknow'],'as-IN':['Junali','Ankur','Guwahati'],
  'mai-IN':['Maithili','Amit','Darbhanga'],bho:['Nisha','Manoj','Varanasi'],raj:['Pooja','Vikram','Jaipur'],
  'ks-IN':['Zoya','Adil','Srinagar'],'kok-IN':['Riya','Neil','Panaji'],
  tl:['Bea','Paolo','Manila'],ceb:['Liza','Nico','Cebu City'],hil:['Mia','Carlo','Iloilo City'],ilo:['Ana','Luis','Laoag'],
  it:['Giulia','Luca','Rome'],nl:['Sanne','Daan','Amsterdam'],sv:['Linnea','Emil','Stockholm'],pl:['Zosia','Jan','Warsaw'],
  uk:['Olena','Taras','Kyiv'],el:['Eleni','Nikos','Athens'],ms:['Aina','Amir','Kuala Lumpur'],he:['Noa','Amit','Tel Aviv'],
  fi:['Aino','Eero','Helsinki'],ar:['Nour','Omar','Riyadh'],fr:['Camille','Jules','Paris'],pt:['Bia','João','São Paulo'],
  id:['Ayu','Bima','Jakarta'],ru:['Anya','Misha','Moscow'],de:['Lena','Jonas','Berlin'],ja:['Hana','Ren','Tokyo'],
  pcm:['Ada','Tunde','Lagos'],arz:['Mariam','Karim','Cairo'],vi:['Linh','Minh','Hanoi'],sw:['Amina','Juma','Nairobi'],
  ha:['Aisha','Musa','Kano'],tr:['Derya','Emre','Istanbul'],pnb:['Hina','Bilal','Lahore'],yue:['Ka-yan','Chun','Hong Kong'],
  wuu:['Xiaoyu','Wei','Shanghai'],fa:['Leila','Reza','Tehran'],ko:['Ji-eun','Min-jun','Seoul'],am:['Selam','Dawit','Addis Ababa'],
  th:['Mali','Niran','Bangkok']
}
export const castFor=(code:string)=>casts[code as Lang]??casts.en

export function localTitle(title:string,code:string){
  const city=castFor(code)[2]
  switch(title){
    case 'A first hello': return 'A first hello in '+city
    case 'At the auto stand': return 'Catching a ride in '+city
    case 'The breakfast menu': return 'Breakfast in '+city
    case 'A market bargain': return 'Market day in '+city
    case 'Understanding local idioms': return 'How '+city+' says it'
    default: return title
  }
}

export function hostVoice(code:string,turn:number){
  const pool=turn%2?VOICES.man:VOICES.woman
  const city=castFor(code)[2]
  const seed=Array.from(city).reduce((n,c)=>n*31%65521+c.charCodeAt(0),0)
  return pool[seed%pool.length]!
}
