import { BlurTargetView, BlurView } from 'expo-blur'
import { useRef, useState, type ComponentRef, type ReactNode } from 'react'
import { Animated, Platform, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native'
import { fx } from '../motion/fx'
import { useIsDark, useTheme } from './theme'

/** Keep the actual scroller behind the glass, including on Android. */
export function GlassPage({ header, children, content, sky, panel, initialHeight = 80 }: {
  header: ReactNode; children: ReactNode; content: ViewStyle; /** Light falling from the top of the page. */ sky?: boolean; /** Sits inside the app's rounded panel. */ panel?: boolean; initialHeight?: number
}) {
  const c = useTheme()
  const dark = useIsDark()
  const target = useRef<ComponentRef<typeof View>>(null)
  const [height, setHeight] = useState(initialHeight)
  const progress = useRef(new Animated.Value(0)).current
  return <View style={{ flex: 1, backgroundColor: panel ? c.panel : c.bg }}>
    <BlurTargetView ref={target} style={{ flex: 1 }}>
      {sky && <View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: 620 }, { [Platform.OS === 'web' ? 'backgroundImage' : 'experimental_backgroundImage']: dark
        ? `linear-gradient(to bottom, #34507A, #1A2B4B 38%, #0A1122 70%, ${panel ? c.panel : c.bg})` : 'linear-gradient(to bottom, #C9DBF4, #E4EDFA 45%, #FFFFFF)' }]} />}
      <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16}
        onScroll={({ nativeEvent: e }) => {
          const room = e.contentSize.height - e.layoutMeasurement.height
          progress.setValue(room > 0 ? Math.max(0, Math.min(1, e.contentOffset.y / room)) : 0)
        }}
        contentContainerStyle={{ paddingTop: height, flexGrow: 1 }}>
        <View style={{ width: '100%', alignSelf: 'center', ...content }}>{children}</View>
      </ScrollView>
    </BlurTargetView>
    <View {...fx('glass')} onLayout={e => setHeight(e.nativeEvent.layout.height)}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: sky ? (dark ? '#2B446C73' : '#D3E1F699') : panel ? c.panel + 'D9' : c.glass, borderBottomWidth: panel ? 0 : 1, borderColor: sky ? c.rim : c.line }}>
      {Platform.OS !== 'web' && <BlurView pointerEvents="none" style={StyleSheet.absoluteFill}
        blurTarget={target} blurMethod="dimezisBlurView" intensity={64} tint={dark ? 'dark' : 'light'} />}
      {header}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', bottom: -1, height: 2, backgroundColor: c.signal,
        width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
    </View>
  </View>
}
