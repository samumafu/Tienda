export type Categoria =
  | 'Dulces'
  | 'Whisky'
  | 'Cerveza'
  | 'Tequila'
  | 'Otros'

export type Producto = {
  id: string
  nombre: string
  descripcion: string
  precio: number
  stock: number
  categoria?: Categoria
}
export type ProductoFiado = {
  producto: string
  cantidad: number
  valorUnitario: number
  fecha: string
  abonado: number // opcional, para registrar pagos
}

export type Fiado = {
  id: string
  nombre: string
  productos: ProductoFiado[]
  fiadorId?: string
}

export type Fiador = {
  id: string
  nombre: string
  telefono?: string
}

export type ItemVenta = {
  idProducto: string
  nombre: string
  cantidad: number
  precioUnitario: number
}

export type Venta = {
  id: string
  fecha: string
  items: ItemVenta[]
  total: number
}


