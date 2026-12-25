/** Tags a view so the web stylesheet can animate it. Phones ignore it. */
export const fx = (name: 'card' | 'glow' | 'glass' | 'swipe' | 'ticker') => ({ dataSet: { fx: name } }) as object
