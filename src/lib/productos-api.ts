import type { DatosProducto, Producto } from './types'

export async function apiObtenerProductos(): Promise<Producto[]> {
  const res = await fetch('/api/productos', { cache: 'no-store' })
  if (!res.ok) throw new Error('No se pudieron cargar los productos.')
  const productos: unknown = await res.json()
  if (!Array.isArray(productos)) throw new Error('No se pudieron cargar los productos.')
  return productos as Producto[]
}

export async function apiGuardarProducto(datos: DatosProducto): Promise<Producto> {
  const res = await fetch('/api/productos', { method: 'POST', body: JSON.stringify(datos) }).catch(() => {
    throw new Error('No se pudo conectar para guardar el producto.')
  })
  const data = await res.json().catch(() => null) as { ok: boolean; producto?: Producto; error?: string } | null
  if (!res.ok || !data?.ok || !data.producto) {
    throw new Error(data?.error || 'No se pudo guardar el producto. Inténtalo de nuevo.')
  }
  return data.producto
}

export function apiVincularCodigo(producto: Producto, codigo: string): Promise<Producto> {
  return apiGuardarProducto({ ...producto, stockAnterior: producto.stock, codigo })
}
