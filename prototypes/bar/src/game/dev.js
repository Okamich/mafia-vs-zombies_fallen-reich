const key='fallen-reich.dev'
export let devMode=false
try { devMode=localStorage.getItem(key)==='on' } catch { /* Storage may be disabled. */ }

export function setDevMode(enabled        ){
  devMode=enabled
  try { localStorage.setItem(key,enabled?'on':'off') } catch { /* Keep session state. */ }
}

export function outgoingDamage(normal       ){
  return devMode?9999:normal
}
