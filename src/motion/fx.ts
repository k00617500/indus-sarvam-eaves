/** Tags a view so the web stylesheet can animate it. Phones ignore it. */
export const fx = (name: 'glass' | 'card' | 'tilt' | 'swipe' | 'ticker') => ({ dataSet: { fx: name } }) as object
