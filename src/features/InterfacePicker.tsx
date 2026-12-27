import { Button, Row, T } from '../design/ui'
import { useApp } from '../state'
import { SarvamBrand } from './BuiltWith'

const choices = { en: '🇺🇸 English', fil: '🇵🇭 Filipino', hi: '🇮🇳 हिन्दी', ta:'தமிழ்', bn:'বাংলা', te:'తెలుగు', mr:'मराठी', gu:'ગુજરાતી', kn:'ಕನ್ನಡ', ml:'മലയാളം', pa:'ਪੰਜਾਬੀ', or:'ଓଡ଼ିଆ', as:'অসমীয়া', ur:'اردو', es: '🇪🇸 Español', fr: '🇫🇷 Français', de: '🇩🇪 Deutsch', id: '🇮🇩 Bahasa Indonesia', ja: '🇯🇵 日本語', ko: '🇰🇷 한국어', zh: '🇨🇳 中文', pt: '🇧🇷 Português' }

export function InterfacePicker() {
  const app = useApp()
  return <>
    <SarvamBrand />
    <T kind="heading">App language</T>
    <T kind="small">Language of the whole app</T>
    <Row>{Object.entries(choices).filter(([k])=>k==='en'||Object.keys((require('../content/interface.json') as Record<string,object>)[k]||{}).length>100).map(([code, label]) => <Button key={code} label={label}
      selected={code === (app.data.profile.uiLanguage ?? 'en')}
      onPress={() => app.update(d => ({ ...d, profile: { ...d.profile, uiLanguage: code } }))} />)}</Row>
  </>
}
