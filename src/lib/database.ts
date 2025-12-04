import { redis } from './redis'
import { Producto, Venta, Fiado, Fiador } from './types'

const PRODUCTOS_KEY = 'productos'
const CONTADOR_ID_KEY = 'contador_id'
const VENTAS_KEY = 'ventas'
const FIADOS_KEY = 'fiados'
const FIADORES_KEY = 'fiadores'

// Obtener todos los productos
export async function obtenerProductos(): Promise<Producto[]> {
  try {
    const productos = await redis.get<Producto[]>(PRODUCTOS_KEY)
    return productos || []
  } catch (error) {
    console.error('Error al obtener productos:', error)
    return []
  }
}

// Obtener el siguiente ID disponibles
export async function obtenerSiguienteId(): Promise<number> {
  try {
    const contador = await redis.get<number>(CONTADOR_ID_KEY)
    return contador || 1
  } catch (error) {
    console.error('Error al obtener contador ID:', error)
    return 1
  }
}

// Incrementar el contador de ID
export async function incrementarContadorId(): Promise<number> {
  try {
    const nuevoId = await redis.incr(CONTADOR_ID_KEY)
    return nuevoId
  } catch (error) {
    console.error('Error al incrementar contador ID:', error)
    // Si falla, obtener el siguiente ID manualmente
    const productos = await obtenerProductos()
    const maxId = productos.reduce((max, p) => Math.max(max, parseInt(p.id) || 0), 0)
    const nuevoId = maxId + 1
    await redis.set(CONTADOR_ID_KEY, nuevoId + 1)
    return nuevoId
  }
}

// Guardar un producto (crear o actualizar)
export async function guardarProducto(producto: Producto): Promise<boolean> {
  try {
    const productos = await obtenerProductos()
    const indiceExistente = productos.findIndex(p => p.id === producto.id)
    
    if (indiceExistente >= 0) {
      // Actualizar producto existente
      productos[indiceExistente] = producto
    } else {
      // Agregar nuevo producto
      productos.push(producto)
    }
    
    await redis.set(PRODUCTOS_KEY, productos)
    return true
  } catch (error) {
    console.error('Error al guardar producto:', error)
    return false
  }
}

// Eliminar un producto
export async function eliminarProducto(id: string): Promise<boolean> {
  try {
    const productos = await obtenerProductos()
    const productosFiltrados = productos.filter(p => p.id !== id)
    
    await redis.set(PRODUCTOS_KEY, productosFiltrados)
    return true
  } catch (error) {
    console.error('Error al eliminar producto:', error)
    return false
  }
}

// Buscar productos
export async function buscarProductos(termino: string): Promise<Producto[]> {
  try {
    const productos = await obtenerProductos()
    const terminoLower = termino.toLowerCase()
    
    return productos.filter(p =>
      p.nombre.toLowerCase().includes(terminoLower) ||
      p.id.toLowerCase().includes(terminoLower) ||
      p.precio.toString().includes(termino) ||
      (p.descripcion && p.descripcion.toLowerCase().includes(terminoLower))
    )
  } catch (error) {
    console.error('Error al buscar productos:', error)
    return []
  }
}

// Inicializar la base de datos (establecer contador si no existe)
export async function inicializarBaseDatos(): Promise<void> {
  try {
    const contador = await redis.get(CONTADOR_ID_KEY)
    if (contador === null) {
      await redis.set(CONTADOR_ID_KEY, 1)
    }
    
    const productos = await redis.get(PRODUCTOS_KEY)
    if (productos === null) {
      await redis.set(PRODUCTOS_KEY, [])
    }
    const ventas = await redis.get(VENTAS_KEY)
    if (ventas === null) {
      await redis.set(VENTAS_KEY, [])
    }
    const fiados = await redis.get(FIADOS_KEY)
    if (fiados === null) {
      await redis.set(FIADOS_KEY, [])
    }
    const fiadores = await redis.get(FIADORES_KEY)
    if (fiadores === null) {
      await redis.set(FIADORES_KEY, [])
    }
  } catch (error) {
    console.error('Error al inicializar base de datos:', error)
  }
}

// Registrar una venta y restar stock
export async function registrarVenta(venta: Venta): Promise<boolean> {
  try {
    const productos = await obtenerProductos()
    for (const item of venta.items) {
      const idx = productos.findIndex(p => p.id === item.idProducto)
      if (idx >= 0) {
        const nuevoStock = Math.max(0, (productos[idx].stock || 0) - item.cantidad)
        productos[idx] = { ...productos[idx], stock: nuevoStock }
      }
    }
    await redis.set(PRODUCTOS_KEY, productos)
    const ventas = await redis.get<Venta[]>(VENTAS_KEY) || []
    await redis.set(VENTAS_KEY, [...ventas, venta])
    return true
  } catch (error) {
    console.error('Error al registrar venta:', error)
    return false
  }
}

export async function obtenerVentas(): Promise<Venta[]> {
  try {
    const ventas = await redis.get<Venta[]>(VENTAS_KEY)
    return ventas || []
  } catch (error) {
    console.error('Error al obtener ventas:', error)
    return []
  }
}

// Guardar un fiado (resta stock y registra deuda)
export async function guardarFiado(fiado: Fiado): Promise<boolean> {
  try {
    const productos = await obtenerProductos()
    for (const item of fiado.productos) {
      const prod = productos.find(p => p.nombre === item.producto)
      if (prod) {
        prod.stock = Math.max(0, (prod.stock || 0) - item.cantidad)
      }
    }
    await redis.set(PRODUCTOS_KEY, productos)
    const fiados = await redis.get<Fiado[]>(FIADOS_KEY) || []
    await redis.set(FIADOS_KEY, [...fiados, fiado])
    return true
  } catch (error) {
    console.error('Error al guardar fiado:', error)
    return false
  }
}

export async function obtenerFiados(): Promise<Fiado[]> {
  try {
    const fiados = await redis.get<Fiado[]>(FIADOS_KEY)
    return fiados || []
  } catch (error) {
    console.error('Error al obtener fiados:', error)
    return []
  }
}

export async function obtenerFiadores(): Promise<Fiador[]> {
  try {
    const fiadores = await redis.get<Fiador[]>(FIADORES_KEY)
    return fiadores || []
  } catch (error) {
    console.error('Error al obtener fiadores:', error)
    return []
  }
}

export async function crearFiador(fiador: Fiador): Promise<Fiador | null> {
  try {
    const fiadores = await obtenerFiadores()
    const existe = fiadores.find(f => f.nombre.toLowerCase() === fiador.nombre.toLowerCase())
    if (existe) return existe
    const nuevo = { ...fiador }
    await redis.set(FIADORES_KEY, [...fiadores, nuevo])
    return nuevo
  } catch (error) {
    console.error('Error al crear fiador:', error)
    return null
  }
}

export async function actualizarFiador(id: string, cambios: Partial<Fiador>): Promise<Fiador | null> {
  try {
    const fiadores = await obtenerFiadores()
    const idx = fiadores.findIndex(f => f.id === id)
    if (idx < 0) return null
    const actualizado = { ...fiadores[idx], ...cambios }
    fiadores[idx] = actualizado
    await redis.set(FIADORES_KEY, fiadores)
    return actualizado
  } catch (error) {
    console.error('Error al actualizar fiador:', error)
    return null
  }
}

export async function eliminarFiador(id: string): Promise<{ ok: boolean; reason?: string }> {
  try {
    const fiados = await obtenerFiados()
    const tieneDeudas = fiados.some(f => f.fiadorId === id)
    if (tieneDeudas) {
      return { ok: false, reason: 'fiador_with_debts' }
    }
    const fiadores = await obtenerFiadores()
    const restantes = fiadores.filter(f => f.id !== id)
    await redis.set(FIADORES_KEY, restantes)
    return { ok: true }
  } catch (error) {
    console.error('Error al eliminar fiador:', error)
    return { ok: false }
  }
}

export async function registrarAbono(fiadoId: string, monto: number): Promise<boolean> {
  try {
    const fiados = await obtenerFiados()
    const idx = fiados.findIndex(f => f.id === fiadoId)
    if (idx < 0) return false
    // distribuir abono al primer producto con pendiente
    let restante = monto
    fiados[idx].productos = fiados[idx].productos.map(p => {
      const subtotal = p.cantidad * p.valorUnitario
      const pendiente = subtotal - (p.abonado || 0)
      if (restante <= 0 || pendiente <= 0) return p
      const pago = Math.min(restante, pendiente)
      restante -= pago
      return { ...p, abonado: (p.abonado || 0) + pago }
    })
    await redis.set(FIADOS_KEY, fiados)
    return true
  } catch (error) {
    console.error('Error al registrar abono:', error)
    return false
  }
}

export async function actualizarFiadoPorId(id: string, cambios: Partial<Fiado>): Promise<boolean> {
  try {
    const fiados = await obtenerFiados()
    const idx = fiados.findIndex(f => f.id === id)
    if (idx < 0) return false
    const actualizado = { ...fiados[idx], ...cambios }
    fiados[idx] = actualizado
    await redis.set(FIADOS_KEY, fiados)
    return true
  } catch (error) {
    console.error('Error al actualizar fiado:', error)
    return false
  }
}
