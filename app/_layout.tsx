import { DeviceLock } from '../src/features/DeviceLock'
import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular'
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader/500Medium'
import { Urbanist_400Regular } from '@expo-google-fonts/urbanist/400Regular'
import { Urbanist_300Light } from '@expo-google-fonts/urbanist/300Light'
import { Urbanist_500Medium } from '@expo-google-fonts/urbanist/500Medium'
import Feather from '@expo/vector-icons/Feather'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { ActivityIndicator, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { useTheme } from '../src/design/theme'
import { installEffects } from '../src/platform/fx'
import { Provider } from '../src/state'

installEffects()

const Loading = () => <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator accessibilityLabel="Loading eaves" /></View>

function Root() {
  const c = useTheme()
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
    <StatusBar style="light" />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'fade' }} />
  </SafeAreaView>
}

export default function Layout() {
  const [ready, failed] = useFonts({ Newsreader_400Regular, Newsreader_500Medium, Urbanist_300Light, Urbanist_400Regular, Urbanist_500Medium, ...Feather.font })
  if (!ready && !failed) return <Loading />
  return <SafeAreaProvider><Provider fallback={<Loading />}><DeviceLock><Root /></DeviceLock></Provider></SafeAreaProvider>
}
