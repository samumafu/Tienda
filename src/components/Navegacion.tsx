'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const accesos = [
  { href: '/vender', nombre: 'Vender', icono: 'M3 3h3l3 13h10l2-9H7m3 13h.01M18 20h.01' },
  { href: '/productos', nombre: 'Productos', icono: 'M3 7h18v13H3zM3 7l3-4h12l3 4M10 11h4' },
  { href: '/fiados', nombre: 'Fiados', icono: 'M3 6h18v13H3zM3 10h18M7 15h4' },
]

const otrosAccesos = [
  { href: '/ventas', nombre: 'Ventas' },
  { href: '/fiadores', nombre: 'Fiadores' },
  { href: '/estadisticas', nombre: 'Estadísticas' },
  { href: '/productos/importar', nombre: 'Importar CSV' },
]

function esActual(ruta: string, href: string) {
  return ruta === href || (href === '/productos' && ruta === '/vender/vincular')
}

export function MenuSuperior() {
  const ruta = usePathname()

  return (
    <div className="flex items-center gap-2">
      <nav aria-label="Navegación principal" className="hidden items-center gap-1 lg:flex">
        {accesos.map(({ href, nombre }) => (
          <Link key={href} href={href} aria-current={esActual(ruta, href) ? 'page' : undefined}
            className="inline-flex min-h-11 items-center rounded-xl px-3 font-medium text-slate-700 hover:bg-blue-50 aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-800">
            {nombre}
          </Link>
        ))}
      </nav>
      <details key={ruta} className="relative">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl border border-slate-200 px-3 font-medium text-slate-800 hover:bg-blue-50">
          <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          <span>Menú</span>
        </summary>
        <nav aria-label="Más opciones" className="superficie absolute right-0 mt-2 w-44 p-1 shadow-md">
          {otrosAccesos.map(({ href, nombre }) => (
            <Link key={href} href={href} aria-current={esActual(ruta, href) ? 'page' : undefined}
              className="flex min-h-11 items-center rounded-lg px-3 text-slate-800 hover:bg-blue-50 aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-800"
              onClick={evento => evento.currentTarget.closest('details')?.removeAttribute('open')}>
              {nombre}
            </Link>
          ))}
        </nav>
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
