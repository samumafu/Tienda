import { NextResponse } from 'next/server'
import { importarProductos } from '@/lib/database'

export async function POST(req: Request) {
  const cuerpo: unknown = await req.json().catch(() => null)
  const lote = Array.isArray(cuerpo)
    ? { productos: cuerpo, duplicados: undefined }
    : cuerpo && typeof cuerpo === 'object' ? cuerpo as { productos?: unknown; duplicados?: unknown } : {}
  const politica = lote.duplicados === undefined ? 'omitir' : lote.duplicados
  if (!Array.isArray(lote.productos) || !lote.productos.length) {
    return NextResponse.json({ error: 'Envía un arreglo de productos para importar.' }, { status: 400 })
  }
  if (politica !== 'omitir' && politica !== 'actualizar') {
    return NextResponse.json({ error: 'Elige omitir duplicados o actualizar su precio.' }, { status: 400 })
  }

  try {
    return NextResponse.json(await importarProductos(lote.productos, politica))
  } catch (error) {
    console.error('Error al importar productos:', error)
    return NextResponse.json({ error: 'No se pudo confirmar la importación. Revisa el catálogo antes de reintentar.' }, { status: 500 })
  }
}
