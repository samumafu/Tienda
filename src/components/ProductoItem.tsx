import type { Producto } from '@/lib/types'
import { cop } from './VentaUI'

export default function ProductoItem({ producto, onDelete, onEdit }: {
  producto: Producto
  onDelete: () => void
  onEdit: () => void
}) {
  const colorStock = producto.stock === 0 ? 'bg-red-50 text-red-800'
    : producto.stock <= 5 ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'

  return (
    <article className="superficie grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-2 px-3 pt-3 pb-1 sm:px-4">
      <div className="col-span-2 flex items-baseline justify-between gap-2">
        <h2 className="min-w-0 break-words font-semibold leading-snug">{producto.nombre}</h2>
        <span className="shrink-0 whitespace-nowrap font-semibold tabular-nums text-slate-900">{cop.format(producto.precio)}</span>
      </div>
      <div className="my-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {producto.categoria && (
            <span className="break-words rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-800">
              {producto.categoria}
            </span>
          )}
          {producto.presentacion && (
            <span className="break-words rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-800">
              {producto.presentacion}
            </span>
          )}
          <span className={`rounded-full px-2.5 py-1 font-medium ${colorStock}`}>
            {producto.stock === 0 ? 'Sin stock' : producto.stock <= 5 ? `Stock bajo · ${producto.stock}` : `${producto.stock} disponibles`}
          </span>
        </div>
      </div>

      <div className="flex items-center">
        <details name="opciones-producto" className="relative">
          <summary className="grid size-11 cursor-pointer list-none place-items-center rounded-lg text-slate-600 hover:bg-blue-50" aria-label="Opciones del producto" title="Opciones del producto">
            <svg className="size-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="5" cy="12" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="19" cy="12" r="1.5" />
            </svg>
          </summary>
          <div className="superficie absolute right-0 bottom-full z-20 w-32 p-1 shadow-md">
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
    </article>
  )
}
