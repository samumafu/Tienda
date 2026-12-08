'use client'
import { useEffect, useMemo, useState } from 'react'
import { Fiado, Fiador, ProductoFiado } from '@/lib/types'
import { exportarFiadoPDF, exportarEstadoCuentaFiadorPDF } from '@/lib/pdf'
import { botonPeligro, botonPrimario, botonSecundario, campoVenta, cop, DialogoVenta } from '@/components/VentaUI'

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

  function cerrarEdicionFiado() {
    setEditingFiado(null)
    setEditProductos([])
  }

  function mostrarFiado(fiado: Fiado) {
    const total = fiado.productos.reduce((suma, producto) => suma + producto.cantidad * producto.valorUnitario, 0)
    const abonado = fiado.productos.reduce((suma, producto) => suma + (producto.abonado || 0), 0)
    const pendiente = total - abonado
    const fecha = fiado.productos[0]?.fecha ? new Date(fiado.productos[0].fecha) : new Date()

    return (
      <div key={fiado.id} className="space-y-2 py-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <span className="text-sm text-slate-600">{fecha.toLocaleDateString('es-CO')} · {fiado.productos.length} productos</span>
          <span className="text-sm font-semibold tabular-nums">Pendiente {cop.format(pendiente)}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button onClick={() => exportarFiadoPDF(fiado)} className={`${botonSecundario} text-sm`}>Factura</button>
          <button onClick={() => abrirEditarFiado(fiado)} className={`${botonSecundario} text-sm`}>Editar</button>
        </div>
        <details>
          <summary className="min-h-11 cursor-pointer rounded-lg px-2 text-sm leading-11 font-medium text-blue-800 hover:bg-blue-50">Gestionar saldo</summary>
          <form className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-[1fr_auto_auto_auto]" onSubmit={evento => {
            evento.preventDefault()
            const monto = Number(new FormData(evento.currentTarget).get('monto'))
            if (monto > 0) void abonar(fiado.id, monto)
          }}>
            <input name="monto" type="number" inputMode="numeric" min="1" step="1" required placeholder="Monto en COP" aria-label="Monto a abonar" className={campoVenta} />
            <button type="submit" className={`${botonPrimario} px-2 text-sm`}>Abonar</button>
            <button type="button" onClick={() => abonar(fiado.id, pendiente)} className={`${botonSecundario} px-2 text-sm`}>Marcar como pagado</button>
            <button type="button" onClick={() => eliminarFiado(fiado.id)} className={`${botonPeligro} px-2 text-sm`}>Eliminar</button>
          </form>
        </details>
      </div>
    )
  }

  return (
    <div className="pagina-app">
      <section className="superficie space-y-2 p-3">
        <div className="grid grid-cols-2 items-start gap-2 sm:grid-cols-[1fr_auto_auto]">
          <input type="search" className={`${campoVenta} col-span-2 sm:col-span-1`} placeholder="Buscar por cliente" aria-label="Buscar por cliente"
            value={filtroFiador} onChange={e => setFiltroFiador(e.target.value)} />
          <button onClick={() => setMostrarCrearFiador(v => !v)} aria-expanded={mostrarCrearFiador} className={`${botonPrimario} px-2 text-sm`}>{mostrarCrearFiador ? 'Cerrar formulario' : 'Agregar fiador'}</button>
          <button type="button" onClick={() => setMostrarPerfiles(true)} aria-haspopup="dialog" className={`${botonSecundario} px-2 text-sm`}>Ver perfiles</button>
        </div>
        {mostrarCrearFiador && (
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input value={nuevoFiadorNombre} onChange={e => setNuevoFiadorNombre(e.target.value)} placeholder="Nombre" aria-label="Nombre" className={campoVenta} />
            <input type="tel" value={nuevoFiadorTelefono} onChange={e => setNuevoFiadorTelefono(e.target.value)} placeholder="Teléfono (opcional)" aria-label="Teléfono (opcional)" className={campoVenta} />
            <button onClick={crearFiador} className={botonPrimario}>Crear</button>
          </div>
        )}
      </section>

      {mostrarPerfiles && (
        <DialogoVenta titulo="Perfiles de fiadores" onCerrar={() => setMostrarPerfiles(false)}>
          {fiadores.length === 0 ? (
            <p className="estado-vacio">No hay fiadores registrados.</p>
          ) : (
            <div className="superficie max-h-[65dvh] divide-y divide-slate-200 overflow-y-auto overscroll-contain">
              {fiadores.map(fiador => {
                const lista = fiados.filter(f => f.fiadorId ? f.fiadorId === fiador.id : f.nombre === fiador.nombre)
                const totalPendiente = lista.reduce((acc, f) => acc + f.productos.reduce((a, p) => a + (p.cantidad * p.valorUnitario - (p.abonado || 0)), 0), 0)
                return (
                  <details key={fiador.id} name="perfiles-fiadores" className="group">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2 hover:bg-blue-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-700 [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0 flex-1 break-words font-semibold">{fiador.nombre}</span>
                      <span className="max-w-[48%] text-right text-sm tabular-nums text-slate-700 [overflow-wrap:anywhere]">Pendiente {cop.format(totalPendiente)}</span>
                      <svg className="size-4 shrink-0 text-blue-800 group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                      </svg>
                    </summary>
                    <div className="space-y-2 border-t border-slate-200 p-3 sm:p-4">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input value={ediciones[fiador.id]?.nombre ?? fiador.nombre} onChange={e => handleEdicion(fiador.id, 'nombre', e.target.value)} aria-label="Nombre del fiador" className={campoVenta} />
                        <input type="tel" value={ediciones[fiador.id]?.telefono ?? fiador.telefono ?? ''} onChange={e => handleEdicion(fiador.id, 'telefono', e.target.value)} aria-label="Teléfono del fiador" className={campoVenta} placeholder="Teléfono" />
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:flex">
                        <button type="button" onClick={() => guardarEdiciones(fiador.id)} className={botonPrimario}>Guardar</button>
                        <button type="button" onClick={() => eliminarPerfilFiador(fiador.id)} className={botonPeligro}>Eliminar</button>
                        <button type="button" onClick={() => exportarEstadoCuentaFiadorPDF(fiador.nombre, lista)} className={`${botonSecundario} col-span-2 text-sm`}>Exportar estado</button>
                      </div>
                      {lista.length > 0 && <div className="divide-y divide-slate-200 border-t border-slate-200">{lista.map(mostrarFiado)}</div>}
                    </div>
                  </details>
                )
              })}
            </div>
          )}
        </DialogoVenta>
      )}

      <section className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-semibold">Fiados por cliente</h2>
          <span className="text-sm text-slate-600">{fiadosPorCliente.length} cliente(s)</span>
        </div>
        {fiadosPorCliente.length === 0 ? (
          <p className="estado-vacio">No hay fiados registrados.</p>
        ) : (
          <div className="superficie divide-y divide-slate-200">
            {fiadosPorCliente.map(([nombre, lista]) => (
              <div key={nombre} className="p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2 pb-2">
                  <div className="min-w-0">
                    <p className="break-words font-semibold">{nombre}</p>
                    <p className="text-xs text-slate-600">{lista.length} registro(s)</p>
                  </div>
                  <button onClick={() => exportarEstadoCuentaFiadorPDF(nombre, lista)} className={`${botonSecundario} shrink-0 px-3 text-sm`}>
                    Exportar estado
                  </button>
                </div>
                <div className="divide-y divide-slate-200 border-t border-slate-200">{lista.map(mostrarFiado)}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {editingFiado && (
        <DialogoVenta titulo="Editar fiado" onCerrar={cerrarEdicionFiado}>
          <p className="mb-3 text-sm text-slate-600">{editingFiado.nombre}</p>
          <div className="space-y-3">
            {editProductos.map((p, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 p-3">
                <label className="col-span-2 space-y-1 text-sm font-medium">
                  Producto
                  <input value={p.producto} onChange={e => actualizarLinea(idx, 'producto', e.target.value)} className={campoVenta} />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  Cantidad
                  <input type="number" inputMode="numeric" min="1" value={p.cantidad} onChange={e => actualizarLinea(idx, 'cantidad', Number(e.target.value))} className={campoVenta} />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  Valor en COP
                  <input type="number" inputMode="numeric" min="0" step="1" value={p.valorUnitario} onChange={e => actualizarLinea(idx, 'valorUnitario', Number(e.target.value))} className={campoVenta} />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  Abonado
                  <input type="number" inputMode="numeric" min="0" step="1" value={p.abonado} onChange={e => actualizarLinea(idx, 'abonado', Number(e.target.value))} className={campoVenta} />
                </label>
                <button onClick={() => eliminarLinea(idx)} className={`${botonPeligro} self-end`}>Eliminar línea</button>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-2 text-sm">
              <button onClick={agregarLinea} className={`${botonSecundario} px-2`}>Agregar línea</button>
              <button onClick={guardarEdicionFiado} className={`${botonPrimario} px-2`}>Guardar cambios</button>
            </div>
          </div>
        </DialogoVenta>
      )}
    </div>
  )
}
