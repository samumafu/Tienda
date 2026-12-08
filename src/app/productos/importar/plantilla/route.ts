import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const dynamic = 'force-static'

export async function GET() {
  const plantilla = await readFile(join(process.cwd(), 'docs', 'ejemplo-productos.csv'), 'utf8')
  return new Response(`\uFEFF${plantilla}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="ejemplo-productos.csv"'
    }
  })
}
