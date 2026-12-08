'use client'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { CATEGORIAS, type Categoria, type DatosProducto, type Fiado, type Fiador, type ItemVenta, type Producto, type Venta } from '@/lib/types'
import { fuzzyIncludes } from '@/lib/search'
import ProductoForm from '@/components/ProductoForm'
import ProductoItem from '@/components/ProductoItem'
import { AvisoVenta, botonPrimario, botonSecundario, campoVenta, cop, DialogoVenta, useAvisoVenta } from '@/components/VentaUI'
import { exportarVentaPDF, exportarFiadoPDF } from '@/lib/pdf'
import { apiObtenerProductos, apiGuardarProducto } from '@/lib/productos-api'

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
  const [formulario, setFormulario] = useState<{ producto?: Producto } | null>(null)
  const { aviso, avisar } = useAvisoVenta()
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState(false)
  const [showCategorias, setShowCategorias] = useState(false)
  const [categoriasActivas, setCategoriasActivas] = useState<Categoria[]>([])
  const [seleccionados, setSeleccionados] = useState<ItemVenta[]>([])
  const [fiadores, setFiadores] = useState<Fiador[]>([])
  const [fiarProducto, setFiarProducto] = useState<Producto | null>(null)
  const [fiarCantidad, setFiarCantidad] = useState(1)
  const [fiarAbonado, setFiarAbonado] = useState(0)
  const [fiadorSeleccionado, setFiadorSeleccionado] = useState<string>('')
  const [nuevoFiadorNombre, setNuevoFiadorNombre] = useState('')

  const cargarProductos = useCallback(async () => {
    try {
      setProductos(await apiObtenerProductos())
      setErrorCarga(false)
    } catch {
      setErrorCarga(true)
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargarProductos()
    const cargarFiadores = () => { void apiObtenerFiadores().then(setFiadores).catch(console.error) }
    cargarFiadores()
    const interval = setInterval(() => { void cargarProductos(); cargarFiadores() }, 5000)
    return () => clearInterval(interval)
  }, [cargarProductos])

  function actualizarListaProductos(producto: Producto) {
    setProductos(prev => prev.some(p => p.id === producto.id)
      ? prev.map(p => p.id === producto.id ? producto : p)
      : [...prev, producto])
  }

  const agregarOActualizar = async (datos: DatosProducto): Promise<void> => {
    const producto = await apiGuardarProducto(datos)
    actualizarListaProductos(producto)
    setFormulario(null)
    avisar(datos.id ? 'Producto actualizado.' : 'Producto agregado.')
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
    setFormulario({ producto })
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
      p.codigo?.includes(busqueda.trim()) ||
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
    avisar(`${p.nombre} en el carrito.`)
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
      await cargarProductos()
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
      productos: [{
        idProducto: fiarProducto.id,
        producto: fiarProducto.nombre,
        cantidad: fiarCantidad,
        valorUnitario: fiarProducto.precio,
        fecha: new Date().toISOString(),
        abonado: fiarAbonado
      }],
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
      await cargarProductos()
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
    <div className="pagina-app">
      <header className="space-y-3">
        <h1 className="titulo-pagina">Productos</h1>
        <div className="grid grid-cols-[1.1fr_.85fr_1.15fr] gap-1.5 sm:grid-cols-3 sm:gap-2">
          <Link href="/vender/vincular" className={`${botonSecundario} flex items-center justify-center px-1 text-center text-xs leading-tight sm:text-sm`}>
            Vincular códigos
          </Link>
          <Link href="/productos/importar" className={`${botonSecundario} flex items-center justify-center px-1 text-center text-xs leading-tight sm:text-sm`}>
            Importar CSV
          </Link>
          <button type="button" onClick={() => setFormulario({})}
            className={`${botonPrimario} px-1 text-xs leading-tight sm:text-sm`}>
            Agregar producto
          </button>
        </div>
      </header>

      <AvisoVenta aviso={aviso} className="pointer-events-none fixed inset-x-3 top-16 z-50 mx-auto max-w-md" />
      {formulario && (
        <ProductoForm
          onSave={agregarOActualizar}
          onCodigoGuardado={actualizarListaProductos}
          onCerrar={() => setFormulario(null)}
          productoEditando={formulario.producto}
        />
      )}

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <input type="search" aria-label="Buscar producto o código de barras"
            className={`${campoVenta} min-w-0 flex-1`} placeholder="Nombre o código"
            value={busqueda} onChange={e => setBusqueda(e.target.value)} />
          <button type="button" className={`${botonSecundario} shrink-0 px-3 text-sm`} aria-expanded={showCategorias}
            onClick={() => setShowCategorias(valor => !valor)}>
            Categorías{categoriasActivas.length > 0 && ` (${categoriasActivas.length})`}
          </button>
        </div>
        {showCategorias && (
          <div className="flex gap-1.5 overflow-x-auto px-0.5 py-1">
            {CATEGORIAS.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => toggleCategoria(cat)}
                aria-pressed={categoriasActivas.includes(cat)}
                className={`min-h-11 shrink-0 rounded-full border border-blue-200 px-3 text-sm ${categoriasActivas.includes(cat) ? 'bg-blue-700 text-white' : 'bg-white text-blue-800'}`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {seleccionados.length > 0 && (
        <section className="superficie space-y-3 p-3">
          <h2 className="font-semibold">Carrito</h2>
          <ul className="divide-y divide-slate-200">
            {seleccionados.map(i => (
              <li key={i.idProducto} className="space-y-2 py-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 break-words text-sm font-medium">{i.nombre}</p>
                  <span className="shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums">{cop.format(i.cantidad * i.precioUnitario)}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-2">
                  <span className="whitespace-nowrap text-xs text-slate-600">{cop.format(i.precioUnitario)} c/u</span>
                  <div className="control-cantidad">
                    <button type="button" aria-label={`Restar una unidad de ${i.nombre}`} onClick={() => actualizarCantidadSel(i.idProducto, -1)} disabled={i.cantidad <= 1}>−</button>
                    <span className="min-w-8 text-center text-sm tabular-nums">{i.cantidad}</span>
                    <button type="button" aria-label={`Sumar una unidad de ${i.nombre}`} onClick={() => actualizarCantidadSel(i.idProducto, 1)}>+</button>
                  </div>
                  <button type="button" aria-label={`Quitar ${i.nombre}`} onClick={() => eliminarSeleccion(i.idProducto)} className="min-h-11 rounded-lg px-2 text-sm font-medium text-red-800 hover:bg-red-50">Quitar</button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold">
            <span>Total</span><span className="tabular-nums">{cop.format(totalSeleccionados)}</span>
          </div>
          <button type="button" onClick={procesarVentaDesdeSeleccion} className={`${botonPrimario} w-full`}>Registrar venta y exportar PDF</button>
        </section>
      )}

      <div className="space-y-2">
        {errorCarga && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 p-3 text-amber-900">
            <p>No se pudieron cargar los productos.</p>
            <button type="button" className="min-h-11 rounded-lg bg-white px-3 font-semibold" onClick={cargarProductos}>Reintentar</button>
          </div>
        )}
        {productosFiltrados.length > 0 && (
          <div className="superficie divide-y divide-slate-200">
            {productosFiltrados.map(p => (
              <ProductoItem key={p.id} producto={p} onDelete={eliminarProducto}
                onEdit={editarProducto} onAddToCart={agregarSeleccion} onFiar={abrirFiar} />
            ))}
          </div>
        )}
        {!errorCarga && productos.length === 0 && !busqueda && (
          <p className="estado-vacio">Aún no hay productos en el catálogo.</p>
        )}
        {!errorCarga && productos.length > 0 && productosFiltrados.length === 0 && (busqueda || categoriasActivas.length > 0) && (
          <p className="estado-vacio">No hay productos que coincidan con la búsqueda.</p>
        )}
      </div>


      {fiarProducto && (
        <DialogoVenta titulo="Fiar producto" onCerrar={() => setFiarProducto(null)}>
            <p className="mb-3 text-sm text-slate-700">{fiarProducto.nombre} · {cop.format(fiarProducto.precio)}</p>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm">Cantidad</span>
                <div className="control-cantidad">
                  <button type="button" aria-label="Restar una unidad" onClick={() => setFiarCantidad(Math.max(1, fiarCantidad - 1))} disabled={fiarCantidad <= 1}>−</button>
                  <span className="min-w-8 text-center tabular-nums">{fiarCantidad}</span>
                  <button type="button" aria-label="Sumar una unidad" onClick={() => setFiarCantidad(fiarCantidad + 1)}>+</button>
                </div>
              </div>
              <div>
                <label className="text-sm">Abonado</label>
                <input type="number" inputMode="numeric" min="0" step="1" value={fiarAbonado} onChange={e => setFiarAbonado(Number(e.target.value))} className={campoVenta} aria-label="Abonado" />
              </div>
              <div>
                <label className="text-sm">Fiador</label>
                <select value={fiadorSeleccionado} onChange={e => setFiadorSeleccionado(e.target.value)} className={campoVenta} aria-label="Fiador">
                  <option value="">Selecciona fiador</option>
                  {fiadores.map(f => (
                    <option key={f.id} value={f.id}>{f.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm">Crear nuevo fiador (opcional)</label>
                <input value={nuevoFiadorNombre} onChange={e => setNuevoFiadorNombre(e.target.value)} className={campoVenta} placeholder="Nombre del fiador" />
              </div>
            </div>
            <button type="button" onClick={confirmarFiar} className={`${botonPrimario} mt-4 w-full`}>Confirmar fiado</button>
        </DialogoVenta>
      )}
    </div>
  )
}
