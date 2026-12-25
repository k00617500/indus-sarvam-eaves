/** True only inside the landing page's preview frame. Nothing is saved or sent there. */
export const isDemo = typeof window !== 'undefined' && window.self !== window.top && new URLSearchParams(location.search).has('demo')
