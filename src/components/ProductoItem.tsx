import { Producto } from '@/lib/types'

export default function ProductoItem({
  producto,
  onDelete,
  onEdit,
  onAddToCart,
  onFiar
}: {
  producto: Producto
  onDelete: (id: string) => void
  onEdit?: (producto: Producto) => void
  onAddToCart?: (p: Producto) => void
  onFiar?: (p: Producto) => void
}) {
  const formatearPrecio = (precio: number) => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(precio)
  }

  const getStockStatus = (stock: number) => {
    if (stock === 0) return { text: 'Sin stock', color: 'bg-red-100 text-red-800', dot: 'bg-red-500' }
    if (stock <= 5) return { text: 'Stock bajo', color: 'bg-yellow-100 text-yellow-800', dot: 'bg-yellow-500' }
    return { text: 'En stock', color: 'bg-green-100 text-green-800', dot: 'bg-green-500' }
  }

  const stockStatus = getStockStatus(producto.stock)

  return (
    <div className="bg-white/80 backdrop-blur rounded-2xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-all">
      <div className="px-6 py-3 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h3 className="text-xl font-bold text-gray-900 mb-1">{producto.nombre}</h3>
            <div className="flex items-center space-x-4">
              <span className="text-2xl font-semibold text-blue-700">
                {formatearPrecio(producto.precio)}
              </span>
              {producto.categoria && (
                <span className="px-2 py-1 text-xs rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  {producto.categoria}
                </span>
              )}
             
            </div>
          </div>
          
          <div className="flex items-center gap-3 flex-wrap justify-end">
            {onAddToCart && (
              <button
                title="Agregar al carrito"
                onClick={() => onAddToCart(producto)}
                className="px-3 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2 9m2-9l3-6m10 0l-4 8M9 22a1 1 0 100-2 1 1 0 000 2zm10 0a1 1 0 100-2 1 1 0 000 2z" />
                </svg>
                <span>Carrito</span>
              </button>
            )}
            {onFiar && (
              <button
                title="Fiar"
                onClick={() => onFiar(producto)}
                className="px-3 py-2 rounded-xl bg-amber-600 text-white hover:bg-amber-700 flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 1.343-3 3v6h6v-6c0-1.657-1.343-3-3-3zm0-5a5 5 0 015 5v1h1a2 2 0 012 2v8a2 2 0 01-2 2H6a2 2 0 01-2-2v-8a2 2 0 012-2h1V8a5 5 0 015-5z" />
                </svg>
                <span>Fiar</span>
              </button>
            )}
            <div className="text-right">
              <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${stockStatus.color}`}>
                <div className={`w-2 h-2 ${stockStatus.dot} rounded-full mr-1`}></div>
                {stockStatus.text}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 py-4">
        {producto.descripcion && (
          <div className="mb-4">
            <p className="text-gray-600 text-sm leading-relaxed">{producto.descripcion}</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div className="bg-gray-50 rounded-xl p-3 border border-gray-200">
            <div className="flex items-center space-x-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
              <span className="text-xs text-gray-500 uppercase tracking-wide">Unidades</span>
            </div>
            <p className="text-sm font-semibold text-gray-700 mt-1">{producto.stock} disponibles</p>
          </div>
        </div>

        <div className="flex space-x-3">
          {onEdit && (
            <button
              onClick={() => onEdit(producto)}
              className="flex-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-medium py-2.5 px-4 rounded-xl transition-colors duration-200 flex items-center justify-center space-x-2 border border-blue-200"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              <span>Editar</span>
            </button>
          )}
          
          <button
            onClick={() => {
              if (window.confirm(`¿Estás seguro de que quieres eliminar "${producto.nombre}"?`)) {
                onDelete(producto.id)
              }
            }}
            className="bg-red-50 hover:bg-red-100 text-red-700 font-medium py-2.5 px-4 rounded-xl transition-colors duration-200 flex items-center justify-center space-x-2 border border-red-200"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <span>Eliminar</span>
          </button>
        </div>
      </div>
    </div>
  )
}
