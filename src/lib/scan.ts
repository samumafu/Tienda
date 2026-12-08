export function puedeContarCodigo(
  ultimasLecturas: ReadonlyMap<string, number>,
  codigo: string,
  ahora: number
): boolean {
  const ultima = ultimasLecturas.get(codigo)
  return /^[0-9]+$/.test(codigo) && (ultima === undefined || ahora - ultima >= 2000)
}
