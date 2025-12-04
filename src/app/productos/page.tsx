'use client'
import { useEffect, useState, useRef } from 'react'
import { Producto, Categoria, ItemVenta, Venta, Fiado, Fiador } from '@/lib/types'
import { fuzzyIncludes } from '@/lib/search'
import ProductoForm from '@/components/ProductoForm'
import ProductoItem from '@/components/ProductoItem'
import { exportarVentaPDF, exportarFiadoPDF } from '@/lib/pdf'
async function apiObtenerProductos(): Promise<Producto[]> {
  const res = await fetch('/api/productos', { cache: 'no-store' })
  return res.json()
}

async function apiObtenerSiguienteId(): Promise<number> {
  const res = await fetch('/api/contador', { cache: 'no-store' })
  const data = await res.json()
  return data.id
}

async function apiIncrementarContador(): Promise<number> {
  const res = await fetch('/api/contador/increment', { method: 'POST' })
  const data = await res.json()
  return data.id
}

async function apiGuardarProducto(producto: Producto): Promise<boolean> {
  const res = await fetch('/api/productos', { method: 'POST', body: JSON.stringify(producto) })
  const data = await res.json()
  return data.ok
}

async function apiEliminarProducto(id: string): Promise<boolean> {
  const res = await fetch(`/api/productos/${id}`, { method: 'DELETE' })
  const data = await res.json()
  return data.ok
}

async function apiObtenerFiadores(): Promise<Fiador[]> {
  const res = await fetch('/api/fiadores', { cache: 'no-store' })
  return res.json()
}//() Obtener el siguiente ID disponibles fake)

async function apiCrearFiador(nombre: string): Promise<Fiador | null> {
  const res = await fetch('/api/fiadores', { method: 'POST', body: JSON.stringify({ id: crypto.randomUUID(), nombre }) })
  const data = await res.json()
  return data.fiador
}

async function apiRegistrarVenta(venta: Venta): Promise<boolean> {
  const res = await fetch('/api/ventas', { method: 'POST', body: JSON.stringify(venta) })
  const data = await res.json()
  return data.ok
}

export default function ProductosPage() {
  const [productos, setProductos] = useState<Producto[]>([])
  const [editando, setEditando] = useState<Producto | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [siguienteId, setSiguienteId] = useState(1)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [showCategorias, setShowCategorias] = useState(false)
  const [categoriasActivas, setCategoriasActivas] = useState<Categoria[]>([])
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [seleccionados, setSeleccionados] = useState<ItemVenta[]>([])
  const [fiadores, setFiadores] = useState<Fiador[]>([])
  const [fiarProducto, setFiarProducto] = useState<Producto | null>(null)
  const [fiarCantidad, setFiarCantidad] = useState(1)
  const [fiarAbonado, setFiarAbonado] = useState(0)
  const [fiadorSeleccionado, setFiadorSeleccionado] = useState<string>('')
  const [nuevoFiadorNombre, setNuevoFiadorNombre] = useState('')

  const todasCategorias: Categoria[] = ['Dulces', 'Whisky', 'Cerveza', 'Tequila', 'Otros']

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const productosDB = await apiObtenerProductos()
        const siguienteIdDB = await apiObtenerSiguienteId()
        setProductos(productosDB)
        setSiguienteId(siguienteIdDB)
        const fiadoresDB = await apiObtenerFiadores()
        setFiadores(fiadoresDB)

        // Sin seeding automático
      } catch (error) {
        console.error('Error al cargar datos:', error)
      } finally {
        setCargando(false)
      }
    }
    cargarDatos()
  }, [])

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const productosDB = await apiObtenerProductos()
        setProductos(productosDB)
        const fiadoresDB = await apiObtenerFiadores()
        setFiadores(fiadoresDB)
      } catch {}
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  const agregarOActualizar = async (producto: Producto) => {
    setGuardando(true)
    try {
      const esNuevo = !productos.find(p => p.id === producto.id)
      if (esNuevo) {
        producto.id = siguienteId.toString()
        const nuevoId = await apiIncrementarContador()
        setSiguienteId(nuevoId)
      }
      const exito = await apiGuardarProducto(producto)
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
    if (!window.confirm('¿Estás seguro de que quieres eliminar este producto?')) return
    try {
      const exito = await apiEliminarProducto(id)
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
    setMostrarFormulario(true)
  }

  const toggleCategoria = (cat: Categoria) => {
    setCategoriasActivas(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    )
  }

  const productosFiltrados = productos.filter(p => {
    const coincideTexto = 
      fuzzyIncludes(busqueda, p.nombre) ||
      fuzzyIncludes(busqueda, p.id) ||
      fuzzyIncludes(busqueda, p.precio.toString()) ||
      (p.descripcion && fuzzyIncludes(busqueda, p.descripcion))
    const coincideCategoria = categoriasActivas.length === 0 || (p.categoria ? categoriasActivas.includes(p.categoria) : categoriasActivas.includes('Otros'))
    return coincideTexto && coincideCategoria
  })

  const agregarSeleccion = (p: Producto) => {
    setSeleccionados(prev => {
      const existente = prev.find(i => i.idProducto === p.id)
      if (existente) {
        return prev.map(i => i.idProducto === p.id ? { ...i, cantidad: i.cantidad + 1 } : i)
      }
      return [...prev, { idProducto: p.id, nombre: p.nombre, cantidad: 1, precioUnitario: p.precio }]
    })
  }

  const actualizarCantidadSel = (idProducto: string, delta: number) => {
    setSeleccionados(prev => prev.map(i => i.idProducto === idProducto ? { ...i, cantidad: Math.max(1, i.cantidad + delta) } : i))
  }

  const eliminarSeleccion = (idProducto: string) => {
    setSeleccionados(prev => prev.filter(i => i.idProducto !== idProducto))
  }

  const totalSeleccionados = seleccionados.reduce((acc, i) => acc + i.cantidad * i.precioUnitario, 0)

  async function procesarVentaDesdeSeleccion() {
    if (seleccionados.length === 0) return
    const venta: Venta = {
      id: crypto.randomUUID(),
      fecha: new Date().toISOString(),
      items: seleccionados,
      total: totalSeleccionados
    }
    const ok = await apiRegistrarVenta(venta)
    if (ok) {
      exportarVentaPDF(venta)
      setSeleccionados([])
      const p = await apiObtenerProductos()
      setProductos(p)
      alert('Venta registrada')
    } else {
      alert('Error al registrar la venta')
    }
  }

  async function abrirFiar(p: Producto) {
    setFiarProducto(p)
    setFiarCantidad(1)
    setFiarAbonado(0)
  }

  async function confirmarFiar() {
    if (!fiarProducto) return
    let fiadorId = fiadorSeleccionado
    if (!fiadorId && nuevoFiadorNombre.trim()) {
      const creado = await apiCrearFiador(nuevoFiadorNombre.trim())
      if (creado) fiadorId = creado.id
    }
    if (!fiadorId) {
      alert('Selecciona o crea un fiador')
      return
    }
    const fiado: Fiado = {
      id: crypto.randomUUID(),
      nombre: fiadores.find(f => f.id === fiadorId)?.nombre || nuevoFiadorNombre.trim(),
      productos: [{ producto: fiarProducto.nombre, cantidad: fiarCantidad, valorUnitario: fiarProducto.precio, fecha: new Date().toISOString(), abonado: fiarAbonado }],
      fiadorId
    }
    const res = await fetch('/api/fiados', { method: 'POST', body: JSON.stringify(fiado) })
    const data = await res.json()
    if (data.ok) {
      exportarFiadoPDF(fiado)
      setFiarProducto(null)
      setFiarCantidad(1)
      setFiarAbonado(0)
      setFiadorSeleccionado('')
      setNuevoFiadorNombre('')
      const p = await apiObtenerProductos()
      setProductos(p)
      alert('Fiado registrado')
    } else {
      alert('Error al registrar el fiado')
    }
  }

  if (cargando) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Cargando productos...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto p-5 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Productos</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMostrarFormulario(v => !v)}
            className="px-3 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            <span>{mostrarFormulario ? 'Ocultar formulario' : 'Agregar producto'}</span>
          </button>
        </div>
      </div>

      {mostrarFormulario && (
        <ProductoForm 
          onSave={agregarOActualizar} 
          productoEditando={editando} 
          siguienteId={siguienteId}
          guardando={guardando}
        />
      )}

      <div className="mt-2">
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            className="w-full px-4 py-3 pl-10 rounded-2xl border border-gray-200 bg-white/70 backdrop-blur focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Buscar por nombre, ID, precio o descripción"
            value={busqueda}
            onFocus={() => setShowCategorias(true)}
            onBlur={() => setTimeout(() => setShowCategorias(false), 200)}
            onChange={e => setBusqueda(e.target.value)}
          />
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          {busqueda && (
            <button onClick={() => setBusqueda('')} className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <svg className="h-5 w-5 text-gray-400 hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
        {showCategorias && (
          <div className="flex flex-wrap gap-2 mt-3">
            {todasCategorias.map(cat => (
              <button
                key={cat}
                onMouseDown={() => toggleCategoria(cat)}
                className={`${categoriasActivas.includes(cat) ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-700'} px-3 py-1.5 text-sm rounded-full border border-blue-200`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
        {busqueda && (
          <p className="text-sm text-gray-600 mt-2">
            {productosFiltrados.length === 0 
              ? 'No se encontraron productos' 
              : `${productosFiltrados.length} producto${productosFiltrados.length !== 1 ? 's' : ''} encontrado${productosFiltrados.length !== 1 ? 's' : ''}`
            }
          </p>
        )}
      </div>

      <section className="bg-white/70 backdrop-blur rounded-2xl shadow-sm border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold">Seleccionados</h2>
          <span className="text-sm text-gray-600">{seleccionados.length} producto(s)</span>
        </div>
        {seleccionados.length === 0 ? (
          <p className="text-sm text-gray-500">Agrega productos con el botón Carrito para ver el total.</p>
        ) : (
          <div className="space-y-2">
            {seleccionados.map(i => (
              <div key={i.idProducto} className="flex items-center justify-between border border-gray-200 rounded-xl px-3 py-2">
                <div>
                  <p className="text-sm font-medium">{i.nombre}</p>
                  <p className="text-xs text-gray-600">${i.precioUnitario} c/u</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => actualizarCantidadSel(i.idProducto, -1)} className="px-2 py-1 rounded-lg bg-gray-100">-</button>
                  <span className="w-6 text-center">{i.cantidad}</span>
                  <button onClick={() => actualizarCantidadSel(i.idProducto, 1)} className="px-2 py-1 rounded-lg bg-gray-100">+</button>
                  <button onClick={() => eliminarSeleccion(i.idProducto)} className="px-2 py-1 rounded-lg bg-red-100 text-red-700">Eliminar</button>
                </div>
                <div className="text-right w-24">
                  <span className="text-sm font-semibold">${(i.cantidad * i.precioUnitario).toLocaleString('es-ES')}</span>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2 border-t">
              <span className="font-medium">Total</span>
              <span className="font-bold">${totalSeleccionados.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div className="mt-3">
              <button onClick={procesarVentaDesdeSeleccion} disabled={seleccionados.length === 0} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-xl">
                Registrar venta y Exportar PDF
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="space-y-4">
        {productosFiltrados.map(p => (
          <ProductoItem
            key={p.id}
            producto={p}
            onDelete={eliminarProducto}
            onEdit={editarProducto}
            onAddToCart={agregarSeleccion}
            onFiar={abrirFiar}
          />
        ))}
        {productos.length === 0 && !busqueda && (
          <div className="text-center py-8 text-gray-500">
            <p>No hay productos agregados aún.</p>
            <p className="text-sm">Agrega tu primer producto usando el formulario de arriba.</p>
          </div>
        )}
        {productos.length > 0 && productosFiltrados.length === 0 && (busqueda || categoriasActivas.length > 0) && (
          <div className="text-center py-8 text-gray-500">
            <p>No se encontraron productos que coincidan con tu búsqueda.</p>
            <p className="text-sm">Intenta con otros términos o filtros.</p>
          </div>
        )}
      </div>


      {fiarProducto && (
        <div className="fixed inset-0 bg-black/30 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-lg w-full max-w-md p-4">
            <h3 className="text-lg font-semibold mb-2">Fiar producto</h3>
            <p className="text-sm text-gray-600 mb-3">{fiarProducto.nombre} · ${fiarProducto.precio}</p>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-sm">Cantidad</span>
                <button onClick={() => setFiarCantidad(Math.max(1, fiarCantidad - 1))} className="px-2 py-1 rounded bg-gray-100">-</button>
                <span className="w-8 text-center">{fiarCantidad}</span>
                <button onClick={() => setFiarCantidad(fiarCantidad + 1)} className="px-2 py-1 rounded bg-gray-100">+</button>
              </div>
              <div>
                <label className="text-sm">Abonado</label>
                <input type="number" min="0" step="0.01" value={fiarAbonado} onChange={e => setFiarAbonado(Number(e.target.value))} className="w-full border rounded-xl px-3 py-2" />
              </div>
              <div>
                <label className="text-sm">Fiador</label>
                <select value={fiadorSeleccionado} onChange={e => setFiadorSeleccionado(e.target.value)} className="w-full border rounded-xl px-3 py-2">
                  <option value="">Selecciona fiador</option>
                  {fiadores.map(f => (
                    <option key={f.id} value={f.id}>{f.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm">Crear nuevo fiador (opcional)</label>
                <input value={nuevoFiadorNombre} onChange={e => setNuevoFiadorNombre(e.target.value)} className="w-full border rounded-xl px-3 py-2" placeholder="Nombre del fiador" />
              </div>
            </div>
            <div className="flex items-center gap-2 mt-4">
              <button onClick={() => setFiarProducto(null)} className="flex-1 px-3 py-2 rounded-xl bg-gray-100">Cancelar</button>
              <button onClick={confirmarFiar} className="flex-1 px-3 py-2 rounded-xl bg-blue-600 text-white">Confirmar fiado</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
