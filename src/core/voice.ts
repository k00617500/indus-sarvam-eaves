/** Which device voice tag to look for. Exact subtags, so "ko" never catches Konkani ("kok"). */
export const voiceCode = (lang: string) => ({ 'od-IN': 'or', tl: 'fil', arz: 'ar', yue: 'zh-HK' } as Record<string, string>)[lang] ?? lang.split('-')[0]!
export function matchesVoice(voice: string, lang: string): boolean {
  const have = voice.replace('_', '-'), want = voiceCode(lang)
  return have === want || have.split('-')[0] === want
}
