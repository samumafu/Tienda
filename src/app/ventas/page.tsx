'use client'
import { useEffect, useState } from 'react'
import { Venta } from '@/lib/types'
import { exportarVentaPDF } from '@/lib/pdf'
import { botonSecundario, cop } from '@/components/VentaUI'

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
    <div className="pagina-app">
      <h1 className="titulo-pagina">Ventas</h1>
      <section className="superficie">
        {ventas.length === 0 ? (
          <p className="p-4 text-sm text-slate-600">No hay ventas registradas.</p>
        ) : (
          <div className="divide-y divide-slate-200">
            {ventas.map(v => (
              <div key={v.id} className="flex items-center justify-between gap-2 p-3 sm:px-4">
                <div className="min-w-0">
                  <p className="font-semibold tabular-nums">{cop.format(v.total)}</p>
                  <p className="text-xs text-slate-600">{new Date(v.fecha).toLocaleString('es-CO')} · {v.items.length} ítem(s)</p>
                </div>
                <button onClick={() => exportarVentaPDF(v)} className={`${botonSecundario} shrink-0 px-3 text-sm`}>Exportar PDF</button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
