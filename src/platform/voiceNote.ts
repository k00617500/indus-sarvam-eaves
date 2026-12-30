/** Recording a voice message is offered in the web app, which is also the installed app. */
export const canRecord = false
export async function recordNote(_limit: number, _done: (note: Note | null, why?: string, full?: boolean) => void): Promise<{ stop: (send: boolean) => void }> { throw new Error('Voice messages work in the web app.') }
export interface Note { data: string; seconds: number }
