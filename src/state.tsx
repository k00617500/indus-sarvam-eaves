import { familiarCode } from './content/episodes'
import { InterfaceContext } from './design/locale'
import { clearPin } from './platform/devicePin'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { PACKS, PHRASES, SCENE_IDS, SCENES, type Phrase, type Said, type Scene } from './content/phrases'
import { restingStreak } from './core/daily'
import { chooseDrill, learnStep, reward, stateOf, type Drill } from './core/coach'
import { addFix } from './core/fixes'
import { clearLanguageProgress, dayKey, EMPTY, focusLanguages, parseData, PURPOSES, type Data, type Mode } from './core/data'
import { BKT, believe, countWords, pickScene, trace, type Hearing } from './core/learn'
import { priorFor } from './core/cities'
import { LANGUAGES, isLang, type Lang } from './core/places'
import { clearKey } from './platform/secret'
import { setVoice, setAccent } from './core/voices'
import { wiped } from './core/wipe'
import { fits } from './core/identify'
import { forgetOwn, loadOwn } from './features/myVoice'
import { player } from './features/tracks'
import { demoData, demoPosts, personaOf } from './core/demoData'
import { demoAccount, leaveDemo } from './platform/account'
import { isDemo } from './platform/demo'
import { setPin } from './platform/devicePin'
import { setSound } from './platform/sound'
import { loadData, savePosts, saveData, wipeData } from './platform/storage'
import { clearDownloads } from './platform/downloads'
import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { nameOf } from './core/languages'
import { LEVELS } from './core/ladder'

const LANGS = Object.keys(LANGUAGES) as Lang[]
export const MASTERED = 0.9

function useStore() {
  const [data, setData] = useState<Data | null>(null)
  const [storageError, setStorageError] = useState('')
  const [focusRequest, setFocusRequest] = useState<Lang | ''>('')
  const [focusDelete, setFocusDelete] = useState<Lang | ''>('')
  /** False after a failed or unreadable load, so we never write over data we could not read. */
  const [canSave, setCanSave] = useState(true)
  useEffect(() => {
    void (async () => {
      try {
        if (isDemo) return setData(demoData(Date.now()))
        let raw = await loadData()
        // The demo account is filled the first time it is opened, with its PIN.
        const persona = personaOf(demoAccount())
        if (!raw && persona) {
          raw = JSON.stringify(demoData(Date.now(), persona))
          await saveData(raw); await savePosts(JSON.stringify(demoPosts(Date.now(), persona))); await setPin(persona.pin)
        }
        const saved = parseData(raw)
        if (raw && !saved) { setCanSave(false); setStorageError('Your saved progress could not be read, so it is left untouched and nothing new is being saved.') }
        const last = saved?.attempts.at(-1)?.lang
        setData(saved && !saved.profile.target && last && isLang(last) && last !== 'en' ? { ...saved, profile: { ...saved.profile, target: last, targets: focusLanguages(last, saved.profile.targets) } } : saved ?? EMPTY)
      } catch {
        setCanSave(false); setStorageError('This device is not letting eaves read or save progress.')
        setData(EMPTY)
      }
    })()
  }, [])
  useEffect(() => { if (data && canSave) void saveData(JSON.stringify(data)).catch(() => setStorageError('Could not save your progress.')) }, [data, canSave])

  useEffect(()=>{if(data)void loadOwn()},[!!data])
  setVoice(data?.profile.voice)
  setAccent(data?[data.profile.native,...data.profile.also].map(k=>familiarCode(k)??''):[],data?.profile.nationality)
  useEffect(() => { if (data) setSound(data.sound) }, [data?.sound])

  const belief = useMemo(() => { if (!data) return []; const prior = priorFor(data.profile.place); return believe(prior, [...new Set([...LANGS, ...Object.keys(prior) as Lang[]])], data.heard) }, [data?.profile.place, data?.heard])
  if (!data) return null

  const update = (fn: (d: Data) => Partial<Data>) => {
    const requested = fn(data).profile?.target
    if (requested && !data.profile.targets.includes(requested) && data.profile.targets.length >= 3) {
      setFocusRequest(requested); setFocusDelete(''); return
    }
    setData(d => {
    const next = { ...d!, ...fn(d!) }
    return { ...next, profile: { ...next.profile, targets: focusLanguages(next.profile.target, next.profile.targets) } }
    })
  }
  const allFinished = data.profile.targets.length === 3 && data.profile.targets.every(l => (data.ladder[l]?.stars[LEVELS] ?? 0) > 0)
  function replaceFocus(old: Lang, removeProgress: boolean) {
    if (!focusRequest) return
    setData(d => {
      if (!d) return d
      const next: Data = { ...d, profile: { ...d.profile, target: focusRequest, targets: d.profile.targets.map(l => l === old ? focusRequest : l) } }
      if (!removeProgress) return next
      return clearLanguageProgress(next, old)
    })
    setFocusRequest(''); setFocusDelete('')
  }
  /** Without a chosen language, never teach English to someone who is reading it. */
  const lang: Lang = data.profile.target || (belief.find(b => b.lang !== 'en') ?? belief[0]!).lang
  const skill = (id: string, mode: Mode) => data.skills[`${lang}:${id}:${mode}`]
  const mastery = (id: string, mode: Mode) => skill(id, mode)?.p ?? BKT.start
  const said = (p: Phrase): Said | undefined => PACKS[lang]?.[p.id] ?? data.book[`${lang}:${p.id}`]
  /** Tried at least once and not yet solid. */
  const due = (id: string) => (['recognise', 'produce'] as Mode[]).some(m => (skill(id, m)?.tries ?? 0) > 0 && mastery(id, m) < MASTERED)
  const goalScenes = data.profile.purposes.flatMap(p => PURPOSES[p]?.scenes ?? [])
  const mine = data.attempts.filter(a => a.lang === lang)

  /** What the scene choice looks at. */
  function sceneInfo() {
    const last = mine.at(-1)?.scene
    return SCENE_IDS.map(scene => {
      const inScene = PHRASES.filter(p => p.scene === scene)
      return { scene, due: inScene.filter(p => due(p.id)).length, total: inScene.length, goal: goalScenes.includes(scene), last: scene === last }
    })
  }
  function recommend(random = Math.random): { scene: Scene; why: string } {
    const info = sceneInfo()
    // Every third episode, go straight to whatever is weakest so easy scenes cannot crowd it out.
    const weakest = [...info].sort((a, b) => b.due - a.due)[0]!
    const scene = weakest.due && mine.length % 3 === 2 ? weakest.scene : pickScene(info, data!.scenes[lang] ?? {}, random)
    const s = info.find(i => i.scene === scene)!
    const why = s.due ? `${s.due} ${SCENES[scene].toLowerCase()} phrase${s.due > 1 ? 's are' : ' is'} due for review.`
      : s.goal ? 'It fits what you came here for.' : 'You have not tried it much yet.'
    return { scene, why }
  }

  /** Days with any practice or points, for the streak and its flames. */
  const activeDays = new Set([...data.attempts.map(a => dayKey(a.at)), ...Object.keys(data.days).filter(k => data.days[k]!.xp > 0)])
  /** How things stand in one scene, which is what the coach decides on. */
  const situation = (scene: Scene, d: Data = data!) => {
    const list = PHRASES.filter(p => p.scene === scene)
    const known = list.reduce((n, p) => n + Math.max(...(['recognise', 'produce'] as Mode[]).map(m => d.skills[`${lang}:${p.id}:${m}`]?.p ?? 0)), 0) / list.length
    return stateOf(known, d.attempts.filter(a => a.lang === lang).slice(-5).map(a => a.correct && !a.assisted))
  }

  return {
    situation, drillFor: (scene: Scene) => chooseDrill(data.coach, situation(scene)),
    data, update, belief, lang, storageError, mastery, said, due, recommend, sceneInfo,
    focusRequest, focusDelete, setFocusRequest, setFocusDelete, allFinished, replaceFocus,
    introduced: new Set(mine.map(a => a.id)).size,
    mastered: PHRASES.filter(p => mastery(p.id, 'produce') >= MASTERED || mastery(p.id, 'recognise') >= MASTERED).length,
    dueCount: PHRASES.filter(p => due(p.id)).length,
    activeDays, streak: restingStreak([...activeDays], dayKey(Date.now())).days,
    /** An answer given after a reveal is recorded but never counts as remembering it. */
    practice(id: string, mode: Mode, correct: boolean, scene: Scene | null, assisted = false, picked?: string, drill?: Drill) {
      update(d => {
        const k = `${lang}:${id}:${mode}`, at = Date.now()
        const was = d.skills[k] ?? { p: BKT.start, tries: 0, last: 0, v: BKT.version }
        const good = correct && !assisted
        const beta = (scene && d.scenes[lang]?.[scene]) || { a: 1, b: 1 }
        const next = {
          // The first practice settles the language, so a later guess from what was heard cannot hide this progress.
          profile: d.profile.target || lang === 'en' ? d.profile : { ...d.profile, target: lang, targets: [...new Set([...d.profile.targets, lang])] },
          skills: { ...d.skills, [k]: { p: assisted && correct ? was.p : trace(was.p, good), tries: was.tries + 1, last: at, v: BKT.version } },
          attempts: [...d.attempts, { id, lang, mode, correct, assisted, scene, at, was: was.p, picked, drill }].slice(-1000),
          scenes: scene ? { ...d.scenes, [lang]: { ...d.scenes[lang], [scene]: { a: beta.a + +good, b: beta.b + +!good } } } : d.scenes,
        }
        if (!drill || !scene) return next
        const pay = reward({ correct, assisted, was: was.p, drill, gapHours: was.last ? (at - was.last) / 3_600_000 : 0 })
        return { ...next, coach: learnStep(d.coach, situation(scene, d), drill, pay, situation(scene, { ...d, ...next })) }
      })
    },
    heardClip(h: Hearing, transcript: string) {
      update(d => ({
        heard: [...d.heard, h].slice(-20),
        words: isLang(h.language) && fits(h.language, transcript) ? { ...d.words, [h.language]: countWords(d.words[h.language] ?? {}, transcript) } : d.words,
      }))
    },
    /** The person corrected the last clip. Trust them, and remember the mix-up. */
    correctHeard(detected: string, actual: string, transcript: string) {
      update(d => ({
        heard: [...d.heard.slice(0, -1), { language: actual, probability: 0.99 }],
        fixes: detected ? addFix(d.fixes, detected, actual) : d.fixes,
        words: isLang(actual) && fits(actual, transcript) ? { ...d.words, [actual]: countWords(d.words[actual] ?? {}, transcript) } : d.words,
      }))
    },
    /** The person said the detection was right, which counts as much as a correction. */
    confirmHeard(detected: string, actual: string) { update(d => ({ fixes: addFix(d.fixes, detected, actual) })) },
    async erase() { if (isDemo) return setData(demoData(Date.now())); if (demoAccount()) { await wipeData(); return leaveDemo() } await clearKey(); await wipeData(); await clearPin(); forgetOwn(); wiped(); player.stop(); await clearDownloads(); setCanSave(true); setStorageError(''); setData(EMPTY) },
  }
}
export type Store = NonNullable<ReturnType<typeof useStore>>
const Ctx = createContext<Store | null>(null)
export const useApp = () => useContext(Ctx)!
export function Provider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const store = useStore()
  const target=store?.lang || ''
  useEffect(()=>{
    if(typeof document==='undefined')return
    document.documentElement.dataset.learning=target
    document.dispatchEvent(new Event('eaves-language'))
  },[target])
  const button = (label: string, run: () => void, danger = false) => <Pressable accessibilityRole="button" onPress={run} style={{padding:14,borderRadius:12,borderWidth:1,borderColor:danger?'#ff8a73':'#454650',backgroundColor:'#212232'}}><Text style={{color:danger?'#ff8a73':'#fff',fontSize:16}}>{label}</Text></Pressable>
  return store ? <Ctx.Provider value={store}><InterfaceContext.Provider value={store.data.profile.uiLanguage || 'en'}>{children}
    <Modal transparent visible={!!store.focusRequest} animationType="fade" onRequestClose={()=>store.setFocusRequest('')}>
      <View style={{flex:1,backgroundColor:'#000b',justifyContent:'center',alignItems:'center',padding:20}}>
        <ScrollView style={{width:'100%',maxWidth:460,maxHeight:'85%',flexGrow:0,backgroundColor:'#0e0f13',borderColor:'#454650',borderWidth:1,borderRadius:20}} contentContainerStyle={{padding:20,gap:12}}>
          <Text accessibilityRole="header" style={{color:'#fff',fontSize:22,fontWeight:'600'}}>Focus on three languages</Text>
          {!store.focusDelete ? <>
            <Text style={{color:'#c6c6d6',fontSize:16}}>To start {nameOf(store.focusRequest) || store.focusRequest}, finish level 50 in all three focus languages, or delete one language’s learning progress to make room.</Text>
            {store.data.profile.targets.map(l => button(store.allFinished ? `Keep progress and replace ${nameOf(l) || l}` : `Delete ${nameOf(l) || l} progress`,()=>store.allFinished?store.replaceFocus(l,false):store.setFocusDelete(l),!store.allFinished))}
          </> : <>
            <Text style={{color:'#c6c6d6',fontSize:16}}>Delete {nameOf(store.focusDelete) || store.focusDelete} levels, attempts, skill estimates and word counts? This cannot be undone. Saved phrases, translations and shared totals remain.</Text>
            {button('Confirm delete and add language',()=>store.replaceFocus(store.focusDelete as Lang,true),true)}
            {button('Go back',()=>store.setFocusDelete(''))}
          </>}
          {button('Cancel',()=>{store.setFocusRequest('');store.setFocusDelete('')})}
        </ScrollView>
      </View>
    </Modal>
  </InterfaceContext.Provider></Ctx.Provider> : <>{fallback}</>
}
