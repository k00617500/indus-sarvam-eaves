const COMMON = new Set(("a about all am an and are at be but by can come could did do does for from get go good had has have he hello help her here hi him his how i if in is it like me my need no not of on one or our out please see she so some thank thanks that the their them there they this to today tomorrow too us want was we what when where which who why will with would yes you your").split(' '))
/** True when most of the words are everyday English ones, so typing English under another language still translates well. */
export function looksEnglish(text: string) {
  const words = text.toLowerCase().match(/[a-z']+/g) ?? []
  return words.length >= 2 && words.filter(w => COMMON.has(w.replace(/'.*$/, ''))).length / words.length >= .5
}
