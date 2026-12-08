'use client'
import { useEffect, useMemo, useState } from 'react'
import { Fiado, Fiador, ProductoFiado } from '@/lib/types'
import { exportarFiadoPDF, exportarEstadoCuentaFiadorPDF } from '@/lib/pdf'

export default function FiadosPage() {
  const [fiados, setFiados] = useState<Fiado[]>([])
  const [fiadores, setFiadores] = useState<Fiador[]>([])
  const [filtroFiador, setFiltroFiador] = useState('')
  const [nuevoFiadorNombre, setNuevoFiadorNombre] = useState('')
  const [nuevoFiadorTelefono, setNuevoFiadorTelefono] = useState('')
  const [mostrarCrearFiador, setMostrarCrearFiador] = useState(false)
  const [mostrarPerfiles, setMostrarPerfiles] = useState(false)
  const [ediciones, setEdiciones] = useState<Record<string, Partial<Fiador>>>({})
  const [editingFiado, setEditingFiado] = useState<Fiado | null>(null)
  const [editProductos, setEditProductos] = useState<ProductoFiado[]>([])

  useEffect(() => {
    const cargar = async () => {
      const fRes = await fetch('/api/fiados', { cache: 'no-store' })
      const f = await fRes.json()
      setFiados(f)
      const dRes = await fetch('/api/fiadores', { cache: 'no-store' })
      const ds = await dRes.json()
      setFiadores(ds)
    }
    cargar()
    const interval = setInterval(async () => {
      const fRes = await fetch('/api/fiados', { cache: 'no-store' })
      const f = await fRes.json()
      setFiados(f)
      const dRes = await fetch('/api/fiadores', { cache: 'no-store' })
      const ds = await dRes.json()
      setFiadores(ds)
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  async function apiObtenerFiados(): Promise<Fiado[]> {
    const res = await fetch('/api/fiados', { cache: 'no-store' })
    return res.json()
  }
  async function crearFiador() {
    if (!nuevoFiadorNombre.trim()) return
    const res = await fetch('/api/fiadores', { method: 'POST', body: JSON.stringify({ id: crypto.randomUUID(), nombre: nuevoFiadorNombre.trim(), telefono: nuevoFiadorTelefono }) })
    const data = await res.json()
    if (data.fiador) {
      setFiadores(prev => [...prev, data.fiador])
      setNuevoFiadorNombre('')
      setNuevoFiadorTelefono('')
      setMostrarCrearFiador(false)
    }
  }

  async function abonar(fiadoId: string, monto: number) {
    const res = await fetch(`/api/fiados/${fiadoId}/abonar`, { method: 'POST', body: JSON.stringify({ monto }) })
    const data = await res.json()
    if (data.ok) {
      const f = await apiObtenerFiados()
      setFiados(f)
    }
  }

  async function eliminarFiado(id: string) {
    const res = await fetch(`/api/fiados/${id}`, { method: 'DELETE' })
    const data = await res.json()
    if (data.ok) {
      setFiados(prev => prev.filter(f => f.id !== id))
    }
  }

  function abrirEditarFiado(f: Fiado) {
    setEditingFiado(f)
    setEditProductos(f.productos.map(p => ({ ...p })))
  }

  function actualizarLinea(idx: number, campo: keyof ProductoFiado, valor: string | number) {
    setEditProductos(prev => prev.map((p, i) => i === idx ? { ...p, [campo]: valor } as ProductoFiado : p))
  }

  function eliminarLinea(idx: number) {
    setEditProductos(prev => prev.filter((_, i) => i !== idx))
  }

  function agregarLinea() {
    setEditProductos(prev => [...prev, { producto: '', cantidad: 1, valorUnitario: 0, fecha: new Date().toISOString(), abonado: 0 }])
  }

  async function guardarEdicionFiado() {
    if (!editingFiado) return
    const res = await fetch(`/api/fiados/${editingFiado.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ productos: editProductos, productosAnteriores: editingFiado.productos })
    })
    const data = await res.json()
    if (data.ok) {
      const f = await apiObtenerFiados()
      setFiados(f)
      setEditingFiado(null)
      setEditProductos([])
    } else {
      alert('No se pudo guardar el fiado. Vuelve a abrirlo para revisar los cambios recientes.')
    }
  }

  async function actualizarPerfilFiador(id: string, nombre: string, telefono?: string) {
    const res = await fetch(`/api/fiadores/${id}`, { method: 'PATCH', body: JSON.stringify({ nombre, telefono }) })
    const data = await res.json()
    if (data.ok) {
      setFiadores(prev => prev.map(f => f.id === id ? data.fiador : f))
    }
  }

  async function eliminarPerfilFiador(id: string) {
    const res = await fetch(`/api/fiadores/${id}`, { method: 'DELETE' })
    const data = await res.json()
    if (data.ok) {
      setFiadores(prev => prev.filter(f => f.id !== id))
    } else {
      if (data.reason === 'fiador_with_debts') alert('No se puede eliminar: fiador con deudas activas')
    }
  }

  function handleEdicion(id: string, campo: keyof Fiador, valor: string) {
    setEdiciones(prev => ({
      ...prev,
      [id]: { ...prev[id], [campo]: valor }
    }))
  }

  async function guardarEdiciones(id: string) {
    const cambios = ediciones[id]
    if (!cambios) return
    const actual = fiadores.find(f => f.id === id)
    if (!actual) return
    const nombre = (cambios.nombre ?? actual.nombre) as string
    const telefono = (cambios.telefono ?? actual.telefono) as string | undefined
    await actualizarPerfilFiador(id, nombre, telefono)
    setEdiciones(prev => ({ ...prev, [id]: {} }))
  }

  const fiadosPorCliente = useMemo(() => {
    const map = new Map<string, Fiado[]>()
    fiados.forEach(f => {
      const arr = map.get(f.nombre) || []
      arr.push(f)
      map.set(f.nombre, arr)
    })
    let lista = Array.from(map.entries())
    if (filtroFiador.trim()) {
      const term = filtroFiador.toLowerCase()
      lista = lista.filter(([nombre]) => nombre.toLowerCase().includes(term))
    }
    return lista
  }, [fiados, filtroFiador])

  return (
    <div className="max-w-3xl mx-auto p-5 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Fiados</h1>
      </div>

      <section className="bg-white/70 backdrop-blur rounded-2xl shadow-sm border border-gray-200 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
          <div className="relative">
            <input
              placeholder="Buscar fiador"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 pl-9 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filtroFiador}
              onChange={e => setFiltroFiador(e.target.value)}
            />
            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
              <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
          <button onClick={() => setMostrarCrearFiador(v => !v)} className="px-3 py-2 rounded-xl bg-blue-600 text-white">{mostrarCrearFiador ? 'Ocultar' : 'Agregar fiador'}</button>
          <button onClick={() => setMostrarPerfiles(v => !v)} className="px-3 py-2 rounded-xl bg-gray-100 text-gray-800 border border-gray-200">{mostrarPerfiles ? 'Ocultar perfiles' : 'Ver perfiles'}</button>
          {mostrarCrearFiador && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:col-span-2">
              <input value={nuevoFiadorNombre} onChange={e => setNuevoFiadorNombre(e.target.value)} placeholder="Nombre" className="border rounded-xl px-3 py-2" />
              <input value={nuevoFiadorTelefono} onChange={e => setNuevoFiadorTelefono(e.target.value)} placeholder="Teléfono (opcional)" className="border rounded-xl px-3 py-2" />
              <button onClick={crearFiador} className="px-3 py-2 rounded-xl bg-blue-600 text-white">Crear</button>
            </div>
          )}
        </div>
      </section>

      {mostrarPerfiles && (
        <section className="bg-white/70 backdrop-blur rounded-2xl shadow-sm border border-gray-200 p-4">
          <h2 className="font-semibold mb-2">Perfiles de fiadores</h2>
          {fiadores.length === 0 ? (
            <p className="text-sm text-gray-500">No hay fiadores registrados.</p>
          ) : (
            <div className="space-y-3">
              {fiadores.map(fiador => {
                const lista = fiados.filter(f => (f.fiadorId && f.fiadorId === fiador.id) || (!f.fiadorId && f.nombre === fiador.nombre))
                const totalPendiente = lista.reduce((acc, f) => acc + f.productos.reduce((a, p) => a + (p.cantidad*p.valorUnitario - (p.abonado || 0)), 0), 0)
                return (
                  <div key={fiador.id} className="bg-white rounded-xl border border-gray-200 p-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                      <input value={ediciones[fiador.id]?.nombre ?? fiador.nombre} onChange={e => handleEdicion(fiador.id, 'nombre', e.target.value)} className="border rounded-xl px-3 py-2" />
                      <input value={ediciones[fiador.id]?.telefono ?? fiador.telefono ?? ''} onChange={e => handleEdicion(fiador.id, 'telefono', e.target.value)} className="border rounded-xl px-3 py-2" placeholder="Teléfono" />
                      <div className="flex items-center gap-2">
                        <button onClick={() => guardarEdiciones(fiador.id)} className="px-3 py-2 rounded-xl bg-blue-600 text-white">Guardar</button>
                        <button onClick={() => eliminarPerfilFiador(fiador.id)} className="px-3 py-2 rounded-xl bg-red-100 text-red-700">Eliminar</button>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-sm font-semibold">Pendiente: ${totalPendiente.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      <button onClick={() => exportarEstadoCuentaFiadorPDF(fiador.nombre, lista)} className="px-3 py-1.5 rounded-xl bg-gray-100">Exportar estado</button>
                    </div>
                    <div className="mt-2 space-y-2">
                      {lista.map(f => {
                        const total = f.productos.reduce((a, p) => a + p.cantidad*p.valorUnitario, 0)
                        const abon = f.productos.reduce((a, p) => a + (p.abonado || 0), 0)
                        const pend = total - abon
                        const fecha = f.productos[0]?.fecha ? new Date(f.productos[0]?.fecha) : new Date()
                        return (
                          <div key={f.id} className="border border-gray-200 rounded-xl px-3 py-2">
                            <div className="flex items-center justify-between">
                              <span className="text-sm">{fecha.toLocaleDateString('es-ES')} · {f.productos.length} productos</span>
                              <div className="flex items-center gap-2 flex-wrap justify-end">
                                <span className="text-sm">Pendiente ${pend.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                <button onClick={() => exportarFiadoPDF(f)} className="text-sm px-2 py-1 rounded-lg bg-gray-100">Factura</button>
                                <button onClick={() => abrirEditarFiado(f)} className="text-sm px-2 py-1 rounded-lg bg-amber-100 text-amber-700">Editar</button>
                              </div>
                            </div>
                            <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                              <input type="number" min="0" step="0.01" placeholder="Abonar" className="border rounded-xl px-3 py-2" onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  const valor = Number((e.target as HTMLInputElement).value)
                                  if (!isNaN(valor) && valor > 0) abonar(f.id, valor)
                                }
                              }} />
                              <button onClick={() => abonar(f.id, pend)} className="px-3 py-2 rounded-xl bg-blue-600 text-white">Marcar como pagado</button>
                              <button onClick={() => eliminarFiado(f.id)} className="px-3 py-2 rounded-xl bg-red-100 text-red-700">Eliminar</button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      

      <section className="bg-white/70 backdrop-blur rounded-2xl shadow-sm border border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Fiados por cliente</h2>
          <span className="text-sm text-gray-600">{fiadosPorCliente.length} cliente(s)</span>
        </div>
        {fiadosPorCliente.length === 0 ? (
          <p className="text-sm text-gray-500">No hay fiados registrados.</p>
        ) : (
          <div className="space-y-3 mt-2">
            {fiadosPorCliente.map(([nombre, lista]) => (
              <div key={nombre} className="bg-white rounded-xl border border-gray-200 p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{nombre}</p>
                    <p className="text-xs text-gray-600">{lista.length} registro(s)</p>
                  </div>
                  <button
                    onClick={() => exportarEstadoCuentaFiadorPDF(nombre, lista)}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 text-white"
                  >
                    Exportar estado de cuenta
                  </button>
                </div>
                <div className="mt-2 space-y-2">
                  {lista.map(f => {
                    const total = f.productos.reduce((a, p) => a + p.cantidad*p.valorUnitario, 0)
                    const abon = f.productos.reduce((a, p) => a + (p.abonado || 0), 0)
                    const pend = total - abon
                    return (
                      <div key={f.id} className="border border-gray-200 rounded-xl px-3 py-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm">{(f.productos[0]?.fecha ? new Date(f.productos[0]?.fecha) : new Date()).toLocaleDateString('es-ES')} · {f.productos.length} productos</span>
                          <div className="flex items-center gap-2 flex-wrap justify-end">
                            <span className="text-sm">Pendiente ${pend.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            <button onClick={() => exportarFiadoPDF(f)} className="text-sm px-2 py-1 rounded-lg bg-gray-100">Factura</button>
                            <button onClick={() => abrirEditarFiado(f)} className="text-sm px-2 py-1 rounded-lg bg-amber-100 text-amber-700">Editar</button>
                          </div>
                        </div>
                        <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                          <input type="number" min="0" step="0.01" placeholder="Abonar" className="border rounded-xl px-3 py-2" onKeyDown={e => {
                            if (e.key === 'Enter') {
                              const valor = Number((e.target as HTMLInputElement).value)
                              if (!isNaN(valor) && valor > 0) abonar(f.id, valor)
                            }
                          }} />
                          <button onClick={() => abonar(f.id, pend)} className="px-3 py-2 rounded-xl bg-blue-600 text-white">Marcar como pagado</button>
                          <button onClick={() => eliminarFiado(f.id)} className="px-3 py-2 rounded-xl bg-red-100 text-red-700">Eliminar</button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      {editingFiado && (
        <div className="fixed inset-0 bg-black/30 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-lg w-full max-w-xl p-4">
            <h3 className="text-lg font-semibold mb-2">Editar fiado</h3>
            <p className="text-sm text-gray-600 mb-3">{editingFiado.nombre}</p>
            <div className="space-y-3">
              {editProductos.map((p, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
                  <input value={p.producto} onChange={e => actualizarLinea(idx, 'producto', e.target.value)} className="border rounded-xl px-3 py-2" placeholder="Producto" />
                  <input type="number" min="1" value={p.cantidad} onChange={e => actualizarLinea(idx, 'cantidad', Number(e.target.value))} className="border rounded-xl px-3 py-2" placeholder="Cantidad" />
                  <input type="number" min="0" step="0.01" value={p.valorUnitario} onChange={e => actualizarLinea(idx, 'valorUnitario', Number(e.target.value))} className="border rounded-xl px-3 py-2" placeholder="Valor" />
                  <input type="number" min="0" step="0.01" value={p.abonado} onChange={e => actualizarLinea(idx, 'abonado', Number(e.target.value))} className="border rounded-xl px-3 py-2" placeholder="Abonado" />
                  <button onClick={() => eliminarLinea(idx)} className="px-3 py-2 rounded-xl bg-red-100 text-red-700">Eliminar</button>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <button onClick={agregarLinea} className="px-3 py-2 rounded-xl bg-gray-100">Agregar línea</button>
                <div className="flex-1"></div>
                <button onClick={() => { setEditingFiado(null); setEditProductos([]) }} className="px-3 py-2 rounded-xl bg-gray-200">Cancelar</button>
                <button onClick={guardarEdicionFiado} className="px-3 py-2 rounded-xl bg-blue-600 text-white">Guardar cambios</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
