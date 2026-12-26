/** Tags a view so the web stylesheet can animate it. Phones ignore it. */
export const fx = (name: 'glass' | 'card' | 'tilt' | 'swipe' | 'ticker') => ({ dataSet: { fx: name } }) as object
/** The small hover movements. Each name is drawn by the web stylesheet and does nothing on phones. */
export const act = (name: 'relay' | 'roll' | 'word' | 'letter' | 'fill' | 'trace' | 'brackets' | 'sent' | 'hop' | 'pen' | 'develop' | 'halo' | 'box') => ({ dataSet: { act: name } }) as object
