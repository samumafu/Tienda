'use client'

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { v4 as uuid } from 'uuid'
import type { Fiador } from '@/lib/types'
import { AvisoVenta, botonPrimario, botonSecundario, campoVenta, cop, DialogoVenta, type Aviso } from './VentaUI'

export default function FiadorVenta({ total, ocupado, aviso, onConfirmar, onCerrar }: {
  total: number
  ocupado: boolean
  aviso: Aviso | null
  onConfirmar: (fiador: Fiador) => Promise<void>
  onCerrar: () => void
}) {
  const [fiadores, setFiadores] = useState<Fiador[]>([])
  const [seleccion, setSeleccion] = useState('')
  const [nombre, setNombre] = useState('')
  const [nuevo, setNuevo] = useState(false)
  const [error, setError] = useState('')
  const [falloCarga, setFalloCarga] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const enviando = useRef(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const respuesta = await fetch('/api/fiadores', { cache: 'no-store' })
      if (!respuesta.ok) throw new Error()
      setFiadores(await respuesta.json())
      setFalloCarga(false)
    } catch {
      setFalloCarga(true)
    } finally {
      setCargando(false)
    }
  }, [])
  useEffect(() => { void cargar() }, [cargar])

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (enviando.current || ocupado) return
    enviando.current = true
    setGuardando(true)
    setError('')
    try {
      let fiador = fiadores.find(persona => persona.id === seleccion)
      if (nuevo && nombre.trim()) {
        const respuesta = await fetch('/api/fiadores', {
          method: 'POST', body: JSON.stringify({ id: uuid(), nombre: nombre.trim() })
        }).catch(() => {
          throw new Error('No se pudo conectar para crear el fiador.')
        })
        const datos = await respuesta.json().catch(() => null) as { fiador?: Fiador } | null
        if (!respuesta.ok || !datos?.fiador) throw new Error('No se pudo crear el fiador.')
        const creado = datos.fiador
        setFiadores(lista => lista.some(persona => persona.id === creado.id) ? lista : [...lista, creado])
        fiador = creado
        setSeleccion(fiador.id)
        setNuevo(false)
      }
      if (!fiador || (nuevo && !nombre.trim())) throw new Error('Selecciona un fiador o escribe su nombre.')
      await onConfirmar(fiador)
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se pudo registrar el fiado.')
    } finally {
      enviando.current = false
      setGuardando(false)
    }
  }

  return (
    <DialogoVenta titulo="Fiar carrito" onCerrar={() => { if (!enviando.current && !ocupado) onCerrar() }}>
      <form className="space-y-3" onSubmit={confirmar}>
        <p className="text-xl font-semibold">{cop.format(total)}</p>
        <AvisoVenta aviso={aviso?.error ? aviso : null} />
        {cargando && <p role="status">Cargando fiadores…</p>}
        {falloCarga && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-100 p-3 text-amber-950">
            No se pudieron cargar los fiadores.
            <button type="button" className={botonSecundario} onClick={cargar}>Reintentar</button>
          </div>
        )}
        {nuevo ? (
          <label className="block space-y-1">
            <span>Nombre del fiador</span>
            <input className={campoVenta} required value={nombre} onChange={evento => setNombre(evento.target.value)} />
          </label>
        ) : (
          <label className="block space-y-1">
            <span>Elegir fiador</span>
            <select className={campoVenta} value={seleccion} onChange={evento => setSeleccion(evento.target.value)}>
              <option value="">Seleccionar</option>
              {fiadores.map(fiador => <option key={fiador.id} value={fiador.id}>{fiador.nombre}</option>)}
            </select>
          </label>
        )}
        <button type="button" className={botonSecundario} disabled={ocupado || guardando} onClick={() => setNuevo(valor => !valor)}>
          {nuevo ? 'Elegir uno existente' : 'Crear fiador'}
        </button>
        {error && <p role="alert" className="rounded-lg bg-amber-100 p-3 text-amber-950">{error}</p>}
        <button type="submit" className={`${botonPrimario} w-full`} disabled={ocupado || guardando || !(nuevo ? nombre.trim() : seleccion)}>
          {guardando || ocupado ? 'Guardando…' : 'Confirmar fiado'}
        </button>
      </form>
    </DialogoVenta>
  )
}
