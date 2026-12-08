import { decodificar, redis, transaccionRedis, type TransaccionRedis } from './redis'
import { planificarImportacion, resumirImportacion, validarFilaProducto, type PoliticaDuplicados, type ResultadoImportacion } from './productos-importacion'
import { PRESENTACIONES, type DatosProducto, type Fiado, type Fiador, type Producto, type Venta } from './types'

const PRODUCTOS = 'productos:v2'
const VENTAS = 'ventas:v2'
const FIADOS = 'fiados:v2'
const FIADORES = 'fiadores:v2'
const REGISTROS = 'registros:v2'
const CONTADOR = 'contador_id'
const MIGRACION = 'tienda:migracion:v2'

type ResultadoProducto =
  | { ok: true; producto: Producto }
  | { ok: false; error: string; status: 400 | 404 | 409 }

function esCodigoDeBarras(codigo: unknown): codigo is string {
  return typeof codigo === 'string' && /^\d+$/.test(codigo)
}

const CODIGO_INVALIDO = 'El código de barras debe contener solo dígitos.'
const CODIGO_DUPLICADO = 'El código de barras ya está asignado a otro producto.'

function contadorNumerico(valor: string | null): number {
  const numero = Number(valor ?? 0)
  if (!Number.isSafeInteger(numero) || numero < 0) throw new Error('Contador de productos inválido')
  return numero
}

function arregloAnterior<T>(valor: string | null, llave: string): T[] {
  if (valor === null) return []
  const datos = decodificar<T[]>(valor)
  if (!Array.isArray(datos)) throw new Error(`Se esperaba un arreglo en Redis para ${llave}`)
  return datos
}

function copiarHash<T extends { id: string }>(tx: TransaccionRedis, llave: string, registros: T[]) {
  const ids = new Set<string>()
  for (const registro of registros) {
    if (typeof registro.id !== 'string' || !registro.id || ids.has(registro.id)) {
      throw new Error(`Hay IDs ausentes o repetidos en el respaldo de ${llave}`)
    }
    ids.add(registro.id)
    tx.hset(llave, registro.id, registro)
  }
}

let migracion: Promise<void> | undefined

// La primera operación de datos espera la migración, también en cada instancia de Vercel.
export function inicializarBaseDatos(): Promise<void> {
  migracion ??= transaccionRedis(async tx => {
    if (await tx.get(MIGRACION) === '1') return
    const [productos, ventas, fiados, fiadores, contador] = await Promise.all([
      tx.get('productos').then(dato => arregloAnterior<Producto>(dato, 'productos')),
      tx.get('ventas').then(dato => arregloAnterior<Venta>(dato, 'ventas')),
      tx.get('fiados').then(dato => arregloAnterior<Fiado>(dato, 'fiados')),
      tx.get('fiadores').then(dato => arregloAnterior<Fiador>(dato, 'fiadores')),
      tx.get(CONTADOR)
    ])
    copiarHash(tx, PRODUCTOS, productos)
    copiarHash(tx, FIADOS, fiados)
    copiarHash(tx, FIADORES, fiadores)
    for (const venta of ventas) {
      tx.rpush(VENTAS, venta)
      tx.hset(REGISTROS, `venta:${venta.id}`, true)
    }
    for (const fiado of fiados) tx.hset(REGISTROS, `fiado:${fiado.id}`, true)

    const maxId = productos.reduce((max, p) => {
      const id = Number(p.id)
      return Number.isSafeInteger(id) ? Math.max(max, id) : max
    }, contadorNumerico(contador))
    if (String(maxId) !== contador) tx.set(CONTADOR, String(maxId))
    tx.set(MIGRACION, '1')
  }).catch(error => {
    migracion = undefined
    throw error
  })
  return migracion
}

async function operar<T>(accion: string, respaldo: T, operacion: () => Promise<T>): Promise<T> {
  try {
    await inicializarBaseDatos()
    return await operacion()
  } catch (error) {
    console.error(`Error al ${accion}:`, error)
    return respaldo
  }
}

async function leerHash<T>(llave: string): Promise<T[]> {
  const registros = await redis.hgetall(llave)
  return Object.values(registros).map(decodificar<T>)
}

function ordenarProductos(productos: Producto[]): Producto[] {
  return productos.sort((a, b) => a.id.localeCompare(b.id, 'es', { numeric: true }))
}

export async function obtenerProductos(): Promise<Producto[]> {
  await inicializarBaseDatos()
  return ordenarProductos(await leerHash<Producto>(PRODUCTOS))
}

export async function obtenerSiguienteId(): Promise<number> {
  return operar('obtener contador ID', 1, async () => contadorNumerico(await redis.get(CONTADOR)) + 1)
}

export async function incrementarContadorId(): Promise<number> {
  await inicializarBaseDatos()
  return redis.incr(CONTADOR)
}

export async function guardarProducto(datos: DatosProducto): Promise<ResultadoProducto> {
  const { id, stockAnterior, codigo, quitarCodigo, stock, nombre, descripcion, precio, categoria, presentacion } = datos
  if (codigo !== undefined && !esCodigoDeBarras(codigo)) {
    return { ok: false, error: CODIGO_INVALIDO, status: 400 }
  }
  if (!Number.isSafeInteger(stock) || stock < 0) {
    return { ok: false, error: 'El stock debe ser un número entero mayor o igual a cero.', status: 400 }
  }
  if (presentacion != null && !PRESENTACIONES.includes(presentacion)) {
    return { ok: false, error: 'Elige una presentación válida.', status: 400 }
  }

  await inicializarBaseDatos()
  return transaccionRedis<ResultadoProducto>(async tx => {
    const actual = id ? await tx.hget<Producto>(PRODUCTOS, id) : null
    if (stockAnterior !== undefined && !actual) {
      return { ok: false, error: 'El producto ya no existe.', status: 404 }
    }
    if (actual && stockAnterior !== undefined && stock !== stockAnterior && actual.stock !== stockAnterior) {
      return { ok: false, error: 'El stock cambió. Vuelve a abrir el producto antes de ajustarlo.', status: 409 }
    }
    if (codigo !== undefined) {
      const productos = await tx.hgetall<Producto>(PRODUCTOS)
      if (productos.some(p => p.codigo === codigo && p.id !== actual?.id)) {
        return { ok: false, error: CODIGO_DUPLICADO, status: 409 }
      }
    }

    let idProducto = actual?.id
    if (!idProducto) {
      const contador = contadorNumerico(await tx.get(CONTADOR))
      if (contador === Number.MAX_SAFE_INTEGER) throw new Error('Contador de productos agotado')
      idProducto = String(contador + 1)
      tx.incr(CONTADOR)
    }
    const producto: Producto = {
      id: idProducto,
      nombre,
      descripcion,
      precio,
      stock: actual && stock === stockAnterior ? actual.stock : stock,
      categoria,
      presentacion: presentacion === undefined ? actual?.presentacion : presentacion ?? undefined,
      codigo: codigo ?? (quitarCodigo ? undefined : actual?.codigo)
    }
    tx.hset(PRODUCTOS, idProducto, producto)
    return { ok: true, producto }
  })
}

export async function asignarCodigoProducto(id: string, codigo: unknown): Promise<ResultadoProducto> {
  if (!esCodigoDeBarras(codigo)) return { ok: false, error: CODIGO_INVALIDO, status: 400 }

  await inicializarBaseDatos()
  return transaccionRedis<ResultadoProducto>(async tx => {
    const productos = await tx.hgetall<Producto>(PRODUCTOS)
    const actual = productos.find(p => p.id === id)
    if (!actual) return { ok: false, error: 'El producto ya no existe.', status: 404 }
    if (actual.codigo === codigo) return { ok: true, producto: actual }
    if (actual.codigo) {
      return { ok: false, error: 'El producto ya tiene un código de barras. Vuelve a abrirlo para verlo.', status: 409 }
    }
    if (productos.some(p => p.codigo === codigo)) return { ok: false, error: CODIGO_DUPLICADO, status: 409 }

    const producto = { ...actual, codigo }
    tx.hset(PRODUCTOS, id, producto)
    return { ok: true, producto }
  })
}

export async function importarProductos(entradas: readonly unknown[], politica: PoliticaDuplicados): Promise<ResultadoImportacion> {
  const filas = entradas.map((entrada, indice) => validarFilaProducto(entrada, indice + 1))
  await inicializarBaseDatos()
  return transaccionRedis(async tx => {
    const catalogo = await tx.hgetall<Producto>(PRODUCTOS)
    const plan = planificarImportacion(filas, catalogo, politica)
    const resumen = resumirImportacion(plan)
    let contador = resumen.creados ? contadorNumerico(await tx.get(CONTADOR)) : 0
    if (!Number.isSafeInteger(contador + resumen.creados)) throw new Error('Contador de productos agotado')

    for (const fila of plan) {
      if (fila.accion === 'crear') {
        const id = String(++contador)
        tx.hset(PRODUCTOS, id, { ...fila.producto, id, descripcion: '' })
      } else if (fila.accion === 'actualizar') {
        const producto = { ...fila.existente, precio: fila.producto.precio }
        tx.hset(PRODUCTOS, producto.id, producto)
      }
    }
    // La lectura del contador y la reserva del rango se verifican junto a las escrituras.
    if (resumen.creados) tx.set(CONTADOR, String(contador))
    return {
      ...resumen,
      filasConError: plan.filter(fila => fila.accion === 'error')
        .map(({ fila, errores }) => ({ fila, errores }))
    }
  })
}

export async function eliminarProducto(id: string): Promise<boolean> {
  return operar('eliminar producto', false, async () => {
    await redis.hdel(PRODUCTOS, id)
    return true
  })
}

export async function buscarProductos(termino: string): Promise<Producto[]> {
  const productos = await obtenerProductos()
  const texto = termino.toLowerCase()
  return productos.filter(p =>
    p.nombre.toLowerCase().includes(texto) ||
    p.id.toLowerCase().includes(texto) ||
    p.precio.toString().includes(termino) ||
    p.codigo?.includes(termino) ||
    p.descripcion?.toLowerCase().includes(texto)
  )
}

async function descontarStock(tx: TransaccionRedis, items: { idProducto?: string; cantidad: number }[]) {
  const cantidades = new Map<string, number>()
  for (const { idProducto, cantidad } of items) {
    if (!Number.isSafeInteger(cantidad) || cantidad <= 0) throw new Error('Cantidad de producto inválida')
    if (idProducto) cantidades.set(idProducto, (cantidades.get(idProducto) ?? 0) + cantidad)
  }
  await Promise.all(Array.from(cantidades, async ([id, cantidad]) => {
    const producto = await tx.hget<Producto>(PRODUCTOS, id)
    if (producto) {
      tx.hset(PRODUCTOS, id, { ...producto, stock: Math.max(0, (producto.stock || 0) - cantidad) })
    }
  }))
}

export async function registrarVenta(venta: Venta): Promise<boolean> {
  return operar('registrar venta', false, () => transaccionRedis(async tx => {
    const registro = `venta:${venta.id}`
    if (await tx.hget<boolean>(REGISTROS, registro)) return true
    await descontarStock(tx, venta.items)
    tx.rpush(VENTAS, venta)
    tx.hset(REGISTROS, registro, true)
    return true
  }))
}

export async function obtenerVentas(): Promise<Venta[]> {
  return operar('obtener ventas', [], async () => (await redis.lrange(VENTAS, 0, -1)).map(decodificar<Venta>))
}

export async function guardarFiado(fiado: Fiado): Promise<boolean> {
  return operar('guardar fiado', false, () => transaccionRedis(async tx => {
    const registro = `fiado:${fiado.id}`
    if (await tx.hget<boolean>(REGISTROS, registro)) return true
    if (fiado.fiadorId && !await tx.hget<Fiador>(FIADORES, fiado.fiadorId)) return false

    let productos = fiado.productos
    if (productos.some(p => !p.idProducto)) {
      const catalogo = ordenarProductos(await tx.hgetall<Producto>(PRODUCTOS))
      productos = productos.map(p => {
        if (p.idProducto) return p
        return { ...p, idProducto: catalogo.find(prod => prod.nombre === p.producto)?.id }
      })
    }
    await descontarStock(tx, productos)
    tx.hset(FIADOS, fiado.id, { ...fiado, productos })
    tx.hset(REGISTROS, registro, true)
    return true
  }))
}

export async function obtenerFiados(): Promise<Fiado[]> {
  return operar('obtener fiados', [], () => leerHash<Fiado>(FIADOS))
}

export async function obtenerFiadores(): Promise<Fiador[]> {
  return operar('obtener fiadores', [], () => leerHash<Fiador>(FIADORES))
}

export async function crearFiador(fiador: Fiador): Promise<Fiador | null> {
  return operar<Fiador | null>('crear fiador', null, () => transaccionRedis(async tx => {
    const fiadores = await tx.hgetall<Fiador>(FIADORES)
    const existe = fiadores.find(f => f.id === fiador.id || f.nombre.toLowerCase() === fiador.nombre.toLowerCase())
    if (existe) return existe
    tx.hset(FIADORES, fiador.id, fiador)
    return fiador
  }))
}

export async function actualizarFiador(id: string, cambios: Partial<Fiador>): Promise<Fiador | null> {
  return operar<Fiador | null>('actualizar fiador', null, () => transaccionRedis(async tx => {
    const actual = await tx.hget<Fiador>(FIADORES, id)
    if (!actual) return null
    const actualizado = { ...actual, ...cambios, id }
    tx.hset(FIADORES, id, actualizado)
    return actualizado
  }))
}

export async function eliminarFiador(id: string): Promise<{ ok: boolean; reason?: string }> {
  return operar<{ ok: boolean; reason?: string }>('eliminar fiador', { ok: false }, () => transaccionRedis(async tx => {
    const fiados = await tx.hgetall<Fiado>(FIADOS)
    if (fiados.some(f => f.fiadorId === id)) return { ok: false, reason: 'fiador_with_debts' }
    tx.hdel(FIADORES, id)
    return { ok: true }
  }))
}

export async function registrarAbono(fiadoId: string, monto: number): Promise<boolean> {
  return operar('registrar abono', false, () => transaccionRedis(async tx => {
    const fiado = await tx.hget<Fiado>(FIADOS, fiadoId)
    if (!fiado) return false
    let restante = monto
    const productos = fiado.productos.map(p => {
      const pendiente = p.cantidad * p.valorUnitario - (p.abonado || 0)
      if (restante <= 0 || pendiente <= 0) return p
      const pago = Math.min(restante, pendiente)
      restante -= pago
      return { ...p, abonado: (p.abonado || 0) + pago }
    })
    tx.hset(FIADOS, fiadoId, { ...fiado, productos })
    return true
  }))
}

export async function actualizarFiadoPorId(
  id: string, cambios: Partial<Fiado>, productosAnteriores?: Fiado['productos']
): Promise<boolean> {
  return operar('actualizar fiado', false, () => transaccionRedis(async tx => {
    const actual = await tx.hget<Fiado>(FIADOS, id)
    if (!actual) return false
    if (productosAnteriores && JSON.stringify(actual.productos) !== JSON.stringify(productosAnteriores)) {
      return false
    }
    if (cambios.fiadorId && cambios.fiadorId !== actual.fiadorId &&
      !await tx.hget<Fiador>(FIADORES, cambios.fiadorId)) return false
    tx.hset(FIADOS, id, { ...actual, ...cambios, id })
    return true
  }))
}

export async function eliminarFiado(id: string): Promise<boolean> {
  return operar('eliminar fiado', false, async () => {
    await redis.hdel(FIADOS, id)
    return true
  })
}
