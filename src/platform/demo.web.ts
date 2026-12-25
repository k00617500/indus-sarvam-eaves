/** True inside any frame. The app is only ever framed by its own landing page, and an address flag would be lost when the frame reloads. */
export const isDemo = typeof window !== 'undefined' && window.self !== window.top
