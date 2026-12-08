'use client'

import { useEffect, useRef, useState } from 'react'
import type { Producto } from '@/lib/types'
import { cop } from './VentaUI'

export default function ProductoItem({ producto, onDelete, onEdit }: {
  producto: Producto
  onDelete: () => void
  onEdit: () => void
}) {
  const menuRef = useRef<HTMLDetailsElement>(null)
  const [menuAbierto, setMenuAbierto] = useState(false)
  const colorStock = producto.stock === 0 ? 'text-red-800'
    : producto.stock <= 5 ? 'text-amber-800' : 'text-slate-700'

  useEffect(() => {
    if (!menuAbierto) return

    function cerrarAlTocarFuera(evento: PointerEvent) {
      const menu = menuRef.current
      if (menu && evento.target instanceof Node && !menu.contains(evento.target)) {
        menu.open = false
      }
    }

    function cerrarConEscape(evento: KeyboardEvent) {
      const menu = menuRef.current
      if (evento.key === 'Escape' && menu?.open) {
        menu.open = false
        menu.querySelector('summary')?.focus()
      }
    }

    document.addEventListener('pointerdown', cerrarAlTocarFuera)
    document.addEventListener('keydown', cerrarConEscape)
    return () => {
      document.removeEventListener('pointerdown', cerrarAlTocarFuera)
      document.removeEventListener('keydown', cerrarConEscape)
    }
  }, [menuAbierto])

  return (
    <article className="superficie grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 px-3 pt-1 pb-3 sm:px-4">
      <div className="flex items-baseline justify-between gap-2 py-2">
        <h2 className="min-w-0 break-words font-semibold leading-snug">{producto.nombre}</h2>
        <span className="shrink-0 whitespace-nowrap font-semibold tabular-nums text-slate-900">{cop.format(producto.precio)}</span>
      </div>
      <div className="flex items-center">
        <details ref={menuRef} name="opciones-producto" className="relative"
          onToggle={evento => setMenuAbierto(evento.currentTarget.open)}>
          <summary className="grid size-11 cursor-pointer list-none place-items-center rounded-lg text-slate-600 hover:bg-blue-50" aria-label="Opciones del producto" title="Opciones del producto">
            <svg className="size-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="5" cy="12" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="19" cy="12" r="1.5" />
            </svg>
          </summary>
          <div className="superficie absolute right-0 top-full z-20 w-32 p-1 shadow-md">
            <button type="button" className="block min-h-11 w-full rounded-lg px-3 text-left text-sm font-medium text-slate-800 hover:bg-slate-100"
              onClick={evento => {
                evento.currentTarget.closest('details')?.removeAttribute('open')
                onEdit()
              }}>
              Editar
            </button>
            <button type="button" className="block min-h-11 w-full rounded-lg px-3 text-left text-sm font-medium text-red-700 hover:bg-red-50"
              onClick={evento => {
                evento.currentTarget.closest('details')?.removeAttribute('open')
                onDelete()
              }}>
              Eliminar
            </button>
          </div>
        </details>
      </div>
      <div className="col-span-2 flex min-w-0 items-center gap-3 whitespace-nowrap text-sm">
        {producto.categoria && (
          <span className="font-medium text-slate-800">{producto.categoria}</span>
        )}
        {producto.presentacion && (
          <span className={`text-slate-600 ${producto.categoria ? 'border-l border-slate-200 pl-3' : ''}`}>
            {producto.presentacion}
          </span>
        )}
        <span className={`ml-auto shrink-0 font-medium tabular-nums ${colorStock}`}
          aria-label={producto.stock > 0 && producto.stock <= 5 ? `Stock bajo: ${producto.stock}` : undefined}>
          {producto.stock === 0 ? 'Sin stock' : `Stock: ${producto.stock}`}
        </span>
      </div>
    </article>
  )
}
