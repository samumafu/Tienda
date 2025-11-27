'use client'
import { useEffect, useState } from 'react'
import { Venta } from '@/lib/types'
import { exportarVentaPDF } from '@/lib/pdf'

export default function VentasPage() {
  const [ventas, setVentas] = useState<Venta[]>([])

  useEffect(() => {
    const cargar = async () => {
      const res = await fetch('/api/ventas', { cache: 'no-store' })
      const v = await res.json()
      setVentas(v)
    }
    cargar()
    const interval = setInterval(async () => {
      const res = await fetch('/api/ventas', { cache: 'no-store' })
      const v = await res.json()
      setVentas(v)
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="max-w-3xl mx-auto p-5 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Ventas</h1>
      <section className="bg-white/70 backdrop-blur rounded-2xl shadow-sm border border-gray-200 p-4">
        {ventas.length === 0 ? (
          <p className="text-sm text-gray-500">No hay ventas registradas.</p>
        ) : (
          <div className="space-y-2">
            {ventas.map(v => (
              <div key={v.id} className="flex items-center justify-between border border-gray-200 rounded-xl px-3 py-2">
                <div>
                  <p className="text-sm font-medium">{new Date(v.fecha).toLocaleString('es-ES')}</p>
                  <p className="text-xs text-gray-600">{v.items.length} ítem(s) · Total ${v.total.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </div>
                <button onClick={() => exportarVentaPDF(v)} className="px-3 py-1.5 rounded-xl bg-gray-100">Exportar PDF</button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
