export interface Sample { id: string; title: string; about: string; script: string }
/** Three made-up signs for trying Scan without a camera. They are read for real, like any photo. */
export const SAMPLES: Sample[] = [
  { id: 'station', title: 'Station board', about: 'Hindi', script: 'devanagari' },
  { id: 'jeep', title: 'Street sign', about: 'Filipino', script: 'latin' },
  { id: 'menu', title: 'Café menu', about: 'Spanish', script: 'latin' },
]
