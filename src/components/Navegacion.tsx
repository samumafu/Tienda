'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { guardarReciboAutomatico, leerReciboAutomatico } from '@/lib/recibos'

const accesos = [
  { href: '/vender', nombre: 'Vender', icono: 'M3 3h3l3 13h10l2-9H7m3 13h.01M18 20h.01' },
  { href: '/productos', nombre: 'Productos', icono: 'M3 7h18v13H3zM3 7l3-4h12l3 4M10 11h4' },
  { href: '/fiados', nombre: 'Fiados', icono: 'M3 6h18v13H3zM3 10h18M7 15h4' },
]

const otrosAccesos = [
  { href: '/ventas', nombre: 'Ventas' },
  { href: '/estadisticas', nombre: 'Estadísticas' },
  { href: '/productos/importar', nombre: 'Importar CSV' },
]

const titulos = new Map([
  ...[...accesos, ...otrosAccesos].map(({ href, nombre }) => [href, nombre] as const),
  ['/vender', 'Licorera El Estanco'],
  ['/fiadores', 'Fiadores'],
  ['/productos/importar', 'Importar productos'],
  ['/vender/vincular', 'Vincular códigos'],
])

function esActual(ruta: string, href: string) {
  return ruta === href || (href === '/productos' && ruta === '/vender/vincular')
}

export function Encabezado() {
  const ruta = usePathname()
  const titulo = titulos.get(ruta)

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          {ruta === '/vender' && (
            <div className="shrink-0 rounded-lg bg-blue-50 p-2 text-blue-700">
              <svg className="size-5 sm:size-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
          )}
          {titulo && <h1 className="text-lg font-semibold leading-tight tracking-tight text-slate-900">{titulo}</h1>}
        </div>
        <MenuSuperior ruta={ruta} />
      </div>
    </header>
  )
}

function MenuSuperior({ ruta }: { ruta: string }) {
  const [reciboAutomatico, setReciboAutomatico] = useState(false)
  useEffect(() => setReciboAutomatico(leerReciboAutomatico()), [])

  return (
    <div className="flex shrink-0 items-center gap-2">
      <nav aria-label="Navegación principal" className="hidden items-center gap-1 lg:flex">
        {accesos.map(({ href, nombre }) => (
          <Link key={href} href={href} aria-current={esActual(ruta, href) ? 'page' : undefined}
            className="inline-flex min-h-11 items-center rounded-xl px-3 font-medium text-slate-700 hover:bg-blue-50 aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-800">
            {nombre}
          </Link>
        ))}
      </nav>
      <details key={ruta} className="relative">
        <summary aria-label="Menú" className="grid size-11 cursor-pointer list-none place-items-center rounded-xl border border-slate-200 text-slate-800 hover:bg-blue-50 [&::-webkit-details-marker]:hidden">
          <svg className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </summary>
        <div className="superficie absolute right-0 mt-2 w-64 p-1 shadow-md">
          <nav aria-label="Más opciones">
            {otrosAccesos.map(({ href, nombre }) => (
              <Link key={href} href={href} aria-current={esActual(ruta, href) ? 'page' : undefined}
                className="flex min-h-11 items-center rounded-lg px-3 text-slate-800 hover:bg-blue-50 aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-800"
                onClick={evento => evento.currentTarget.closest('details')?.removeAttribute('open')}>
                {nombre}
              </Link>
            ))}
          </nav>
          <label className="mt-1 flex min-h-11 cursor-pointer items-center justify-between gap-2 border-t border-slate-200 px-3 py-2 text-sm font-medium">
            Descargar recibo siempre
            <input type="checkbox" role="switch" className="peer sr-only" checked={reciboAutomatico}
              onChange={evento => {
                const activado = evento.target.checked
                guardarReciboAutomatico(activado)
                setReciboAutomatico(activado)
              }} />
            <span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-slate-500 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:content-[''] peer-checked:bg-blue-700 peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-700" />
          </label>
        </div>
      </details>
    </div>
  )
}

export function NavegacionInferior() {
  const ruta = usePathname()

  return (
    <nav aria-label="Navegación principal" className="fixed inset-x-0 bottom-0 z-40 grid h-[var(--altura-navegacion)] grid-cols-3 border-t border-slate-200 bg-white px-2 pb-[env(safe-area-inset-bottom)] lg:hidden">
      {accesos.map(({ href, nombre, icono }) => (
        <Link key={href} href={href} aria-current={esActual(ruta, href) ? 'page' : undefined}
          className="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-blue-50 aria-[current=page]:font-semibold aria-[current=page]:text-blue-700">
          <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={icono} />
          </svg>
          {nombre}
        </Link>
      ))}
    </nav>
  )
}
