'use client'
import { useEffect, useState } from 'react'
import { CATEGORIAS, type DatosProducto, type Producto } from '@/lib/types'

const FORMULARIO_VACIO: Omit<Producto, 'id'> = {
  nombre: '', descripcion: '', precio: 0, stock: 0, categoria: 'Otros', codigo: ''
}

export default function ProductoForm({
  onSave,
  productoEditando,
  guardando = false
}: {
  onSave: (datos: DatosProducto) => Promise<boolean>
  productoEditando?: Producto | null
  guardando?: boolean
}) {
  const [form, setForm] = useState(FORMULARIO_VACIO)

  useEffect(() => {
    setForm(productoEditando
      ? {
        nombre: productoEditando.nombre,
        descripcion: productoEditando.descripcion,
        precio: productoEditando.precio,
        stock: productoEditando.stock,
        categoria: productoEditando.categoria || 'Otros',
        codigo: productoEditando.codigo ?? ''
      }
      : FORMULARIO_VACIO)
  }, [productoEditando])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    if (name === 'precio' || name === 'stock') {
      setForm({ ...form, [name]: Number(value) })
    } else {
      setForm({ ...form, [name]: value })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guardando) return
    const ok = await onSave({
      ...form,
      id: productoEditando?.id,
      stockAnterior: productoEditando?.stock,
      codigo: form.codigo && form.codigo !== productoEditando?.codigo ? form.codigo : undefined,
      quitarCodigo: Boolean(productoEditando?.codigo && !form.codigo)
    })
    if (ok) setForm(FORMULARIO_VACIO)
  }

  const limpiarFormulario = () => {
    setForm(FORMULARIO_VACIO)
  }

  return (
    <div className="bg-white/80 backdrop-blur rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600/90 rounded-xl p-2">
              {productoEditando ? (
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              )}
            </div>
            <div>
              <h2 className="text-lg font-semibold">{productoEditando ? 'Editar Producto' : 'Nuevo Producto'}</h2>
            </div>
          </div>
          {productoEditando && (
            <button
              onClick={limpiarFormulario}
              disabled={guardando}
              className="bg-gray-100 hover:bg-gray-200 disabled:opacity-50 text-gray-800 rounded-xl px-3 py-2 text-sm font-medium transition-colors"
            >
              Cancelar
            </button>
          )}
        </div>
      </div>

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Nombre */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Nombre del producto *
            </label>
            <div className="relative">
              <input
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                placeholder="Ej: Coca Cola 350ml"
                required
                disabled={guardando}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors disabled:bg-gray-100"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
              </div>
            </div>
          </div>

        {/* Stock */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            Stock disponible *
          </label>
          <div className="relative">
              <input
                name="stock"
                value={form.stock}
                onChange={handleChange}
                type="number"
                inputMode="numeric"
                min="0"
                placeholder="0"
                required
                disabled={guardando}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors disabled:bg-gray-100"
              />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
          </div>
        </div>
        
        {/* Categoría */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            Categoría
          </label>
          <div className="relative">
            <select
              name="categoria"
              value={form.categoria}
              onChange={handleChange}
              disabled={guardando}
              className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors disabled:bg-gray-100"
            >
              {CATEGORIAS.map(categoria => <option key={categoria} value={categoria}>{categoria}</option>)}
            </select>
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h7" />
              </svg>
            </div>
          </div>
        </div>

        <label className="block space-y-2 text-sm font-medium text-gray-700">
          <span>Código de barras (opcional)</span>
          <input
            name="codigo"
            value={form.codigo ?? ''}
            onChange={handleChange}
            inputMode="numeric"
            pattern="[0-9]+"
            disabled={guardando}
            className="w-full min-h-11 px-4 py-3 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
          />
        </label>
        </div>

        {/* Precio */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            Precio *
          </label>
          <div className="relative">
            <input
              name="precio"
              value={form.precio}
              onChange={handleChange}
              type="number"
              inputMode="numeric"
              step="0.01"
              min="0"
              placeholder="0.00"
              required
              disabled={guardando}
              className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors disabled:bg-gray-100"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span className="text-gray-400 font-medium">$</span>
            </div>
          </div>
        </div>

        {/* Descripción */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            Descripción
          </label>
          <textarea
            name="descripcion"
            value={form.descripcion}
            onChange={handleChange}
            placeholder="Describe las características del producto..."
            rows={3}
            disabled={guardando}
            className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors resize-none disabled:bg-gray-100"
          />
        </div>

        {/* Botón de envío */}
        <div className="flex space-x-4 pt-4">
          <button
            type="submit"
            disabled={guardando}
            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-xl transition-all"
          >
            <div className="flex items-center justify-center space-x-2">
              {guardando ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>{productoEditando ? 'Actualizar Producto' : 'Guardar Producto'}</span>
                </>
              )}
            </div>
          </button>
        </div>
      </form>
    </div>
  )
}
