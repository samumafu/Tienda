'use client'
import { useEffect, useMemo, useState } from 'react'
import { Fiador, Fiado } from '@/lib/types'
import { exportarEstadoCuentaFiadorPDF } from '@/lib/pdf'
import { botonPeligro, botonPrimario, botonSecundario, campoVenta, cop } from '@/components/VentaUI'

export default function FiadoresPage() {
  const [fiadores, setFiadores] = useState<Fiador[]>([])
  const [fiados, setFiados] = useState<Fiado[]>([])
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')

  useEffect(() => {
    const cargar = async () => {
      const fRes = await fetch('/api/fiadores', { cache: 'no-store' })
      const fs = await fRes.json()
      setFiadores(fs)
      const dRes = await fetch('/api/fiados', { cache: 'no-store' })
      const ds = await dRes.json()
      setFiados(ds)
    }
    cargar()
  }, [])

  const fiadosPorFiador = useMemo(() => {
    const map = new Map<string, Fiado[]>()
    fiados.forEach(f => {
      const key = f.fiadorId || f.nombre
      const arr = map.get(key) || []
      arr.push(f)
      map.set(key, arr)
    })
    return Array.from(map.entries())
      .map(([key, lista]) => ({
        fiador: fiadores.find(x => x.id === key) || { id: key, nombre: lista[0]?.nombre || key },
        lista
      }))
  }, [fiados, fiadores])

  async function crearFiador() {
    if (!nombre.trim()) return
    const res = await fetch('/api/fiadores', { method: 'POST', body: JSON.stringify({ id: crypto.randomUUID(), nombre: nombre.trim(), telefono }) })
    const data = await res.json()
    if (data.fiador) {
      setFiadores(prev => [...prev, data.fiador])
      setNombre('')
      setTelefono('')
    }
  }

  async function abonar(fiadoId: string, monto: number) {
    const res = await fetch(`/api/fiados/${fiadoId}/abonar`, { method: 'POST', body: JSON.stringify({ monto }) })
    const data = await res.json()
    if (data.ok) {
      const dRes = await fetch('/api/fiados', { cache: 'no-store' })
      const ds = await dRes.json()
      setFiados(ds)
    }
  }

  async function eliminarFiado(id: string) {
    const res = await fetch(`/api/fiados/${id}`, { method: 'DELETE' })
    const data = await res.json()
    if (data.ok) {
      setFiados(prev => prev.filter(f => f.id !== id))
    }
  }

  return (
    <div className="pagina-app">
      <h1 className="titulo-pagina">Fiadores</h1>

      <section className="superficie space-y-2 p-3 sm:p-4">
        <h2 className="font-semibold">Agregar fiador</h2>
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input value={nombre} onChange={e => setNombre(e.target.value)} aria-label="Nombre" placeholder="Nombre" className={campoVenta} />
          <input type="tel" value={telefono} onChange={e => setTelefono(e.target.value)} aria-label="Teléfono (opcional)" placeholder="Teléfono (opcional)" className={campoVenta} />
          <button onClick={crearFiador} className={botonPrimario}>Crear</button>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Perfiles</h2>
        {fiadosPorFiador.length === 0 ? (
          <p className="estado-vacio">No hay fiadores con deudas registradas.</p>
        ) : (
          <div className="superficie divide-y divide-slate-200">
            {fiadosPorFiador.map(({ fiador, lista }) => {
              const totalPendiente = lista.reduce((acc, f) => acc + f.productos.reduce((a, p) => a + (p.cantidad*p.valorUnitario - (p.abonado || 0)), 0), 0)
              return (
                <div key={fiador.id} className="space-y-2 p-3 sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words font-semibold">{fiador.nombre}</p>
                      {fiador.telefono && <p className="break-words text-xs text-slate-600">{fiador.telefono}</p>}
                      <p className="text-sm tabular-nums text-slate-700">Pendiente {cop.format(totalPendiente)}</p>
                    </div>
                    <button onClick={() => exportarEstadoCuentaFiadorPDF(fiador.nombre, lista)} className={`${botonSecundario} shrink-0 px-3 text-sm`}>Exportar estado</button>
                  </div>
                  <div className="divide-y divide-slate-200 border-t border-slate-200">
                    {lista.map(f => {
                      const total = f.productos.reduce((a, p) => a + p.cantidad*p.valorUnitario, 0)
                      const abon = f.productos.reduce((a, p) => a + (p.abonado || 0), 0)
                      const pend = total - abon
                      return (
                        <div key={f.id} className="py-2">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
                            <span>{new Date().toLocaleDateString('es-CO')} · {f.productos.length} productos</span>
                            <span className="font-medium tabular-nums">Pendiente {cop.format(pend)}</span>
                          </div>
                          <details>
                            <summary className="min-h-11 cursor-pointer rounded-lg px-2 text-sm leading-11 font-medium text-blue-800 hover:bg-blue-50">Gestionar saldo</summary>
                            <form className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-[1fr_auto_auto_auto]" onSubmit={evento => {
                              evento.preventDefault()
                              const monto = Number(new FormData(evento.currentTarget).get('monto'))
                              if (monto > 0) void abonar(f.id, monto)
                            }}>
                              <input name="monto" type="number" inputMode="numeric" min="1" step="1" required aria-label="Monto a abonar" placeholder="Monto en COP" className={campoVenta} />
                              <button type="submit" className={`${botonPrimario} px-2 text-sm`}>Abonar</button>
                              <button type="button" onClick={() => abonar(f.id, pend)} className={`${botonSecundario} px-2 text-sm`}>Marcar como pagado</button>
                              <button type="button" onClick={() => eliminarFiado(f.id)} className={`${botonPeligro} px-2 text-sm`}>Eliminar registro</button>
                            </form>
                          </details>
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
    </div>
  )
}
