import {
  ArrowLeft, ArrowRight, ArrowUp, AudioLines, BookOpen, Bookmark, Camera, ChartNoAxesColumn, Check, ChevronDown, ChevronUp, Compass, Copy,
  CornerDownLeft, CornerUpLeft, Download, Globe, Image, Languages, MapPin, Maximize2, Mic, Moon, RotateCw, Share, Shuffle, SkipForward,
  Square, SquareCheck, Sun, Trash2, UserRound, Volume2, X, type LucideIcon,
} from 'lucide-react-native'

/** One fine-line icon set (Lucide, ISC licence). */
const ICONS = {
  'arrow-left': ArrowLeft, 'arrow-right': ArrowRight, 'arrow-up-circle': ArrowUp, listen: AudioLines, 'book-open': BookOpen, book: BookOpen,
  bookmark: Bookmark, camera: Camera, 'bar-chart-2': ChartNoAxesColumn, check: Check, 'chevron-down': ChevronDown, 'chevron-up': ChevronUp,
  compass: Compass, copy: Copy, 'corner-down-left': CornerDownLeft, 'corner-up-left': CornerUpLeft, download: Download, globe: Globe,
  image: Image, repeat: Languages, 'map-pin': MapPin, maximize: Maximize2, mic: Mic, moon: Moon, 'rotate-cw': RotateCw, share: Share,
  shuffle: Shuffle, 'skip-forward': SkipForward, square: Square, 'check-square': SquareCheck, sun: Sun, 'trash-2': Trash2, user: UserRound,
  'volume-2': Volume2, x: X,
} satisfies Record<string, LucideIcon>
export type IconName = keyof typeof ICONS

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color: string }) {
  const Shape = ICONS[name]
  return <Shape size={size} color={color} strokeWidth={1.6} />
}
