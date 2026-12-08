export function entradaEntera(valor: string): string | null {
  return /^[0-9]*$/.test(valor) ? valor.replace(/^0+(?=[0-9])/, '') : null
}
