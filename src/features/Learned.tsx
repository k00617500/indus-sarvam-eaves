import { useRouter } from 'expo-router'
import { View } from 'react-native'
import { DRILL_NAMES, ranked, stateName, steps } from '../core/coach'
import { nameOf } from '../core/languages'
import { topWords } from '../core/learn'
import { LANGUAGES } from '../core/places'
import { useTheme } from '../design/theme'
import { Bar, Button, Card, Row, T } from '../design/ui'
import { useApp } from '../state'

/** What this device has found out about the person, from what they did. */
export function useLearned() {
  const app = useApp(), d = app.data
  const scene = app.recommend(() => .5).scene, state = app.situation(scene), list = ranked(d.coach, state)
  const fixes = Object.entries(d.fixes).flatMap(([said, to]) => Object.entries(to).filter(([was]) => was !== said).map(([was, n]) => ({ said, was, n }))).sort((a, b) => b.n - a.n)
  const words = Object.values(d.words).reduce((n, w) => n + Object.keys(w).length, 0)
  return { state, list, answers: steps(d.coach), fixes, words, taught: d.taught.length, best: list[0]! }
}

/** Short, for Home. */
export function LearnedLine() {
  const l = useLearned(), app = useApp(), router = useRouter()
  const facts = [l.answers && `${l.answers} answers`, l.fixes.length && `${l.fixes.reduce((n, f) => n + f.n, 0)} corrections`, l.taught && `${l.taught} translations you fixed`, l.words && `${l.words} words heard around you`].filter(Boolean)
  return <Card style={{ gap: 12 }}>
    <T kind="heading">{facts.length ? 'Eaves is learning how you learn' : 'Eaves learns as you use it'}</T>
    <T>{facts.length ? `So far from ${facts.join(', ')}.` : 'Practice, correct a language or fix a translation. Each one changes what you see next.'}{l.answers >= 5 ? ` Right now “${DRILL_NAMES[l.best.drill]}” teaches you the most.` : ''}</T>
    <Row><Button icon="cpu" label="See what it learned" onPress={() => router.push('/app/algorithms')} />{l.answers >= 5 && !!app.lang && <Button icon="play" label={DRILL_NAMES[l.best.drill]} onPress={() => router.push('/app/learn')} />}</Row>
  </Card>
}

/** Everything, for Algorithms. */
export function Learned() {
  const l = useLearned(), app = useApp(), c = useTheme(), router = useRouter()
  const top = Math.max(.01, ...l.list.map(x => x.q)), heard = topWords(app.data.words[app.lang] ?? {}, 6)
  return <View style={{ gap: 16 }}>
    <Card tone="violet">
      <T kind="heading">What teaches you most right now</T>
      <T kind="small">{stateName(l.state)}. Reinforcement learning, more exactly Q-learning: a right answer from memory is the reward, a surprising one pays more, and one remembered a day later pays most.</T>
      <View style={{ gap: 10, marginTop: 6 }}>{l.list.map((x, i) => <View key={x.drill} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <T style={{ width: 96 }} color={i ? c.muted : c.ink}>{DRILL_NAMES[x.drill]}</T><Bar value={Math.max(0, x.q / top)} label={DRILL_NAMES[x.drill]} />
        <T kind="small" style={{ width: 96, textAlign: 'right' }}>{x.n ? `${x.q.toFixed(2)} from ${x.n}` : 'first guess'}</T></View>)}</View>
      <T>{l.answers ? `It has learned from ${l.answers} answer${l.answers === 1 ? '' : 's'}. It opens Learn with the best one, and about one time in eight it tries another, in case that works better.` : 'It starts with a guess and changes with every answer in Learn.'}</T>
      <Row><Button kind="primary" icon="play" label="Practice now" onPress={() => router.push('/app/learn')} />{l.answers > 0 && <Button kind="plain" label="Forget this" onPress={() => app.update(() => ({ coach: {} }))} />}</Row>
    </Card>
    <Card>
      <T kind="heading">What you taught it</T>
      {l.fixes.slice(0, 4).map(f => <T key={f.said + f.was}>When it hears {nameOf(f.said) ?? f.said}, it now also considers {nameOf(f.was) ?? f.was}. You corrected this {f.n === 1 ? 'once' : `${f.n} times`}.</T>)}
      {app.data.taught.slice(-4).reverse().map(t => <T key={t.at}>“{t.source}” is “{t.native}” in {nameOf(t.to) ?? t.to}.</T>)}
      {!l.fixes.length && !l.taught && <T kind="small">Correct a language in Listen, or tap Fix it under a translation. Eaves uses your answer from then on.</T>}
      {l.taught > 0 && <Button kind="plain" icon="trash-2" label="Forget the translations I fixed" onPress={() => app.update(() => ({ taught: [] }))} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />}
      {heard.length > 0 && <T kind="small">Heard most in {LANGUAGES[app.lang]}: {heard.map(([w]) => w).join(', ')}. Phrases with these words come first.</T>}
    </Card>
  </View>
}
