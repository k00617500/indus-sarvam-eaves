import { useSyncExternalStore } from 'react'
import type { Icon } from './Glyph'

export interface Place { path: string; label: string; icon: Icon }
export interface Group { name: string; icon: Icon; places: Place[] }

/** Every page in the app, in the six groups shown in the menu. */
export const GROUPS: Group[] = [
  { name: 'Discover', icon: 'compass', places: [
    { path: '/app', label: 'Home', icon: 'home' }, { path: '/app/listen', label: 'Listen', icon: 'mic' },
    { path: '/app/scan', label: 'Scan', icon: 'camera' }, { path: '/app/convert', label: 'Convert', icon: 'file-text' }, { path: '/app/translate', label: 'Translate', icon: 'repeat' }, { path: '/app/read-aloud', label: 'Read Aloud', icon: 'volume-2' }, { path: '/app/assistant', label: 'Assistant', icon: 'message-square' }] },
  { name: 'Learn', icon: 'book-open', places: [
    { path: '/app/learn', label: 'Practice', icon: 'book-open' }, { path: '/app/phrasebook', label: 'Phrasebook', icon: 'bookmark' },
    { path: '/app/audiobook', label: 'Audiobook', icon: 'headphones' },
    { path: '/app/signs', label: 'Signs', icon: 'thumbs-up' }] },
  { name: 'Progress', icon: 'bar-chart-2', places: [
    { path: '/app/progress', label: 'Analytics', icon: 'activity' }, { path: '/app/algorithms', label: 'Algorithms', icon: 'cpu' }] },
  { name: 'Maps', icon: 'map', places: [
    { path: '/app/maps', label: 'Map', icon: 'map-pin' }, { path: '/app/guide', label: 'New to this place', icon: 'life-buoy' }, { path: '/app/explore', label: 'Places and languages', icon: 'globe' }] },
  { name: 'Community', icon: 'users', places: [
    { path: '/app/rooms', label: 'Rooms', icon: 'hash' }, { path: '/app/community', label: 'Feed', icon: 'message-circle' }, { path: '/app/friends', label: 'Friends', icon: 'message-square' }, { path: '/app/challenges', label: 'Challenges', icon: 'zap' },
    { path: '/app/leaderboard', label: 'Leaderboard', icon: 'award' }, { path: '/app/journal', label: 'On this device', icon: 'lock' }] },
  { name: 'Profile', icon: 'user', places: [{ path: '/app/settings', label: 'Settings', icon: 'settings' }, { path: '/app/voice', label: 'Your voice', icon: 'mic' }, { path: '/privacy', label: 'Help and privacy', icon: 'shield' }] },
]
export const groupOf = (path: string) => GROUPS.find(g => g.places.some(p => p.path === path)) ?? GROUPS[0]!

let open = true
const watching = new Set<() => void>()
export const toggleMenu = () => { open = !open; watching.forEach(f => f()) }
/** Whether the person keeps the page list open beside the icons. */
export const useMenuOpen = () => useSyncExternalStore(f => { watching.add(f); return () => watching.delete(f) }, () => open, () => open)
