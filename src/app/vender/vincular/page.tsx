'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import Scanner, { activarSonidoEscaner } from '@/components/Scanner'
import { AvisoVenta, botonPrimario, botonSecundario, campoVenta, cop, EstadoCatalogo, useAvisoVenta, useCatalogoVenta } from '@/components/VentaUI'
import { apiVincularCodigo } from '@/lib/productos-api'
import { fuzzyIncludes } from '@/lib/search'
import type { Producto } from '@/lib/types'

export default function VincularCodigosPage() {
  const { productos, setProductos, cargando, fallo, cargar } = useCatalogoVenta()
  const { aviso, avisar } = useAvisoVenta()
  const [busqueda, setBusqueda] = useState('')
  const [seleccion, setSeleccion] = useState<string | null>(null)
  const [camara, setCamara] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [saltados, setSaltados] = useState<string[]>([])
  const enviando = useRef(false)
  const historial = useRef(new Map<string, number>())

  const sinCodigo = productos.filter(p => !p.codigo).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  const encontrados = sinCodigo.filter(p => fuzzyIncludes(busqueda, p.nombre))
  const actual = sinCodigo.find(p => p.id === seleccion)
  const total = productos.length
  const vinculados = total - sinCodigo.length

  function abrir(producto: Producto) {
    if (enviando.current) return
    activarSonidoEscaner()
    setSeleccion(producto.id)
    setSaltados(lista => lista.filter(id => id !== producto.id))
    setError('')
    setCamara(true)
  }

  function avanzar(desde: string, omitidos: string[]) {
    const indice = sinCodigo.findIndex(p => p.id === desde)
    const siguientes = [...sinCodigo.slice(indice + 1), ...sinCodigo.slice(0, indice)]
    const siguiente = siguientes.find(p => p.id !== desde && !omitidos.includes(p.id))
    setSeleccion(siguiente?.id ?? null)
    setCamara(Boolean(siguiente))
  }

  function saltar(producto: Producto) {
    if (enviando.current) return
    activarSonidoEscaner()
    const omitidos = [...saltados, producto.id]
    setSaltados(omitidos)
    setError('')
    avanzar(producto.id, omitidos)
  }

  async function vincular(producto: Producto, codigo: string) {
    if (enviando.current) return
    enviando.current = true
    setGuardando(true)
    setError('')
    try {
      const guardado = await apiVincularCodigo(producto, codigo)
      setProductos(lista => lista.map(item => item.id === guardado.id ? guardado : item))
      avisar(`Código vinculado a ${guardado.nombre}`)
      avanzar(producto.id, saltados)
    } catch (fallo) {
      const mensaje = fallo instanceof Error ? fallo.message : 'No se pudo vincular el código.'
      setError(mensaje)
      avisar(mensaje, true)
    } finally {
      enviando.current = false
      setGuardando(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 font-sans text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/productos" className="inline-flex min-h-11 items-center rounded-xl px-2 font-semibold text-blue-800 hover:bg-blue-50">‹ Volver a Productos</Link>
        <Link href="/productos/importar" className="inline-flex min-h-11 items-center rounded-xl px-2 font-semibold text-blue-800 hover:bg-blue-50">Importar CSV</Link>
      </div>
      <h1 className="text-3xl font-semibold tracking-tight">Vincular códigos</h1>
      <div className="space-y-2 rounded-2xl bg-[#102338] p-4 text-white">
        <p className="text-lg font-semibold">{vinculados} de {total} vinculados</p>
        <progress className="h-2 w-full overflow-hidden rounded-full accent-blue-400" max={total || 1} value={vinculados} aria-label="Progreso de vinculación" />
      </div>
      <input type="search" className={campoVenta} placeholder="Buscar producto sin código" aria-label="Buscar producto sin código"
        value={busqueda} onChange={evento => setBusqueda(evento.target.value)} />
      <EstadoCatalogo cargando={cargando} fallo={fallo} cargar={() => void cargar()} />
      {actual && !camara && (
        <section className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-3">
          <h2 className="font-semibold">{actual.nombre}</h2>
          {error && <p role="alert" className="text-amber-950">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button className={botonPrimario} disabled={guardando} onClick={() => abrir(actual)}>{guardando ? 'Vinculando…' : 'Escanear código'}</button>
            <button className={botonSecundario} disabled={guardando} onClick={() => saltar(actual)}>Saltar</button>
          </div>
        </section>
      )}
      {!cargando && !fallo && (encontrados.length ? (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {encontrados.map(producto => (
            <li key={producto.id}>
              <button type="button" disabled={guardando} className="flex min-h-12 w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-blue-50 disabled:opacity-50"
                onClick={() => abrir(producto)}>
                <span className="font-semibold">{producto.nombre}</span>
                <span className="shrink-0 text-sm tabular-nums text-slate-600">{cop.format(producto.precio)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-slate-600">
        {sinCodigo.length ? 'No hay coincidencias.' : 'Todos los productos tienen código.'}
      </p>)}
      {!camara && <AvisoVenta aviso={aviso} className="pointer-events-none fixed inset-x-3 top-16 z-50 mx-auto max-w-md" />}
      {camara && actual && (
        <Scanner key={actual.id} modo="uno" producto={actual.nombre} aviso={aviso} historial={historial.current} onCerrar={() => setCamara(false)}
          onCodigo={codigo => { void vincular(actual, codigo) }}>
          <div className="mx-auto max-w-lg"><button type="button" className={`${botonSecundario} w-full`} onClick={() => saltar(actual)}>Saltar</button></div>
        </Scanner>
      )}
    </div>
  )
}
