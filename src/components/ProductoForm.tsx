'use client'

import { useState, type ChangeEvent, type FormEvent } from 'react'
import { entradaEntera } from '@/lib/entrada-entera'
import { apiAsignarCodigoProducto } from '@/lib/productos-api'
import { CATEGORIAS, PRESENTACIONES, type DatosProducto, type Presentacion, type Producto } from '@/lib/types'
import Scanner, { activarSonidoEscaner } from './Scanner'
import { DialogoVenta, botonPrimario, botonSecundario, campoVenta } from './VentaUI'

type BorradorProducto = Omit<Producto, 'id' | 'precio' | 'stock' | 'presentacion'> & {
  precio: string
  stock: string
  presentacion: Presentacion | ''
}

export default function ProductoForm({
  onSave,
  onCodigoGuardado,
  onCerrar,
  productoEditando
}: {
  onSave: (datos: DatosProducto) => Promise<void>
  onCodigoGuardado: (producto: Producto) => void
  onCerrar: () => void
  productoEditando?: Producto
}) {
  const [form, setForm] = useState<BorradorProducto>(() => ({
    nombre: productoEditando?.nombre ?? '',
    descripcion: productoEditando?.descripcion ?? '',
    precio: String(productoEditando?.precio || ''),
    stock: String(productoEditando?.stock || ''),
    categoria: productoEditando?.categoria ?? 'Otros',
    presentacion: productoEditando?.presentacion ?? '',
    codigo: productoEditando?.codigo ?? ''
  }))
  const [codigoGuardado, setCodigoGuardado] = useState(productoEditando?.codigo)
  const [escaneando, setEscaneando] = useState(false)
  const [operacion, setOperacion] = useState<'guardando' | 'vinculando' | null>(null)
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean } | null>(null)
  const ocupado = operacion !== null

  function cambiarCampo(evento: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value } = evento.target
    const valor = name === 'precio' || name === 'stock' ? entradaEntera(value) : value
    if (valor !== null) setForm(actual => ({ ...actual, [name]: valor }))
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (ocupado) return
    const { presentacion, ...datos } = form
    const stock = Number(form.stock)
    const precio = Number(form.precio)
    if (!Number.isSafeInteger(stock) || stock < 0) {
      setAviso({ texto: 'Ingresa un stock entero válido.', error: true })
      return
    }
    if (precio < 0 || (!Number.isSafeInteger(precio) && precio !== productoEditando?.precio)) {
      setAviso({ texto: 'Ingresa un precio válido en pesos enteros.', error: true })
      return
    }

    setOperacion('guardando')
    setAviso(null)
    try {
      await onSave({
        ...datos,
        precio,
        stock,
        id: productoEditando?.id,
        stockAnterior: productoEditando?.stock,
        presentacion: presentacion === (productoEditando?.presentacion ?? '') ? undefined : presentacion || null,
        codigo: form.codigo && form.codigo !== codigoGuardado ? form.codigo : undefined,
        quitarCodigo: Boolean(codigoGuardado && !form.codigo)
      })
    } catch (error) {
      setAviso({ texto: error instanceof Error ? error.message : 'No se pudo guardar el producto.', error: true })
    } finally {
      setOperacion(null)
    }
  }

  async function guardarCodigoEscaneado(codigo: string) {
    if (!productoEditando || codigoGuardado || ocupado) return
    setOperacion('vinculando')
    setAviso(null)
    try {
      const producto = await apiAsignarCodigoProducto(productoEditando.id, codigo)
      setCodigoGuardado(codigo)
      setForm(actual => ({ ...actual, codigo }))
      onCodigoGuardado(producto)
      setAviso({ texto: 'Código de barras guardado.' })
    } catch (error) {
      setAviso({ texto: error instanceof Error ? error.message : 'No se pudo guardar el código de barras.', error: true })
    } finally {
      setOperacion(null)
    }
  }

  return (
    <>
      <DialogoVenta titulo={productoEditando ? 'Editar Producto' : 'Nuevo Producto'} onCerrar={() => { if (!ocupado) onCerrar() }}>
        <form className="space-y-4" onSubmit={guardar}>
          <label className="block space-y-1">
            <span className="text-sm font-medium">Nombre del producto</span>
            <input className={campoVenta} name="nombre" value={form.nombre} onChange={cambiarCampo} required disabled={ocupado} />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-sm font-medium">Precio (COP)</span>
              <input className={campoVenta} name="precio" inputMode="numeric" placeholder="0" value={form.precio} onChange={cambiarCampo} disabled={ocupado} />
            </label>
            <label className="space-y-1">
              <span className="text-sm font-medium">Stock disponible</span>
              <input className={campoVenta} name="stock" inputMode="numeric" placeholder="0" value={form.stock} onChange={cambiarCampo} disabled={ocupado} />
            </label>
            <label className="space-y-1">
              <span className="text-sm font-medium">Categoría</span>
              <select className={campoVenta} name="categoria" value={form.categoria} onChange={cambiarCampo} disabled={ocupado}>
                {CATEGORIAS.map(categoria => <option key={categoria}>{categoria}</option>)}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-sm font-medium">Presentación</span>
              <select className={campoVenta} name="presentacion" value={form.presentacion} onChange={cambiarCampo} disabled={ocupado}>
                <option value="">Sin presentación</option>
                {PRESENTACIONES.map(presentacion => <option key={presentacion}>{presentacion}</option>)}
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-sm font-medium">Código de barras (opcional)</span>
            <input className={campoVenta} name="codigo" inputMode="numeric" pattern="[0-9]+" value={form.codigo} onChange={cambiarCampo} disabled={ocupado} />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium">Descripción</span>
            <textarea className={campoVenta} name="descripcion" rows={2} value={form.descripcion} onChange={cambiarCampo} disabled={ocupado} />
          </label>

          <div className="sticky bottom-0 space-y-2 bg-white pt-2">
            {productoEditando && !codigoGuardado && (
              <button type="button" className={`${botonSecundario} w-full`} disabled={ocupado}
                onClick={() => { activarSonidoEscaner(); setEscaneando(true) }}>
                {operacion === 'vinculando' ? 'Guardando código de barras…' : 'Escanear código de barras'}
              </button>
            )}
            {aviso && (
              <p role={aviso.error ? 'alert' : 'status'} className={`rounded-lg px-3 py-2 text-sm ${aviso.error ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'}`}>
                {aviso.texto}
              </p>
            )}
            <button type="submit" className={`${botonPrimario} w-full`} disabled={ocupado}>
              {operacion === 'guardando' ? 'Guardando…' : productoEditando ? 'Actualizar Producto' : 'Guardar Producto'}
            </button>
          </div>
        </form>
      </DialogoVenta>
      {escaneando && productoEditando && (
        <Scanner modo="uno" producto={productoEditando.nombre} onCerrar={() => setEscaneando(false)}
          onCodigo={codigo => { void guardarCodigoEscaneado(codigo) }} />
      )}
    </>
  )
}
