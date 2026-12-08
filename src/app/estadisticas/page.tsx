'use client'
import { useEffect, useMemo, useState } from 'react'
import { Producto, Venta } from '@/lib/types'
import { botonPrimario, botonSecundario, cop } from '@/components/VentaUI'

type Rango = 'diario' | 'semanal' | 'mensual'

function inicioDia(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function inicioSemana(d = new Date()) {
  const date = new Date(d)
  const day = (date.getDay() + 6) % 7
  date.setDate(date.getDate() - day)
  date.setHours(0, 0, 0, 0)
  return date
}

function inicioMes(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function dentroDeRango(fechaISO: string, rango: Rango) {
  const f = new Date(fechaISO)
  const ahora = new Date()
  let inicio: Date
  if (rango === 'diario') inicio = inicioDia(ahora)
  else if (rango === 'semanal') inicio = inicioSemana(ahora)
  else inicio = inicioMes(ahora)
  return f >= inicio && f <= ahora
}

export default function EstadisticasPage() {
  const [rango, setRango] = useState<Rango>('diario')
  const [ventas, setVentas] = useState<Venta[]>([])
  const [productos, setProductos] = useState<Producto[]>([])

  useEffect(() => {
    const cargar = async () => {
      const vRes = await fetch('/api/ventas', { cache: 'no-store' })
      const v = await vRes.json()
      setVentas(v)
      const pRes = await fetch('/api/productos', { cache: 'no-store' })
      if (pRes.ok) setProductos(await pRes.json())
    }
    cargar()
  }, [])

  const ventasFiltradas = useMemo(() => ventas.filter(v => dentroDeRango(v.fecha, rango)), [ventas, rango])
  const totalGanado = useMemo(() => ventasFiltradas.reduce((acc, v) => acc + (v.total || 0), 0), [ventasFiltradas])
  const itemsVendidos = useMemo(() => ventasFiltradas.flatMap(v => v.items), [ventasFiltradas])
  const cantidadVendidaPorProducto = useMemo(() => {
    const map = new Map<string, { nombre: string, cantidad: number }>()
    itemsVendidos.forEach(i => {
      const prev = map.get(i.idProducto) || { nombre: i.nombre, cantidad: 0 }
      prev.cantidad += i.cantidad
      map.set(i.idProducto, prev)
    })
    return Array.from(map.entries()).map(([id, info]) => ({ id, ...info }))
  }, [itemsVendidos])
  const topVendidos = useMemo(() => cantidadVendidaPorProducto.sort((a, b) => b.cantidad - a.cantidad).slice(0, 5), [cantidadVendidaPorProducto])
  const stockBajo = useMemo(() => productos.filter(p => p.stock <= 5), [productos])

  return (
    <div className="pagina-app">
      <div className="grid gap-3 sm:flex sm:items-center sm:justify-between">
        <h1 className="titulo-pagina">Estadísticas</h1>
        <div className="grid grid-cols-3 gap-2">
          {(['diario','semanal','mensual'] as Rango[]).map(op => (
            <button
              key={op}
              onClick={() => setRango(op)}
              aria-pressed={rango === op}
              className={`${rango === op ? botonPrimario : botonSecundario} px-2 text-sm sm:px-4`}
            >
              {op.charAt(0).toUpperCase() + op.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="col-span-2 rounded-xl border border-blue-200 bg-blue-50 p-3 sm:col-span-1">
          <p className="text-sm text-blue-900">Total ganado</p>
          <p className="break-words text-2xl font-semibold tabular-nums text-blue-950">{cop.format(totalGanado)}</p>
        </div>
        <div className="superficie p-3">
          <p className="text-sm text-slate-600">Ventas</p>
          <p className="text-xl font-semibold tabular-nums">{ventasFiltradas.length}</p>
        </div>
        <div className="superficie p-3">
          <p className="text-sm text-slate-600">Ítems vendidos</p>
          <p className="text-xl font-semibold tabular-nums">{itemsVendidos.reduce((acc,i)=>acc+i.cantidad,0)}</p>
        </div>
      </section>

      <section className="superficie p-4">
        <h2 className="font-semibold mb-2">Top vendidos</h2>
        {topVendidos.length === 0 ? (
          <p className="text-sm text-slate-600">Sin datos en este rango.</p>
        ) : (
          <div className="divide-y divide-slate-200">
            {topVendidos.map(t => (
              <div key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0 break-words text-sm font-medium">{t.nombre}</span>
                <span className="shrink-0 text-sm tabular-nums text-slate-700">{t.cantidad} unidades</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="superficie space-y-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">Productos con bajo stock</h2>
          {stockBajo.length > 0 && (
            <span className="rounded-lg bg-amber-50 px-2 py-1 text-sm font-medium text-amber-950">{stockBajo.length}</span>
          )}
        </div>
        {stockBajo.length === 0 ? (
          <p className="text-sm text-slate-600">Todos los productos tienen stock suficiente.</p>
        ) : (
          <div className="divide-y divide-slate-200">
            {stockBajo.map(p => (
              <div key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium">{p.nombre}</p>
                  <p className="text-xs text-slate-600">{p.categoria || 'Sin categoría'}</p>
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-amber-900">{p.stock} u.</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
