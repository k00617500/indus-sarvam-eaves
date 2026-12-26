import { ScrollStrip } from './ScrollStrip'
import { Button } from './ui'

/** A few parts of one page, one at a time, so it never shows everything at once. */
export function Tabs<K extends string>({ label, tabs, open, onOpen }: { label: string; tabs: readonly (readonly [K, string])[]; open: K; onOpen: (k: K) => void }) {
  return <ScrollStrip label={label} selected={tabs.findIndex(t => t[0] === open)}>
    {tabs.map(([k, name]) => <Button key={k} label={name} selected={open === k} onPress={() => onOpen(k)} />)}
  </ScrollStrip>
}
