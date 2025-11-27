'use client'
import { useEffect, useMemo, useState } from 'react'
import { Producto, Venta } from '@/lib/types'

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
      const p = await pRes.json()
      setProductos(p)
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
    <div className="max-w-4xl mx-auto p-5 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Estadísticas</h1>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {(['diario','semanal','mensual'] as Rango[]).map(op => (
            <button
              key={op}
              onClick={() => setRango(op)}
              className={`px-3 py-2 rounded-xl border ${rango === op ? 'bg-blue-600 text-white border-blue-600' : 'bg-white/70 text-gray-700 border-gray-200'} backdrop-blur shrink-0`}
            >
              {op.charAt(0).toUpperCase() + op.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white/70 backdrop-blur rounded-2xl shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600">Total ganado</p>
          <p className="text-2xl font-semibold">${totalGanado.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        </div>
        <div className="bg-white/70 backdrop-blur rounded-2xl shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600">Ventas</p>
          <p className="text-2xl font-semibold">{ventasFiltradas.length}</p>
        </div>
        <div className="bg-white/70 backdrop-blur rounded-2xl shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600">Ítems vendidos</p>
          <p className="text-2xl font-semibold">{itemsVendidos.reduce((acc,i)=>acc+i.cantidad,0)}</p>
        </div>
      </section>

      <section className="bg-white/70 backdrop-blur rounded-2xl shadow-sm border border-gray-200 p-4">
        <h2 className="font-semibold mb-2">Top vendidos</h2>
        {topVendidos.length === 0 ? (
          <p className="text-sm text-gray-500">Sin datos en este rango.</p>
        ) : (
          <div className="space-y-2">
            {topVendidos.map(t => (
              <div key={t.id} className="flex items-center justify-between border border-gray-200 rounded-xl px-3 py-2">
                <span className="text-sm font-medium">{t.nombre}</span>
                <span className="text-sm text-gray-700">{t.cantidad} unidades</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white/70 backdrop-blur rounded-2xl shadow-sm border border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Productos con bajo stock</h2>
          {stockBajo.length > 0 && (
            <span className="px-3 py-1.5 rounded-xl bg-red-100 text-red-700 border border-red-200">Alerta: {stockBajo.length}</span>
          )}
        </div>
        {stockBajo.length === 0 ? (
          <p className="text-sm text-gray-500">Todos los productos tienen stock suficiente.</p>
        ) : (
          <div className="space-y-2 mt-2">
            {stockBajo.map(p => (
              <div key={p.id} className="flex items-center justify-between border border-gray-200 rounded-xl px-3 py-2">
                <div>
                  <p className="text-sm font-medium">{p.nombre}</p>
                  <p className="text-xs text-gray-600">{p.categoria || 'Sin categoría'}</p>
                </div>
                <span className="text-sm font-semibold text-red-700">{p.stock} u.</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
