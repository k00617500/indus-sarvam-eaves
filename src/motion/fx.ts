/** Tags a view so the web stylesheet can animate it. Phones ignore it. */
export const fx = (name: 'card' | 'glass' | 'swipe' | 'ticker' | 'chips') => ({ dataSet: { fx: name } }) as object
