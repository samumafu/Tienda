'use client'

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { apiObtenerProductos } from '@/lib/productos-api'
import type { Producto } from '@/lib/types'

export const botonPrimario = 'min-h-11 rounded-xl bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:opacity-50'
export const botonSecundario = 'min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50'
export const campoVenta = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-950 outline-offset-2 focus-visible:outline-2 focus-visible:outline-blue-700'

export const cop = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', maximumFractionDigits: 0
})

export function DialogoVenta({ titulo, onCerrar, children }: {
  titulo: string
  onCerrar: () => void
  children: ReactNode
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const elemento = dialogo.current
    elemento?.showModal()
    return () => elemento?.close()
  }, [])

  return (
    <dialog ref={dialogo} aria-labelledby={id} onCancel={evento => { evento.preventDefault(); onCerrar() }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-slate-900 backdrop:bg-slate-950/60 sm:inset-0 sm:m-auto sm:w-[min(94vw,34rem)] sm:rounded-2xl">
      <header className="mb-4 flex items-center justify-between gap-2">
        <h2 id={id} className="text-xl font-semibold">{titulo}</h2>
        <button type="button" className={botonSecundario} onClick={onCerrar}>Cerrar</button>
      </header>
      {children}
    </dialog>
  )
}

type AccionAviso = { etiqueta: string; ejecutar: () => void }
export type Aviso = { texto: string; error: boolean; accion?: AccionAviso }

export function useAvisoVenta() {
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(temporizador.current), [])

  function cerrarAviso() {
    clearTimeout(temporizador.current)
    setAviso(null)
  }

  function avisar(texto: string, error = false, accion?: AccionAviso) {
    clearTimeout(temporizador.current)
    setAviso({ texto, error, accion })
    if (!accion) temporizador.current = setTimeout(() => setAviso(null), error ? 5500 : 2400)
  }

  return { aviso, avisar, cerrarAviso }
}

export function AvisoVenta({ aviso, className = '', onCerrar }: { aviso: Aviso | null; className?: string; onCerrar?: () => void }) {
  return (
    <div className={className} aria-live="polite" aria-atomic="true">
      {aviso && (
        <div className={`rounded-xl px-4 py-3 font-medium shadow-lg ${aviso.error ? 'bg-amber-100 text-amber-950' : 'bg-emerald-100 text-emerald-950'}`}>
          <p role={aviso.error ? 'alert' : undefined}>{aviso.texto}</p>
          {aviso.accion && (
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={botonPrimario} onClick={aviso.accion.ejecutar}>{aviso.accion.etiqueta}</button>
              {onCerrar && <button type="button" className={botonSecundario} onClick={onCerrar}>Cerrar aviso</button>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function useCatalogoVenta() {
  const [productos, setProductos] = useState<Producto[]>([])
  const [cargando, setCargando] = useState(true)
  const [fallo, setFallo] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const lista = await apiObtenerProductos()
      setProductos(lista)
      setFallo(false)
      return lista
    } catch {
      setFallo(true)
      return null
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => { void cargar() }, [cargar])
  return { productos, setProductos, cargar, cargando, fallo }
}

export function EstadoCatalogo({ cargando, fallo, cargar }: {
  cargando: boolean
  fallo: boolean
  cargar: () => void
}) {
  if (cargando) return <p role="status" className="text-sm text-slate-600">Cargando productos…</p>
  if (!fallo) return null
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-100 p-3 text-amber-950">
      No se pudieron cargar los productos.
      <button className={botonSecundario} onClick={cargar}>Reintentar</button>
    </div>
  )
}
