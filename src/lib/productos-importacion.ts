import { normalizeText } from './search'
import { CATEGORIAS, type Categoria, type Producto } from './types'

const COLUMNAS = ['nombre', 'categoria', 'precio', 'stock', 'codigo'] as const
const REQUERIDAS = COLUMNAS.filter(columna => columna !== 'codigo')

export type PoliticaDuplicados = 'omitir' | 'actualizar'
type Columna = (typeof COLUMNAS)[number]
type ValoresCSV = Record<Columna, string>
type ProductoImportable = Pick<Producto, 'nombre' | 'precio' | 'stock' | 'codigo'> & { categoria: Categoria }

type FilaImportacion = {
  fila: number
  valores: ValoresCSV
  producto: ProductoImportable | null
  advertencia?: string
  errores: string[]
}

type Accion =
  | { accion: 'error' }
  | { accion: 'crear'; producto: ProductoImportable }
  | { accion: 'omitir' | 'actualizar'; producto: ProductoImportable; existente: Producto }

export type FilaPlanificada = FilaImportacion & Accion
export type ResumenImportacion = { creados: number; actualizados: number; omitidos: number; errores: number }
export type ResultadoImportacion = ResumenImportacion & { filasConError: { fila: number; errores: string[] }[] }

function limpiar(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ') : ''
}

function entero(valor: unknown): number | null {
  if (typeof valor === 'string') {
    const texto = limpiar(valor).replace(/^\$\s*/, '')
    if (!/^\d+$/.test(texto) && !/^\d{1,3}(\.\d{3})+$/.test(texto)) return null
    valor = Number(texto.replace(/\./g, ''))
  }
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 0 ? valor : null
}

export function validarFilaProducto(entrada: unknown, numeroFila: number, errorCSV?: string): FilaImportacion {
  const datos = entrada && typeof entrada === 'object' && !Array.isArray(entrada)
    ? entrada as Record<string, unknown>
    : {}
  const fila = typeof datos.fila === 'number' && Number.isSafeInteger(datos.fila) && datos.fila > 0
    ? datos.fila
    : numeroFila
  const valores: ValoresCSV = {
    nombre: limpiar(datos.nombre),
    categoria: limpiar(datos.categoria),
    precio: typeof datos.precio === 'number' ? String(datos.precio) : limpiar(datos.precio),
    stock: typeof datos.stock === 'number' ? String(datos.stock) : limpiar(datos.stock),
    codigo: limpiar(datos.codigo)
  }
  const precio = entero(datos.precio)
  const stock = entero(datos.stock)
  const errores = errorCSV ? [errorCSV] : []
  if (!valores.nombre) errores.push('El nombre está vacío.')
  if (precio === null) errores.push('El precio debe ser un entero mayor o igual a cero.')
  if (stock === null) errores.push('El stock debe ser un entero mayor o igual a cero.')
  if ((datos.codigo !== undefined && typeof datos.codigo !== 'string') || /[^0-9]/.test(valores.codigo)) {
    errores.push('El código debe contener solo dígitos.')
  }
  const categoria = CATEGORIAS.find(valor => normalizeText(valor) === normalizeText(valores.categoria))
  const advertencia = categoria ? undefined : 'Categoría desconocida. Se usará Otros.'
  const producto = !errores.length && precio !== null && stock !== null
    ? { nombre: valores.nombre, categoria: categoria ?? 'Otros', precio, stock, codigo: valores.codigo || undefined }
    : null
  return { fila, valores, producto, advertencia, errores }
}

function separadorDeCabecera(texto: string): ',' | ';' {
  let comillas = false
  let comas = 0
  let puntosYComas = 0
  for (const caracter of texto.trimStart()) {
    if (caracter === '"') comillas = !comillas
    if (!comillas) {
      if (caracter === '\n') break
      if (caracter === ',') comas++
      if (caracter === ';') puntosYComas++
    }
  }
  return puntosYComas > comas ? ';' : ','
}

function leerRegistrosCSV(texto: string) {
  const separador = separadorDeCabecera(texto)
  const filas: { numero: number; celdas: string[]; error?: string }[] = []
  let celdas: string[] = []
  let celda = ''
  let estado: 'texto' | 'entreComillas' | 'cerrada' = 'texto'
  let error: string | undefined
  let linea = 1
  let inicioFila = 1

  for (let indice = 0; indice < texto.length; indice++) {
    const caracter = texto[indice]
    if (estado === 'entreComillas') {
      if (caracter === '"') {
        if (texto[indice + 1] === '"') { celda += '"'; indice++ }
        else estado = 'cerrada'
      } else {
        celda += caracter
        if (caracter === '\n') linea++
      }
      continue
    }
    if (caracter === separador || caracter === '\n') {
      celdas.push(celda)
      celda = ''
      estado = 'texto'
      if (caracter === '\n') {
        if (celdas.length > 1 || celdas[0].trim() || error) filas.push({ numero: inicioFila, celdas, error })
        celdas = []
        error = undefined
        inicioFila = ++linea
      }
      continue
    }
    if (estado === 'cerrada') {
      if (/\s/.test(caracter)) continue
      error = 'Hay texto después de cerrar las comillas de una celda.'
      estado = 'texto'
    }
    if (caracter === '"' && !celda.trim()) {
      estado = 'entreComillas'
      celda = ''
    } else {
      if (caracter === '"') error = 'Las comillas de una celda están mal colocadas.'
      celda += caracter
    }
  }
  if (estado === 'entreComillas') error = 'Una celda tiene comillas sin cerrar.'
  if (celdas.length || celda.trim() || error) filas.push({ numero: inicioFila, celdas: [...celdas, celda], error })
  return filas
}

export function analizarCSV(contenido: string): { filas: FilaImportacion[]; error?: string } {
  const [cabecera, ...registros] = leerRegistrosCSV(contenido.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'))
  if (!cabecera) return { filas: [], error: 'El CSV está vacío.' }
  if (cabecera.error) return { filas: [], error: 'Revisa las comillas de la cabecera.' }
  const columnas = cabecera.celdas.map(normalizeText)
  const faltantes = REQUERIDAS.filter(columna => !columnas.includes(columna))
  if (faltantes.length) return { filas: [], error: `Faltan las columnas ${faltantes.join(', ')}.` }
  if (COLUMNAS.some(columna => columnas.indexOf(columna) !== columnas.lastIndexOf(columna))) {
    return { filas: [], error: 'La cabecera contiene columnas repetidas.' }
  }
  if (!registros.length) return { filas: [], error: 'Agrega al menos una fila debajo de la cabecera.' }

  const posiciones = COLUMNAS.map(columna => [columna, columnas.indexOf(columna)] as const)
  const codigoAlFinal = columnas.at(-1) === 'codigo'
  const filas = registros.map(({ numero, celdas, error }) => {
    const entrada = Object.fromEntries(posiciones.map(([columna, indice]) => [columna, celdas[indice] ?? '']))
    const anchoCorrecto = celdas.length === columnas.length || (codigoAlFinal && celdas.length === columnas.length - 1)
    return validarFilaProducto(entrada, numero, error ?? (anchoCorrecto ? undefined : 'La cantidad de columnas no coincide con la cabecera.'))
  })
  return { filas }
}

export function planificarImportacion(filas: readonly FilaImportacion[], catalogo: readonly Producto[], politica: PoliticaDuplicados): FilaPlanificada[] {
  const porCodigo = new Map<string, Producto | null>()
  const porNombre = new Map<string, Producto | null>()
  for (const producto of catalogo) {
    const nombre = normalizeText(producto.nombre)
    if (producto.codigo) porCodigo.set(producto.codigo, porCodigo.has(producto.codigo) ? null : producto)
    porNombre.set(nombre, porNombre.has(nombre) ? null : producto)
  }
  const codigosDelArchivo = new Map<string, number>()
  const nombresDelArchivo = new Map<string, number>()
  for (const { valores } of filas) {
    const nombre = normalizeText(valores.nombre)
    if (valores.codigo) codigosDelArchivo.set(valores.codigo, (codigosDelArchivo.get(valores.codigo) ?? 0) + 1)
    if (nombre) nombresDelArchivo.set(nombre, (nombresDelArchivo.get(nombre) ?? 0) + 1)
  }
  const destinos = new Map<string, number>()
  const plan = filas.map<FilaPlanificada>(fila => {
    const { producto, valores } = fila
    const nombre = normalizeText(valores.nombre)
    const errores = [...fila.errores]
    if ((codigosDelArchivo.get(valores.codigo) ?? 0) > 1) errores.push('El código se repite en el archivo.')
    if (!valores.codigo && (nombresDelArchivo.get(nombre) ?? 0) > 1) errores.push('El nombre se repite en el archivo. Indica un código para identificar esta fila.')
    if (errores.length || !producto) return { ...fila, accion: 'error', errores }

    const existente = producto.codigo ? porCodigo.get(producto.codigo) : porNombre.get(nombre)
    if (existente === null) {
      const error = producto.codigo
        ? 'Hay varios productos del catálogo con ese código.'
        : 'Hay varios productos con ese nombre. Indica el código del producto.'
      return { ...fila, accion: 'error', errores: [error] }
    }
    if (!existente) return { ...fila, accion: 'crear', producto }
    destinos.set(existente.id, (destinos.get(existente.id) ?? 0) + 1)
    return { ...fila, accion: politica, producto, existente }
  })
  return plan.map(fila => {
    if ((fila.accion === 'actualizar' || fila.accion === 'omitir') && (destinos.get(fila.existente.id) ?? 0) > 1) {
      return { ...fila, accion: 'error', errores: ['Varias filas apuntan al mismo producto.'] }
    }
    return fila
  })
}

export function resumirImportacion(filas: readonly FilaPlanificada[]): ResumenImportacion {
  const conteo = { crear: 0, actualizar: 0, omitir: 0, error: 0 }
  for (const fila of filas) conteo[fila.accion]++
  return { creados: conteo.crear, actualizados: conteo.actualizar, omitidos: conteo.omitir, errores: conteo.error }
}
