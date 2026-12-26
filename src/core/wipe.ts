/** Things to forget when a person deletes all their data. */
const jobs = new Set<() => void>()
export const onWipe = (job: () => void) => { jobs.add(job) }
export const wiped = () => { jobs.forEach(j => j()); try { globalThis.localStorage?.removeItem('eaves-location') } catch { /* no storage here */ } }
