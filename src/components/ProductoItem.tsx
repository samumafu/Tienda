import { Producto } from '@/lib/types'

export default function ProductoItem({
  producto,
  onDelete,
  onEdit
}: {
  producto: Producto
  onDelete: (id: string) => void
  onEdit?: (producto: Producto) => void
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
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden hover:shadow-xl transition-shadow duration-300">
      {/* Header con precio destacado */}
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-2 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h3 className="text-xl font-bold text-gray-900 mb-1">{producto.nombre}</h3>
            <div className="flex items-center space-x-4">
              <span className="text-2xl font-bold text-blue-600">
                {formatearPrecio(producto.precio)}
              </span>
             
            </div>
          </div>
          
          {/* Alarma de stock */}
          <div className="text-right">
            <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${stockStatus.color}`}>
              <div className={`w-2 h-2 ${stockStatus.dot} rounded-full mr-1`}></div>
              {stockStatus.text}
            </div>
          </div>
        </div>
      </div>

      {/* Contenido */}
      <div className="px-6 py-4">
        {/* Descripción */}
        {producto.descripcion && (
          <div className="mb-4">
            <p className="text-gray-600 text-sm leading-relaxed">{producto.descripcion}</p>
          </div>
        )}

        {/* Información adicional */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
              <span className="text-xs text-gray-500 uppercase tracking-wide">ID</span>
            </div>
            <p className="text-sm font-mono text-gray-700 mt-1">{producto.id}</p>
          </div>
          
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
              <span className="text-xs text-gray-500 uppercase tracking-wide">Unidades</span>
            </div>
            <p className="text-sm font-semibold text-gray-700 mt-1">{producto.stock} disponibles</p>
          </div>
        </div>

        {/* Acciones */}
        <div className="flex space-x-3">
          {onEdit && (
            <button
              onClick={() => onEdit(producto)}
              className="flex-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-medium py-2.5 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2 border border-blue-200"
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
            className="bg-red-50 hover:bg-red-100 text-red-700 font-medium py-2.5 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2 border border-red-200"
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