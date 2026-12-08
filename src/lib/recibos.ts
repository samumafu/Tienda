const RECIBO_AUTOMATICO = 'tienda:recibo-automatico'
let preferenciaTemporal: boolean | undefined

export function leerReciboAutomatico() {
  try {
    return preferenciaTemporal ?? localStorage.getItem(RECIBO_AUTOMATICO) === 'true'
  } catch {
    return false
  }
}

export function guardarReciboAutomatico(activado: boolean) {
  try {
    localStorage.setItem(RECIBO_AUTOMATICO, String(activado))
    preferenciaTemporal = undefined
  } catch {
    preferenciaTemporal = activado
  }
}
