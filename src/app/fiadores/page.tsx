'use client'
import { useEffect, useMemo, useState } from 'react'
import { Fiador, Fiado } from '@/lib/types'
import { exportarEstadoCuentaFiadorPDF } from '@/lib/pdf'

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
    <div className="max-w-4xl mx-auto p-5 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Fiadores</h1>
      </div>

      <section className="bg-white/70 backdrop-blur rounded-2xl shadow-sm border border-gray-200 p-4">
        <h2 className="font-semibold mb-2">Agregar fiador</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Nombre" className="border rounded-xl px-3 py-2" />
          <input value={telefono} onChange={e => setTelefono(e.target.value)} placeholder="Teléfono (opcional)" className="border rounded-xl px-3 py-2" />
          <button onClick={crearFiador} className="px-3 py-2 rounded-xl bg-blue-600 text-white">Crear</button>
        </div>
      </section>

      <section className="bg-white/70 backdrop-blur rounded-2xl shadow-sm border border-gray-200 p-4">
        <h2 className="font-semibold mb-2">Perfiles</h2>
        {fiadosPorFiador.length === 0 ? (
          <p className="text-sm text-gray-500">No hay fiadores con deudas registradas.</p>
        ) : (
          <div className="space-y-3">
            {fiadosPorFiador.map(({ fiador, lista }) => {
              const totalPendiente = lista.reduce((acc, f) => acc + f.productos.reduce((a, p) => a + (p.cantidad*p.valorUnitario - (p.abonado || 0)), 0), 0)
              return (
                <div key={fiador.id} className="bg-white rounded-xl border border-gray-200 p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{fiador.nombre}</p>
                      {fiador.telefono && <p className="text-xs text-gray-600">{fiador.telefono}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">Pendiente: ${totalPendiente.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      <button onClick={() => exportarEstadoCuentaFiadorPDF(fiador.nombre, lista)} className="px-3 py-1.5 rounded-xl bg-gray-100">Exportar estado</button>
                    </div>
                  </div>
                  <div className="mt-2 space-y-2">
                    {lista.map(f => {
                      const total = f.productos.reduce((a, p) => a + p.cantidad*p.valorUnitario, 0)
                      const abon = f.productos.reduce((a, p) => a + (p.abonado || 0), 0)
                      const pend = total - abon
                      return (
                        <div key={f.id} className="border rounded-xl px-3 py-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm">{new Date().toLocaleDateString('es-ES')} · {f.productos.length} productos</span>
                            <span className="text-sm">Pendiente ${pend.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                          </div>
                          <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                            <input type="number" min="0" step="0.01" placeholder="Abonar" className="border rounded-xl px-3 py-2" onKeyDown={e => {
                              if (e.key === 'Enter') {
                                const valor = Number((e.target as HTMLInputElement).value)
                                if (!isNaN(valor) && valor > 0) abonar(f.id, valor)
                              }
                            }} />
                            <button onClick={() => abonar(f.id, pend)} className="px-3 py-2 rounded-xl bg-blue-600 text-white">Marcar como pagado</button>
                            <button onClick={() => eliminarFiado(f.id)} className="px-3 py-2 rounded-xl bg-red-100 text-red-700">Eliminar registro</button>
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
    </div>
  )
}
