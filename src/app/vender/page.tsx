'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { v4 as uuid } from 'uuid'
import CodigoDesconocido from '@/components/CodigoDesconocido'
import FiadorVenta from '@/components/FiadorVenta'
import Scanner, { activarSonidoEscaner, type ModoScanner } from '@/components/Scanner'
import { AvisoVenta, botonPrimario, botonSecundario, campoVenta, cop, DialogoVenta, EstadoCatalogo, useAvisoVenta, useCatalogoVenta } from '@/components/VentaUI'
import { exportarFiadoPDF, exportarVentaPDF } from '@/lib/pdf'
import { fuzzyIncludes } from '@/lib/search'
import type { Fiado, Fiador, ItemVenta, Producto, Venta } from '@/lib/types'

const CARRITO_LOCAL = 'tienda:carrito-venta'
const RECIBO_AUTOMATICO = 'tienda:recibo-automatico'

function leerCarrito(): ItemVenta[] {
  try {
    const carrito: unknown = JSON.parse(localStorage.getItem(CARRITO_LOCAL) ?? '[]')
    if (Array.isArray(carrito)) {
      return carrito.filter((p): p is ItemVenta => p && typeof p.idProducto === 'string' &&
        typeof p.nombre === 'string' && Number.isSafeInteger(p.cantidad) && p.cantidad > 0 &&
        Number.isFinite(p.precioUnitario) && p.precioUnitario >= 0)
    }
  } catch { /* La venta puede continuar sin almacenamiento local. */ }
  return []
}

function FilaCarrito({ item, stock, ocupado, cambiar, quitar }: {
  item: ItemVenta
  stock?: number
  ocupado: boolean
  cambiar: (cantidad: number) => void
  quitar: () => void
}) {
  const [borrador, setBorrador] = useState<string | null>(null)

  return (
    <li className="space-y-2 bg-white px-3 py-3 sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="font-semibold text-slate-950">{item.nombre}</span>
        <span className="shrink-0 text-sm tabular-nums text-slate-600">{cop.format(item.precioUnitario)} c/u</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-slate-300">
          <button type="button" aria-label={`Restar una unidad de ${item.nombre}`} disabled={ocupado || item.cantidad <= 1}
            className="min-h-11 min-w-11 rounded-l-xl text-xl font-semibold hover:bg-slate-100 disabled:opacity-40"
            onClick={() => cambiar(item.cantidad - 1)}>−</button>
          <input type="text" inputMode="numeric" aria-label={`Cantidad de ${item.nombre}`}
            value={borrador ?? String(item.cantidad)} disabled={ocupado}
            className="min-h-11 w-15 border-x border-slate-300 text-center text-base font-semibold tabular-nums outline-offset-2"
            onFocus={evento => evento.target.select()}
            onBlur={() => setBorrador(null)}
            onKeyDown={evento => { if (evento.key === 'Enter') evento.currentTarget.blur() }}
            onChange={evento => {
              const valor = evento.target.value.replace(/[^0-9]/g, '')
              setBorrador(valor)
              const cantidad = Number(valor)
              if (Number.isSafeInteger(cantidad) && cantidad > 0) cambiar(cantidad)
            }}
          />
          <button type="button" aria-label={`Sumar una unidad de ${item.nombre}`} disabled={ocupado}
            className="min-h-11 min-w-11 rounded-r-xl text-xl font-semibold hover:bg-slate-100 disabled:opacity-40"
            onClick={() => cambiar(item.cantidad + 1)}>+</button>
        </div>
        <button type="button" aria-label={`Quitar ${item.nombre}`} disabled={ocupado} className="min-h-11 rounded-lg px-3 text-sm font-medium text-red-800 hover:bg-red-50 disabled:opacity-40" onClick={quitar}>Quitar</button>
      </div>
      {stock !== undefined && item.cantidad > stock && (
        <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm font-medium text-amber-950">Stock disponible {stock} · Cantidad en carrito {item.cantidad}</p>
      )}
    </li>
  )
}

type Advertencia = { fiador: Fiador | null; productos: string[] }
type Intento = { clave: string; id: string; fecha: string }

export default function VenderPage() {
  const { productos, setProductos, cargar, cargando, fallo } = useCatalogoVenta()
  const { aviso, avisar, cerrarAviso } = useAvisoVenta()
  const [carrito, setCarrito] = useState<ItemVenta[]>([])
  const [carritoCargado, setCarritoCargado] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [modo, setModo] = useState<ModoScanner | null>(null)
  const [consultandoCodigo, setConsultandoCodigo] = useState(false)
  const [codigoNuevo, setCodigoNuevo] = useState<string | null>(null)
  const [fiar, setFiar] = useState(false)
  const [advertencia, setAdvertencia] = useState<Advertencia | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [reciboAutomatico, setReciboAutomatico] = useState(false)
  const operando = useRef(false)
  const intento = useRef<Intento | null>(null)
  const historial = useRef(new Map<string, number>())

  useEffect(() => {
    setCarrito(leerCarrito())
    setCarritoCargado(true)
    try { setReciboAutomatico(localStorage.getItem(RECIBO_AUTOMATICO) === 'true') } catch {}
  }, [])

  useEffect(() => {
    if (!carritoCargado) return
    try { localStorage.setItem(CARRITO_LOCAL, JSON.stringify(carrito)) } catch {}
  }, [carrito, carritoCargado])

  const total = carrito.reduce((suma, item) => suma + item.cantidad * item.precioUnitario, 0)
  const unidades = carrito.reduce((suma, item) => suma + item.cantidad, 0)
  const catalogo = new Map(productos.map(p => [p.id, p]))
  const consulta = busqueda.trim()
  const resultados = consulta ? productos.filter(p =>
    fuzzyIncludes(consulta, p.nombre) || (p.codigo && fuzzyIncludes(consulta, p.codigo))
  ).sort((a, b) => Number(b.codigo === consulta) - Number(a.codigo === consulta)) : []

  function agregar(producto: Producto) {
    setCarrito(lista => lista.some(item => item.idProducto === producto.id)
      ? lista.map(item => item.idProducto === producto.id && item.cantidad < Number.MAX_SAFE_INTEGER
        ? { ...item, cantidad: item.cantidad + 1 } : item)
      : [...lista, { idProducto: producto.id, nombre: producto.nombre, cantidad: 1, precioUnitario: producto.precio }])
    avisar(`${producto.nombre} agregado`)
  }

  function cambiarCantidad(id: string, cantidad: number) {
    if (!Number.isSafeInteger(cantidad) || cantidad < 1) return
    setCarrito(lista => lista.map(item => item.idProducto === id ? { ...item, cantidad } : item))
  }

  function cambiarReciboAutomatico(activado: boolean) {
    setReciboAutomatico(activado)
    try { localStorage.setItem(RECIBO_AUTOMATICO, String(activado)) } catch {}
  }

  function abrirScanner(tipo: ModoScanner) {
    activarSonidoEscaner()
    setModo(tipo)
  }

  function leerCodigo(codigo: string) {
    const producto = productos.find(p => p.codigo === codigo)
    if (producto) {
      agregar(producto)
      return true
    }
    setConsultandoCodigo(true)
    void cargar().then(lista => {
      setConsultandoCodigo(false)
      if (!lista) { avisar('No se pudo buscar el código. Reintenta la carga de productos.', true); return }
      const actualizado = lista.find(p => p.codigo === codigo)
      if (actualizado) agregar(actualizado)
      else setCodigoNuevo(codigo)
    })
    return false
  }

  function productoGuardado(producto: Producto) {
    setProductos(lista => lista.some(p => p.id === producto.id)
      ? lista.map(p => p.id === producto.id ? producto : p)
      : [...lista, producto])
    setCodigoNuevo(null)
    agregar(producto)
  }

  async function registrar(fiador: Fiador | null, confirmado = false) {
    if (operando.current || carrito.length === 0) return
    operando.current = true
    setOcupado(true)
    try {
      if (!confirmado) {
        const lista = await cargar()
        const existencias = new Map((lista ?? productos).map(p => [p.id, p.stock]))
        const faltantes = carrito.filter(item => {
          const stock = existencias.get(item.idProducto)
          return stock === undefined ? lista !== null : item.cantidad > stock
        })
        if (faltantes.length) {
          setAdvertencia({ fiador, productos: faltantes.map(item => item.nombre) })
          return
        }
      }
      const clave = JSON.stringify([fiador?.id, carrito])
      if (intento.current?.clave !== clave) intento.current = { clave, id: uuid(), fecha: new Date().toISOString() }
      const { id, fecha } = intento.current
      const venta: Venta = { id, fecha, total, items: carrito }
      const fiado: Fiado | null = fiador && {
        id,
        nombre: fiador.nombre,
        fiadorId: fiador.id,
        productos: carrito.map(item => ({
          idProducto: item.idProducto, producto: item.nombre, cantidad: item.cantidad,
          valorUnitario: item.precioUnitario, fecha, abonado: 0
        }))
      }
      const res = await fetch(fiado ? '/api/fiados' : '/api/ventas', {
        method: 'POST', body: JSON.stringify(fiado ?? venta)
      })
      const datos = await res.json() as { ok?: boolean }
      if (!res.ok || !datos.ok) throw new Error(fiado ? 'No se pudo registrar el fiado.' : 'No se pudo registrar la venta.')
      intento.current = null
      setCarrito([])
      setFiar(false)
      setAdvertencia(null)
      const mensaje = fiado ? 'Fiado registrado.' : 'Venta registrada.'
      const accion = { etiqueta: 'Descargar recibo', ejecutar: descargar }
      function descargar() {
        try {
          if (fiado) exportarFiadoPDF(fiado)
          else exportarVentaPDF(venta)
          avisar(mensaje, false, accion)
        } catch {
          avisar(`${mensaje} No se pudo descargar el recibo.`, true, accion)
        }
      }
      if (reciboAutomatico) descargar()
      else avisar(mensaje, false, accion)
      void cargar()
    } catch {
      avisar(fiador ? 'No se pudo registrar el fiado. Inténtalo de nuevo.' : 'No se pudo registrar la venta. Inténtalo de nuevo.', true)
    } finally {
      operando.current = false
      setOcupado(false)
    }
  }

  const scannerBloqueado = cargando || fallo || ocupado || consultandoCodigo
  const avisoOperativo = aviso?.accion ? null : aviso

  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-[calc(11rem+env(safe-area-inset-bottom))] font-sans text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Vender</h1>
        <Link href="/vender/vincular" className="inline-flex min-h-11 items-center rounded-xl px-3 font-semibold text-blue-800 hover:bg-blue-50">Vincular códigos</Link>
      </div>

      <div className="space-y-2">
        <input type="search" className={campoVenta} placeholder="Buscar por nombre o código" aria-label="Buscar por nombre o código"
          value={busqueda} onChange={evento => setBusqueda(evento.target.value)} />
        <EstadoCatalogo cargando={cargando} fallo={fallo} cargar={() => void cargar()} />
        {consultandoCodigo && !modo && <p role="status" className="text-sm text-slate-600">Buscando código…</p>}
        {consulta && !fallo && !cargando && (
          resultados.length ? (
            <ul className="max-h-60 divide-y divide-slate-200 overflow-y-auto rounded-xl border border-slate-200 bg-white">
              {resultados.map(producto => (
                <li key={producto.id}>
                  <button type="button" className="flex min-h-12 w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-blue-50 disabled:opacity-40"
                    disabled={ocupado} onClick={() => { agregar(producto); setBusqueda('') }}>
                    <span className="font-medium">{producto.nombre}</span>
                    <span className="shrink-0 tabular-nums">{cop.format(producto.precio)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-600">No hay productos que coincidan.</p>
        )}
      </div>

      <section aria-label="Escanear productos" className="grid grid-cols-2 gap-2 rounded-2xl bg-[#102338] p-3 sm:p-4">
        <button type="button" className="min-h-12 rounded-xl bg-white px-2 py-2 font-semibold text-slate-950 hover:bg-blue-50 disabled:opacity-40" disabled={scannerBloqueado} onClick={() => abrirScanner('uno')}>Escanear uno</button>
        <button type="button" className="min-h-12 rounded-xl border border-blue-300/70 bg-blue-700 px-2 py-2 font-semibold text-white hover:bg-blue-800 disabled:opacity-40" disabled={scannerBloqueado} onClick={() => abrirScanner('varios')}>Escanear varios</button>
      </section>

      <section aria-labelledby="titulo-carrito" className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="titulo-carrito" className="text-xl font-semibold">Carrito</h2>
          <span className="text-sm text-slate-600">{unidades} {unidades === 1 ? 'unidad' : 'unidades'}</span>
        </div>
        {carrito.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-600">Escanea o busca un producto para empezar.</p>
        ) : (
          <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
            {carrito.map(item => (
              <FilaCarrito key={item.idProducto} item={item} stock={catalogo.get(item.idProducto)?.stock ?? (!cargando && !fallo ? 0 : undefined)}
                ocupado={ocupado} cambiar={cantidad => cambiarCantidad(item.idProducto, cantidad)}
                quitar={() => setCarrito(lista => lista.filter(p => p.idProducto !== item.idProducto))} />
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Total y pago" className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_#17255412]">
        <div className="mx-auto max-w-2xl space-y-2">
          <div className="flex items-baseline justify-between gap-2"><span className="font-semibold">Total</span><strong className="text-2xl tabular-nums">{cop.format(total)}</strong></div>
          <div className="grid grid-cols-[2fr_1fr] gap-2">
            <button type="button" className={botonPrimario} disabled={ocupado || !carrito.length} onClick={() => void registrar(null)}>{ocupado && !fiar ? 'Guardando…' : 'Cobrar'}</button>
            <button type="button" className={botonSecundario} disabled={ocupado || !carrito.length} onClick={() => setFiar(true)}>Fiar</button>
          </div>
          <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" role="switch" className="peer sr-only" checked={reciboAutomatico} disabled={ocupado}
              onChange={evento => cambiarReciboAutomatico(evento.target.checked)} />
            <span aria-hidden="true" className="relative h-6 w-11 rounded-full bg-slate-500 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:content-[''] peer-checked:bg-blue-700 peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-700" />
            Descargar recibo siempre
          </label>
        </div>
      </section>

      {!modo && !fiar && !advertencia && (
        <AvisoVenta aviso={aviso} onCerrar={cerrarAviso} className={`fixed inset-x-3 z-50 mx-auto max-w-md ${aviso?.accion
          ? 'bottom-[calc(10rem+env(safe-area-inset-bottom))]'
          : 'pointer-events-none top-16'}`} />
      )}

      {modo && (
        <Scanner modo={modo} historial={historial.current} pausado={consultandoCodigo || Boolean(codigoNuevo)} onCodigo={leerCodigo} aviso={avisoOperativo} onCerrar={() => setModo(null)}>
          {modo === 'varios' && (
            <div className="mx-auto max-w-lg space-y-1">
              <div className="flex justify-between gap-2 font-semibold"><span>{unidades} {unidades === 1 ? 'unidad' : 'unidades'}</span><span>{cop.format(total)}</span></div>
              <ul aria-label="Resumen del carrito" className="max-h-[19dvh] space-y-1 overflow-y-auto text-sm text-slate-200">
                {carrito.map(item => <li key={item.idProducto} className="flex justify-between gap-2"><span>{item.nombre}</span><span>×{item.cantidad}</span></li>)}
              </ul>
              {consultandoCodigo && <p role="status" className="text-sm">Buscando código…</p>}
            </div>
          )}
        </Scanner>
      )}
      {codigoNuevo && <CodigoDesconocido codigo={codigoNuevo} productos={productos} onCerrar={() => setCodigoNuevo(null)} onGuardar={productoGuardado} />}
      {fiar && <FiadorVenta total={total} ocupado={ocupado} aviso={avisoOperativo} onCerrar={() => setFiar(false)} onConfirmar={fiador => registrar(fiador)} />}
      {advertencia && (
        <DialogoVenta titulo="Stock insuficiente" onCerrar={() => { if (!ocupado) setAdvertencia(null) }}>
          <div className="space-y-4">
            <ul className="list-inside list-disc rounded-xl bg-amber-100 p-3 text-amber-950">{advertencia.productos.map((nombre, i) => <li key={i}>{nombre}</li>)}</ul>
            <p>La cantidad supera las existencias. ¿Quieres registrar la operación de todos modos?</p>
            <AvisoVenta aviso={avisoOperativo?.error ? avisoOperativo : null} />
            <button type="button" className={`${botonPrimario} w-full`} disabled={ocupado} onClick={() => void registrar(advertencia.fiador, true)}>
              {advertencia.fiador ? 'Fiar de todos modos' : 'Cobrar de todos modos'}
            </button>
          </div>
        </DialogoVenta>
      )}
    </div>
  )
}
