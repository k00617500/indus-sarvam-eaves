import { Tabs as Pills, type Icon } from './ui'
const icons: Record<string, Icon> = {
  Language:'globe',You:'user',Avatar:'image',Voice:'mic',Purposes:'target',Place:'map-pin',Preferences:'sliders',Data:'database',App:'settings',
  today:'calendar', levels:'bar-chart-2', friends:'users', mine:'bookmark', new:'plus', posts:'message-circle', hello:'message-square',
  learn:'book-open', place:'map', all:'globe', letters:'type', phrases:'message-square', greet:'smile', way:'compass', ride:'truck', market:'shopping-bag', food:'coffee', stay:'home', follow:'headphones', help:'life-buoy'
}
export function Tabs<K extends string>({ label, tabs, open, onOpen }: { label: string; tabs: readonly (readonly [K, string])[]; open: K; onOpen: (k: K) => void }) {
  return <Pills label={label} options={tabs.map(([k,name]) => [k,name,icons[k] ?? 'circle'] as const)} value={open} onChange={onOpen} />
}
