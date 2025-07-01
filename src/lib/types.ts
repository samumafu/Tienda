export type Producto = {
  id: string
  nombre: string
  descripcion: string
  precio: number
  stock: number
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
}


