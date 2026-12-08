import type { Producto } from '@/lib/types'
import { botonSecundario, cop } from './VentaUI'

export default function ProductoItem({ producto, onDelete, onEdit, onAddToCart, onFiar }: {
  producto: Producto
  onDelete: (id: string) => void
  onEdit?: (producto: Producto) => void
  onAddToCart?: (producto: Producto) => void
  onFiar?: (producto: Producto) => void
}) {
  const detalle = [producto.categoria, producto.presentacion].filter(Boolean).join(' · ')
  const colorStock = producto.stock === 0 ? 'text-red-800' : producto.stock <= 5 ? 'text-amber-800' : 'text-slate-600'

  return (
    <article className="grid gap-2.5 px-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-5 sm:px-4">
      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-x-2 sm:justify-start sm:gap-x-4">
          <h3 className="min-w-0 break-words font-semibold leading-snug">{producto.nombre}</h3>
          <span className="shrink-0 whitespace-nowrap font-semibold tabular-nums text-slate-900">{cop.format(producto.precio)}</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs sm:text-sm">
          {detalle && <span className="text-slate-600">{detalle}</span>}
          <span className={colorStock}>
            {producto.stock === 0 ? 'Sin stock' : producto.stock <= 5 ? `Stock bajo · ${producto.stock}` : `${producto.stock} disponibles`}
          </span>
        </div>
        {producto.descripcion && <p className="mt-1 line-clamp-2 break-words text-xs text-slate-600 sm:text-sm">{producto.descripcion}</p>}
      </div>

      <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5 sm:flex sm:gap-2">
        {onAddToCart && (
          <button type="button" onClick={() => onAddToCart(producto)} className={`${botonSecundario} border-blue-200 bg-blue-50 px-2 text-sm text-blue-800 hover:bg-blue-100 sm:px-3`}>
            Carrito
          </button>
        )}
        {onFiar && (
          <button type="button" onClick={() => onFiar(producto)} className={`${botonSecundario} px-2 text-sm sm:px-3`}>
            Fiar
          </button>
        )}
        <details name="opciones-producto" className="relative justify-self-end">
          <summary className={`${botonSecundario} flex cursor-pointer list-none items-center px-2.5 text-sm`}>Opciones</summary>
          <div className="superficie absolute right-0 z-20 mt-1 w-36 p-1 shadow-md">
            {onEdit && (
              <button type="button" className="block min-h-11 w-full rounded-lg px-3 text-left text-sm font-medium hover:bg-blue-50"
                onClick={evento => {
                  evento.currentTarget.closest('details')?.removeAttribute('open')
                  onEdit(producto)
                }}>
                Editar
              </button>
            )}
            <button type="button" className="block min-h-11 w-full rounded-lg px-3 text-left text-sm font-medium text-red-700 hover:bg-red-50"
              onClick={evento => {
                evento.currentTarget.closest('details')?.removeAttribute('open')
                onDelete(producto.id)
              }}>
              Eliminar
            </button>
          </div>
        </details>
      </div>
    </article>
  )
}
