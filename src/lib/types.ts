export const CATEGORIAS = [
  'Dulces', 'Whisky', 'Cerveza', 'Tequila', 'Aguardiente', 'Ron', 'Vodka',
  'Vino', 'Gaseosas', 'Snacks', 'Otros'
] as const

export type Categoria = (typeof CATEGORIAS)[number]

export type Producto = {
  id: string
  nombre: string
  descripcion: string
  precio: number
  stock: number
  categoria?: Categoria
  codigo?: string
}

export type DatosProducto = Omit<Producto, 'id'> & {
  id?: string
  stockAnterior?: number
  quitarCodigo?: boolean
}

export type ProductoFiado = {
  producto: string
  idProducto?: string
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


