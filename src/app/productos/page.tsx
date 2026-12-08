'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import ProductoForm from '@/components/ProductoForm'
import ProductoItem from '@/components/ProductoItem'
import Scanner from '@/components/Scanner'
import { AvisoVenta, botonPrimario, botonSecundario, campoVenta, useAvisoVenta } from '@/components/VentaUI'
import { apiGuardarProducto, apiObtenerProductos } from '@/lib/productos-api'
import { fuzzyIncludes } from '@/lib/search'
import { CATEGORIAS, type Categoria, type DatosProducto, type Producto } from '@/lib/types'

export default function ProductosPage() {
  const [productos, setProductos] = useState<Producto[]>([])
  const [formulario, setFormulario] = useState<{ producto?: Producto } | null>(null)
  const { aviso, avisar } = useAvisoVenta()
  const [busqueda, setBusqueda] = useState({ texto: '', exacta: false })
  const [escanear, setEscanear] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState(false)
  const [mostrarCategorias, setMostrarCategorias] = useState(false)
  const [categoriasActivas, setCategoriasActivas] = useState<Categoria[]>([])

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
    const intervalo = setInterval(cargarProductos, 5000)
    return () => clearInterval(intervalo)
  }, [cargarProductos])

  function actualizarListaProductos(producto: Producto) {
    setProductos(prev => prev.some(p => p.id === producto.id)
      ? prev.map(p => p.id === producto.id ? producto : p)
      : [...prev, producto])
  }

  async function agregarOActualizar(datos: DatosProducto) {
    const producto = await apiGuardarProducto(datos)
    actualizarListaProductos(producto)
    setFormulario(null)
    avisar(datos.id ? 'Producto actualizado.' : 'Producto agregado.')
  }

  async function eliminarProducto(producto: Producto) {
    if (!window.confirm(`¿Quieres eliminar "${producto.nombre}"?`)) return
    try {
      const res = await fetch(`/api/productos/${encodeURIComponent(producto.id)}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error()
      setProductos(prev => prev.filter(p => p.id !== producto.id))
      avisar('Producto eliminado.')
    } catch {
      avisar('No se pudo eliminar el producto. Inténtalo de nuevo.', true)
    }
  }

  function toggleCategoria(categoria: Categoria) {
    setCategoriasActivas(prev =>
      prev.includes(categoria) ? prev.filter(c => c !== categoria) : [...prev, categoria])
  }

  function buscarCodigo(codigo: string) {
    setBusqueda({ texto: codigo, exacta: true })
    setCategoriasActivas([])
  }

  const consulta = busqueda.texto.trim()
  const productosFiltrados = productos.filter(p => {
    const coincideCategoria = categoriasActivas.length === 0 || categoriasActivas.includes(p.categoria || 'Otros')
    if (!coincideCategoria) return false
    if (busqueda.exacta) return p.codigo === consulta
    return fuzzyIncludes(consulta, p.nombre) ||
      fuzzyIncludes(consulta, p.id) ||
      fuzzyIncludes(consulta, p.precio.toString()) ||
      p.codigo?.includes(consulta) ||
      (p.descripcion && fuzzyIncludes(consulta, p.descripcion))
  })

  return (
    <div className="pagina-app">
      <header className="space-y-3">
        <h1 className="titulo-pagina">Productos</h1>
        <div className="grid grid-cols-[1.1fr_.85fr_1.15fr] gap-1.5 sm:grid-cols-3 sm:gap-2">
          <Link href="/vender/vincular" className={`${botonSecundario} flex items-center justify-center px-1 text-center text-xs leading-tight sm:text-sm`}>
            Vincular códigos
          </Link>
          <button type="button" className={`${botonSecundario} px-1 text-xs leading-tight sm:text-sm`} aria-expanded={mostrarCategorias}
            onClick={() => setMostrarCategorias(valor => !valor)}>
            Categorías{categoriasActivas.length > 0 && ` (${categoriasActivas.length})`}
          </button>
          <button type="button" onClick={() => setFormulario({})} className={`${botonPrimario} px-1 text-xs leading-tight sm:text-sm`}>
            Agregar producto
          </button>
        </div>
      </header>

      <AvisoVenta aviso={aviso} className="pointer-events-none fixed inset-x-3 top-16 z-50 mx-auto max-w-md" />

      <div className="space-y-2">
        <div className="relative">
          <input type="search" aria-label="Buscar producto o código de barras"
            className={`${campoVenta} pr-12`} placeholder="Buscar por nombre o código"
            value={busqueda.texto} onChange={evento => setBusqueda({ texto: evento.target.value, exacta: false })} />
          <button type="button" aria-label="Escanear código para buscar" title="Escanear código para buscar" disabled={cargando || errorCarga}
            className="absolute inset-y-0 right-0 grid min-h-11 w-11 place-items-center rounded-xl text-slate-600 hover:bg-blue-50 hover:text-blue-800 disabled:opacity-40"
            onClick={() => setEscanear(true)}>
            <svg className="size-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="M3 8V5h4m10 0h4v3m0 8v3h-4M7 19H3v-3m4-7v6m3-6v6m4-6v6m3-6v6" />
            </svg>
          </button>
        </div>
        {mostrarCategorias && (
          <div className="flex gap-1.5 overflow-x-auto px-0.5 py-1" aria-label="Filtros por categoría" role="group">
            {CATEGORIAS.map(categoria => (
              <button key={categoria} type="button" aria-pressed={categoriasActivas.includes(categoria)} onClick={() => toggleCategoria(categoria)}
                className={`min-h-11 shrink-0 rounded-full border border-blue-200 px-3 text-sm ${categoriasActivas.includes(categoria) ? 'bg-blue-700 text-white' : 'bg-white text-blue-800'}`}>
                {categoria}
              </button>
            ))}
          </div>
        )}
      </div>

      {cargando && <p role="status" className="estado-vacio">Cargando productos…</p>}
      {errorCarga && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 p-3 text-amber-900">
          <p>No se pudieron cargar los productos.</p>
          <button type="button" className={botonSecundario} onClick={cargarProductos}>Reintentar</button>
        </div>
      )}
      {productosFiltrados.length > 0 && (
        <div className="grid gap-2.5">
          {productosFiltrados.map(producto => (
            <ProductoItem key={producto.id} producto={producto} onDelete={() => void eliminarProducto(producto)}
              onEdit={() => setFormulario({ producto })} />
          ))}
        </div>
      )}
      {!cargando && !errorCarga && productosFiltrados.length === 0 && (
        <p role="status" className="estado-vacio">
          {busqueda.exacta ? `No hay un producto con el código ${consulta}.`
            : consulta || categoriasActivas.length > 0 ? 'No hay productos que coincidan con la búsqueda.'
              : 'Aún no hay productos en el catálogo.'}
        </p>
      )}

      {escanear && <Scanner modo="uno" onCodigo={buscarCodigo} onCerrar={() => setEscanear(false)} />}
      {formulario && (
        <ProductoForm
          onSave={agregarOActualizar}
          onCodigoGuardado={actualizarListaProductos}
          onCerrar={() => setFormulario(null)}
          productoEditando={formulario.producto}
        />
      )}
    </div>
  )
}
