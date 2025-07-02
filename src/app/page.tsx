'use client'
import { useEffect, useState } from 'react'
import { Producto } from '@/lib/types'
import ProductoForm from '@/components/ProductoForm'
import ProductoItem from '@/components/ProductoItem'
import { 
  obtenerProductos, 
  obtenerSiguienteId, 
  guardarProducto, 
  eliminarProducto as eliminarProductoDB,
  incrementarContadorId,
  inicializarBaseDatos
} from '@/lib/database'

export default function ProductosPage() {
  const [productos, setProductos] = useState<Producto[]>([])
  const [editando, setEditando] = useState<Producto | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [siguienteId, setSiguienteId] = useState(1)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)

  // Cargar datos iniciales
  useEffect(() => {
    const cargarDatos = async () => {
      try {
        await inicializarBaseDatos()
        const productosDB = await obtenerProductos()
        const siguienteIdDB = await obtenerSiguienteId()
        
        setProductos(productosDB)
        setSiguienteId(siguienteIdDB)
      } catch (error) {
        console.error('Error al cargar datos:', error)
      } finally {
        setCargando(false)
      }
    }

    cargarDatos()
  }, [])

  const agregarOActualizar = async (producto: Producto) => {
    setGuardando(true)
    try {
      const esNuevo = !productos.find(p => p.id === producto.id)
      
      if (esNuevo) {
        // Si es nuevo, usar el siguiente ID disponible
        producto.id = siguienteId.toString()
        const nuevoId = await incrementarContadorId()
        setSiguienteId(nuevoId)
      }

      const exito = await guardarProducto(producto)
      
      if (exito) {
        setProductos(prev => {
          const existe = prev.find(p => p.id === producto.id)
          if (existe) {
            return prev.map(p => p.id === producto.id ? producto : p)
          }
          return [...prev, producto]
        })
        setEditando(null)
      } else {
        alert('Error al guardar el producto. Inténtalo de nuevo.')
      }
    } catch (error) {
      console.error('Error al guardar producto:', error)
      alert('Error al guardar el producto. Inténtalo de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  const eliminarProducto = async (id: string) => {
    if (!window.confirm('¿Estás seguro de que quieres eliminar este producto?')) {
      return
    }

    try {
      const exito = await eliminarProductoDB(id)
      
      if (exito) {
        setProductos(prev => prev.filter(p => p.id !== id))
      } else {
        alert('Error al eliminar el producto. Inténtalo de nuevo.')
      }
    } catch (error) {
      console.error('Error al eliminar producto:', error)
      alert('Error al eliminar el producto. Inténtalo de nuevo.')
    }
  }

  const editarProducto = (producto: Producto) => {
    setEditando(producto)
  }

  // Filtrar productos basado en la búsqueda
  const productosFiltrados = productos.filter(p =>
    p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    p.id.toLowerCase().includes(busqueda.toLowerCase()) ||
    p.precio.toString().includes(busqueda) ||
    (p.descripcion && p.descripcion.toLowerCase().includes(busqueda.toLowerCase()))
  )

  if (cargando) {
    return (
      <div className="max-w-2xl mx-auto p-4">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Cargando productos...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4 text-center">Gestión de Productos</h1>

      <ProductoForm 
        onSave={agregarOActualizar} 
        productoEditando={editando} 
        siguienteId={siguienteId}
        guardando={guardando}
      />

      {/* Barra de búsqueda */}
      <div className="mt-6 mb-4">
        <div className="relative">
          <input
            type="text"
            className="w-full p-3 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Buscar por nombre, ID, precio o descripción..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
          />
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          {busqueda && (
            <button
              onClick={() => setBusqueda('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
            >
              <svg className="h-5 w-5 text-gray-400 hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
        
        {/* Contador de resultados */}
        {busqueda && (
          <p className="text-sm text-gray-600 mt-2">
            {productosFiltrados.length === 0 
              ? 'No se encontraron productos' 
              : `${productosFiltrados.length} producto${productosFiltrados.length !== 1 ? 's' : ''} encontrado${productosFiltrados.length !== 1 ? 's' : ''}`
            }
          </p>
        )}
      </div>

      <div className="space-y-4">
        {productosFiltrados.map(p => (
          <ProductoItem
            key={p.id}
            producto={p}
            onDelete={eliminarProducto}
            onEdit={editarProducto}
          />
        ))}
        
        {productos.length === 0 && !busqueda && (
          <div className="text-center py-8 text-gray-500">
            <p>No hay productos agregados aún.</p>
            <p className="text-sm">Agrega tu primer producto usando el formulario de arriba.</p>
          </div>
        )}
        
        {productos.length > 0 && productosFiltrados.length === 0 && busqueda && (
          <div className="text-center py-8 text-gray-500">
            <p>No se encontraron productos que coincidan con tu búsqueda.</p>
            <p className="text-sm">Intenta con otros términos o borra la búsqueda para ver todos los productos.</p>
          </div>
        )}
      </div>
    </div>
  )
}