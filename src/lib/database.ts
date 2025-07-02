import { redis } from './redis'
import { Producto } from './types'

const PRODUCTOS_KEY = 'productos'
const CONTADOR_ID_KEY = 'contador_id'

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

// Obtener el siguiente ID disponible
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
  } catch (error) {
    console.error('Error al inicializar base de datos:', error)
  }
}