// Erase keys remembered by earlier releases when the user clears their data.
export const clearKey = async () => { sessionStorage.removeItem('sarvam-key'); localStorage.removeItem('sarvam-key') }
