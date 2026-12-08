'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { apiGuardarProducto, apiVincularCodigo } from '@/lib/productos-api'
import { entradaEntera } from '@/lib/entrada-entera'
import { fuzzyIncludes } from '@/lib/search'
import { CATEGORIAS, type Categoria, type Producto } from '@/lib/types'
import { botonPrimario, botonSecundario, campoVenta, cop, DialogoVenta } from './VentaUI'

type Reconocimiento = {
  lang: string
  onresult: ((evento: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((evento: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

const CATEGORIA_SESION = 'tienda:categoria-venta'
const PRECIOS = [1000, 2000, 5000, 10000, 20000, 50000]

export default function CodigoDesconocido({ codigo, productos, onGuardar, onCerrar }: {
  codigo: string
  productos: Producto[]
  onGuardar: (producto: Producto) => void
  onCerrar: () => void
}) {
  const [opcion, setOpcion] = useState<'existente' | 'nuevo' | null>(null)
  const [reemplazo, setReemplazo] = useState<Producto | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [nombre, setNombre] = useState('')
  const [categoria, setCategoria] = useState<Categoria>('Otros')
  const [precio, setPrecio] = useState('')
  const [stock, setStock] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [microfono, setMicrofono] = useState(false)
  const [escuchando, setEscuchando] = useState(false)
  const voz = useRef<Reconocimiento | null>(null)
  const enviando = useRef(false)

  useEffect(() => {
    const navegador = window as Window & {
      SpeechRecognition?: new () => Reconocimiento
      webkitSpeechRecognition?: new () => Reconocimiento
    }
    const Speech = navegador.SpeechRecognition ?? navegador.webkitSpeechRecognition
    if (Speech) {
      const reconocimiento = new Speech()
      reconocimiento.lang = 'es-CO'
      reconocimiento.onresult = evento => setNombre(evento.results[0][0].transcript.trim())
      reconocimiento.onerror = evento => {
        if (evento.error !== 'aborted') setError('No se pudo dictar el nombre. Puedes escribirlo o volver a intentar.')
      }
      reconocimiento.onend = () => setEscuchando(false)
      voz.current = reconocimiento
      setMicrofono(true)
    }
    try {
      const anterior = sessionStorage.getItem(CATEGORIA_SESION)
      const recordada = CATEGORIAS.find(item => item === anterior)
      if (recordada) setCategoria(recordada)
    } catch { /* El formulario también funciona sin almacenamiento. */ }
    return () => {
      if (!voz.current) return
      voz.current.onresult = null
      voz.current.onerror = null
      voz.current.onend = null
      voz.current.abort()
      voz.current = null
    }
  }, [])

  function dictar() {
    try {
      setError('')
      if (escuchando) { voz.current?.stop(); return }
      voz.current?.start()
      setEscuchando(true)
    } catch {
      setError('No se pudo iniciar el micrófono. Puedes escribir el nombre.')
    }
  }

  async function guardar(solicitud: () => Promise<Producto>) {
    if (enviando.current) return
    enviando.current = true
    setGuardando(true)
    setError('')
    try {
      const producto = await solicitud()
      if (opcion === 'nuevo') {
        try { sessionStorage.setItem(CATEGORIA_SESION, categoria) } catch {}
      }
      onGuardar(producto)
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se pudo guardar el producto.')
    } finally {
      enviando.current = false
      setGuardando(false)
    }
  }

  function guardarNuevo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!nombre.trim() || !precio || !Number.isSafeInteger(Number(precio)) || !Number.isSafeInteger(Number(stock))) {
      setError('Escribe el nombre y valores válidos para el precio y el stock.')
      return
    }
    void guardar(() => apiGuardarProducto({
      nombre: nombre.trim(), codigo, descripcion: '', categoria, precio: Number(precio), stock: Number(stock)
    }))
  }

  function elegirProducto(producto: Producto) {
    if (producto.codigo) {
      setError('')
      setReemplazo(producto)
      return
    }
    void guardar(() => apiVincularCodigo(producto, codigo))
  }

  function cancelarReemplazo() {
    if (enviando.current) return
    setError('')
    setReemplazo(null)
  }

  const coincidencias = productos
    .filter(p => fuzzyIncludes(busqueda, p.nombre) || (p.codigo && fuzzyIncludes(busqueda, p.codigo)))
    .sort((a, b) => Number(Boolean(a.codigo)) - Number(Boolean(b.codigo)) || a.nombre.localeCompare(b.nombre, 'es'))

  if (reemplazo) {
    return (
      <DialogoVenta key="reemplazo" titulo="Reemplazar código" onCerrar={cancelarReemplazo}>
        <div className="space-y-4">
          <p className="font-semibold">{reemplazo.nombre}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl bg-slate-100 p-3 text-sm">
            <dt>Código actual</dt>
            <dd className="break-all font-mono">{reemplazo.codigo}</dd>
            <dt>Código nuevo</dt>
            <dd className="break-all font-mono">{codigo}</dd>
          </dl>
          {error && <p role="alert" className="rounded-lg bg-amber-100 p-3 text-amber-950">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={botonSecundario} disabled={guardando} onClick={cancelarReemplazo}>Cancelar</button>
            <button type="button" className={botonPrimario} disabled={guardando} onClick={() => void guardar(() => apiVincularCodigo(reemplazo, codigo))}>
              {guardando ? 'Reemplazando…' : 'Confirmar reemplazo'}
            </button>
          </div>
        </div>
      </DialogoVenta>
    )
  }

  return (
    <DialogoVenta titulo="Código sin registrar" onCerrar={() => { if (!enviando.current) onCerrar() }}>
      <p className="mb-4 font-mono text-sm text-slate-700">Código <span className="font-semibold">{codigo}</span></p>
      {opcion === null ? (
        <div className="grid gap-2">
          <button type="button" className={botonPrimario} onClick={() => setOpcion('existente')}>Es un producto que ya tengo</button>
          <button type="button" className={botonSecundario} onClick={() => setOpcion('nuevo')}>Producto nuevo</button>
        </div>
      ) : (
        <div className="space-y-4">
          <button type="button" className={botonSecundario} disabled={guardando} onClick={() => { setError(''); setOpcion(null) }}>Volver a las opciones</button>
          {error && <p role="alert" className="rounded-lg bg-amber-100 p-3 text-amber-950">{error}</p>}
          {opcion === 'existente' ? (
            <div className="space-y-2">
              <input className={campoVenta} aria-label="Buscar producto existente" placeholder="Buscar producto existente" value={busqueda} onChange={evento => setBusqueda(evento.target.value)} />
              {coincidencias.length === 0 && <p className="py-2 text-sm text-slate-600">No hay productos que coincidan.</p>}
              <ul className="max-h-[38dvh] divide-y divide-slate-200 overflow-y-auto rounded-xl border border-slate-200">
                {coincidencias.map(producto => (
                  <li key={producto.id}>
                    <button type="button" disabled={guardando} className="flex min-h-12 w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-blue-50 disabled:opacity-50"
                      onClick={() => elegirProducto(producto)}>
                      <span className="font-medium">{producto.nombre}</span>
                      <span className="text-xs text-slate-600">{producto.codigo ? `Reemplaza ${producto.codigo}` : 'Sin código'}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {guardando && <p role="status">Vinculando…</p>}
            </div>
          ) : (
            <form className="space-y-4" onSubmit={guardarNuevo}>
              <div className="space-y-1">
                <label htmlFor="alta-venta-nombre" className="font-medium">Nombre</label>
                <div className="flex gap-2">
                  <input id="alta-venta-nombre" className={campoVenta} value={nombre} required onChange={evento => setNombre(evento.target.value)} />
                  {microfono && <button type="button" aria-pressed={escuchando} className={botonSecundario} disabled={guardando} onClick={dictar}>{escuchando ? 'Detener' : 'Micrófono'}</button>}
                </div>
              </div>
              <fieldset>
                <legend className="mb-1 font-medium">Categoría</legend>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIAS.map(item => (
                    <button key={item} type="button" aria-pressed={item === categoria} className={`min-h-11 rounded-full border px-3 text-sm font-medium ${item === categoria ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-300 text-slate-800 hover:bg-slate-100'}`} onClick={() => setCategoria(item)}>
                      {item}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="space-y-2">
                <label htmlFor="alta-venta-precio" className="font-medium">Precio</label>
                <input id="alta-venta-precio" className={campoVenta} inputMode="numeric" value={precio} required onChange={evento => setPrecio(entradaEntera(evento.target.value) ?? precio)} />
                <div className="grid grid-cols-3 gap-1.5">
                  {PRECIOS.map(valor => <button key={valor} type="button" className={botonSecundario} onClick={() => setPrecio(String(valor))}>{cop.format(valor)}</button>)}
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="alta-venta-stock" className="font-medium">Existencias</label>
                <input id="alta-venta-stock" className={campoVenta} inputMode="numeric" placeholder="0" value={stock} onChange={evento => setStock(entradaEntera(evento.target.value) ?? stock)} />
                <div className="grid grid-cols-3 gap-1.5">
                  {[6, 12, 24].map(valor => <button key={valor} type="button" className={botonSecundario} onClick={() => setStock(anterior => String(Number(anterior) + valor))}>+{valor}</button>)}
                </div>
              </div>
              <button type="submit" className={`${botonPrimario} w-full`} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar y agregar'}</button>
            </form>
          )}
        </div>
      )}
    </DialogoVenta>
  )
}
