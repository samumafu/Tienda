'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { puedeContarCodigo } from '@/lib/scan'
import { AvisoVenta, botonPrimario, botonSecundario, type Aviso } from './VentaUI'

const FORMATOS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128']

type Detector = {
  detect(imagen: HTMLVideoElement): Promise<{ rawValue: string }[]>
}
type ConstructorDetector = {
  new (opciones: { formats: string[] }): Detector
  getSupportedFormats?: () => Promise<string[]>
}
type LeerCuadro = (video: HTMLVideoElement) => Promise<string[]>

export type ModoScanner = 'uno' | 'varios'

let audio: AudioContext | undefined

export function activarSonidoEscaner() {
  try {
    if (!window.AudioContext) return
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
  } catch { /* El escáner funciona aunque el audio esté bloqueado. */ }
}

function confirmarLectura() {
  navigator.vibrate?.(55)
  if (audio?.state !== 'running') return
  const tono = audio.createOscillator()
  const volumen = audio.createGain()
  const ahora = audio.currentTime
  tono.frequency.value = 1050
  volumen.gain.setValueAtTime(0.09, ahora)
  volumen.gain.exponentialRampToValueAtTime(0.001, ahora + 0.095)
  tono.connect(volumen).connect(audio.destination)
  tono.start(ahora)
  tono.stop(ahora + 0.1)
}

async function crearLector(): Promise<LeerCuadro> {
  const Nativo = (window as Window & { BarcodeDetector?: ConstructorDetector }).BarcodeDetector
  if (typeof Nativo === 'function') {
    const admitidos = await Nativo.getSupportedFormats?.()
    const formats = admitidos ? FORMATOS.filter(formato => admitidos.includes(formato)) : FORMATOS
    if (!formats.length) throw new Error('Este lector no admite los formatos de la tienda. Usa la búsqueda.')
    const detector = new Nativo({ formats })
    return async video => (await detector.detect(video)).map(resultado => resultado.rawValue)
  }

  const { BarcodeFormat, BrowserMultiFormatOneDReader } = await import('@zxing/browser')
  const lector = new BrowserMultiFormatOneDReader()
  const formatos = new Set([BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128])
  const canvas = document.createElement('canvas')
  const contexto = canvas.getContext('2d', { willReadFrequently: true })
  if (!contexto) throw new Error('No se pudo preparar el lector. Usa la búsqueda.')
  return async video => {
    const ancho = Math.min(1280, video.videoWidth)
    const alto = Math.round(video.videoHeight * ancho / video.videoWidth)
    if (canvas.width !== ancho || canvas.height !== alto) {
      canvas.width = ancho
      canvas.height = alto
    }
    contexto.drawImage(video, 0, 0, ancho, alto)
    try {
      const resultado = lector.decodeFromCanvas(canvas)
      return formatos.has(resultado.getBarcodeFormat()) ? [resultado.getText()] : []
    } catch {
      return []
    }
  }
}

function mensajeCamara(error: unknown): string {
  if (!(error instanceof Error)) return 'No se pudo abrir la cámara.'
  switch (error.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Permite el acceso a la cámara en Chrome y vuelve a intentar.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No se encontró una cámara disponible.'
    case 'NotReadableError':
    case 'AbortError':
      return 'La cámara está ocupada o no se pudo iniciar.'
    default:
      return error.name === 'Error' ? error.message : 'No se pudo abrir la cámara.'
  }
}

export default function Scanner({ modo, onCodigo, onCerrar, pausado = false, producto, aviso, historial, children }: {
  modo: ModoScanner
  onCodigo: (codigo: string) => boolean | void
  onCerrar: () => void
  pausado?: boolean
  producto?: string
  aviso?: Aviso | null
  historial?: Map<string, number>
  children?: ReactNode
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const lecturas = useRef(new Map<string, number>())
  const codigoPausado = useRef<string | null>(null)
  const actual = useRef({ pausado, onCerrar, onCodigo })
  const [intento, setIntento] = useState(0)
  const [estado, setEstado] = useState<'cargando' | 'activa' | 'oculta' | 'error'>('cargando')
  const [error, setError] = useState('')
  const titulo = useId()

  useLayoutEffect(() => {
    if (actual.current.pausado && !pausado && codigoPausado.current) {
      const ultimas = historial ?? lecturas.current
      ultimas.set(codigoPausado.current, performance.now())
      codigoPausado.current = null
    }
    actual.current = { pausado, onCerrar, onCodigo }
  }, [historial, pausado, onCerrar, onCodigo])
  useEffect(() => {
    const elemento = dialogo.current
    elemento?.showModal()
    return () => elemento?.close()
  }, [])

  useEffect(() => {
    const elemento = video.current
    if (!elemento) return
    const visor = elemento
    let activo = true
    let stream: MediaStream | undefined
    let temporizador: ReturnType<typeof setTimeout>

    function detener() {
      activo = false
      clearTimeout(temporizador)
      const camara = stream
      stream = undefined
      camara?.getTracks().forEach(pista => pista.stop())
      if (visor.srcObject === camara) visor.srcObject = null
    }

    function alOcultar() {
      if (document.hidden) {
        detener()
        setEstado('oculta')
      }
    }

    async function iniciar() {
      if (document.hidden) { alOcultar(); return }
      try {
        if (!window.isSecureContext) throw new Error('La cámara requiere HTTPS o localhost. Abre la versión HTTPS o usa la búsqueda.')
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador no tiene acceso a una cámara.')
        const lector = await crearLector()
        if (!activo) return
        const camara = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
        })
        if (!activo) { camara.getTracks().forEach(pista => pista.stop()); return }
        stream = camara
        try {
          const enfoqueContinuo: MediaTrackConstraintSet & { focusMode: 'continuous' } = { focusMode: 'continuous' }
          await camara.getVideoTracks()[0]?.applyConstraints({ advanced: [enfoqueContinuo] })
        } catch { /* Algunas cámaras no admiten el enfoque continuo. */ }
        if (!activo) return
        visor.srcObject = camara
        await visor.play()
        if (!activo) return
        setEstado('activa')
        const leer = async () => {
          if (!activo) return
          try {
            if (!actual.current.pausado && visor.readyState >= 2 && visor.videoWidth) {
              const codigos = await lector(visor)
              for (const codigo of codigos) {
                if (!activo || actual.current.pausado || document.hidden) break
                const ahora = performance.now()
                const ultimas = historial ?? lecturas.current
                if (!puedeContarCodigo(ultimas, codigo, ahora)) continue
                ultimas.set(codigo, ahora)
                confirmarLectura()
                if (modo === 'uno') detener()
                const continuar = actual.current.onCodigo(codigo)
                if (modo === 'uno') { actual.current.onCerrar(); return }
                if (continuar === false) {
                  codigoPausado.current = codigo
                  break
                }
              }
            }
          } catch (fallo) {
            if (!activo) return
            detener()
            setError(mensajeCamara(fallo))
            setEstado('error')
            return
          }
          if (activo) temporizador = setTimeout(leer, 150)
        }
        void leer()
      } catch (fallo) {
        if (!activo) return
        detener()
        setError(mensajeCamara(fallo))
        setEstado('error')
      }
    }

    document.addEventListener('visibilitychange', alOcultar)
    temporizador = setTimeout(iniciar, 0)
    return () => {
      detener()
      document.removeEventListener('visibilitychange', alOcultar)
    }
  }, [historial, intento, modo])

  function reactivar() {
    activarSonidoEscaner()
    setEstado('cargando')
    setIntento(valor => valor + 1)
  }

  return (
    <dialog ref={dialogo} aria-labelledby={titulo} onCancel={evento => { evento.preventDefault(); onCerrar() }}
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none overflow-auto bg-slate-50 text-slate-900">
      <div className="mx-auto flex min-h-full max-w-2xl flex-col gap-3 px-3 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-[max(.75rem,env(safe-area-inset-top))] sm:px-5">
        <header className="superficie flex items-center justify-between gap-3 p-3">
          <div>
            <h2 id={titulo} className="text-lg font-semibold">{modo === 'uno' ? 'Escanear uno' : 'Escanear varios'}</h2>
            {producto && <p className="text-sm text-slate-600">{producto}</p>}
          </div>
          <button type="button" onClick={onCerrar} className={botonPrimario}>
            {modo === 'varios' ? 'Listo' : 'Cerrar cámara'}
          </button>
        </header>
        <div className="relative isolate flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-blue-50">
          <video ref={video} muted playsInline autoPlay className={`absolute inset-0 -z-10 size-full object-cover ${estado === 'activa' ? '' : 'opacity-0'}`} aria-label="Vista de la cámara" />
          <div className="relative grid min-h-52 flex-1 place-items-center px-5 py-8">
            {estado === 'activa' && (
              <div className="w-full max-w-md rounded-xl border-2 border-white/90 bg-black/5 py-14 text-center shadow-[0_0_0_100vmax_#02061738]">
                <span className="mx-4 rounded-lg bg-white px-3 py-1 text-sm font-medium text-slate-900">Centra el código aquí</span>
              </div>
            )}
            {estado === 'cargando' && <p role="status" className="superficie px-4 py-2">Abriendo la cámara…</p>}
            {(estado === 'oculta' || estado === 'error') && (
              <div className="superficie max-w-sm space-y-4 p-4 text-center">
                <p role={estado === 'error' ? 'alert' : 'status'}>{estado === 'error' ? error : 'Cámara apagada al salir de la pestaña.'}</p>
                <button type="button" onClick={reactivar} className={botonSecundario}>
                  {estado === 'oculta' ? 'Reactivar cámara' : 'Reintentar cámara'}
                </button>
              </div>
            )}
            <AvisoVenta aviso={aviso ?? null} className="pointer-events-none absolute inset-x-2 bottom-2 z-10" />
          </div>
          {children && <footer className="superficie relative m-2 p-3">{children}</footer>}
        </div>
      </div>
    </dialog>
  )
}
