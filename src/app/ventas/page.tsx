'use client'

import { useEffect, useState } from 'react'
import type { ItemVenta, Venta } from '@/lib/types'
import { exportarVentaPDF } from '@/lib/pdf'
import { botonSecundario, cop } from '@/components/VentaUI'

function ProductosVendidos({ items }: { items: ItemVenta[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map(item => (
        <li key={item.idProducto} className="text-sm leading-snug [overflow-wrap:anywhere]">
          <span className="font-medium">{item.nombre}</span>
          <span className="ml-1.5 whitespace-nowrap text-slate-600">×{item.cantidad}</span>
        </li>
      ))}
    </ul>
  )
}

function TarjetaVenta({ venta }: { venta: Venta }) {
  const productosAdicionales = venta.items.length > 3 ? venta.items.slice(1) : []

  return (
    <li className="superficie p-3 sm:px-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {venta.items.length > 0 ? (
            <ProductosVendidos items={productosAdicionales.length ? venta.items.slice(0, 1) : venta.items} />
          ) : (
            <p className="text-sm text-slate-600">Sin productos registrados.</p>
          )}
          {productosAdicionales.length > 0 && (
            <details className="group">
              <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-md text-sm font-semibold text-blue-800 focus-visible:outline-2 focus-visible:outline-blue-700 [&::-webkit-details-marker]:hidden">
                <span className="group-open:hidden">Ver {productosAdicionales.length} más</span>
                <span className="hidden group-open:inline">Ocultar productos</span>
                <svg className="size-4 shrink-0 group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <ProductosVendidos items={productosAdicionales} />
            </details>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <p className="font-semibold tabular-nums">{cop.format(venta.total)}</p>
          <button type="button" onClick={() => exportarVentaPDF(venta)} className={`${botonSecundario} px-3 text-sm`}>Exportar PDF</button>
        </div>
      </div>
      <time dateTime={venta.fecha} className="mt-2 block text-xs text-slate-600">
        {new Date(venta.fecha).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}
      </time>
    </li>
  )
}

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
      {ventas.length === 0 ? (
        <p className="estado-vacio">No hay ventas registradas.</p>
      ) : (
        <ul className="grid gap-3">
          {ventas.map(venta => <TarjetaVenta key={venta.id} venta={venta} />)}
        </ul>
      )}
    </div>
  )
}
