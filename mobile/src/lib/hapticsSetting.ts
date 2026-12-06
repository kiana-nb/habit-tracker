/** Whether taps vibrate. A module flag, like the language, so haptic() can be called from anywhere. */
let on = true
export const setHapticsOn = (v: boolean) => { on = v }
export const hapticsOn = () => on
