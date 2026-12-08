'use client'

import Link from 'next/link'
import { useMemo, useRef, useState, type ChangeEvent } from 'react'
import { botonPrimario, botonSecundario, campoVenta, cop, EstadoCatalogo, useCatalogoVenta } from '@/components/VentaUI'
import { analizarCSV, planificarImportacion, resumirImportacion, type FilaPlanificada, type PoliticaDuplicados, type ResultadoImportacion } from '@/lib/productos-importacion'

function EstadoFila({ fila }: { fila: FilaPlanificada }) {
  if (fila.accion === 'error') {
    return <div className="text-red-800"><strong>Error</strong><p>{fila.errores.join(' ')}</p></div>
  }
  const duplicado = fila.accion !== 'crear'
  const estado = {
    crear: fila.advertencia ? 'Crear con advertencia' : 'Crear',
    omitir: 'Omitir',
    actualizar: 'Actualizar precio'
  }[fila.accion]
  const color = fila.accion === 'omitir' && fila.producto.codigo
    ? 'text-red-800'
    : duplicado || fila.advertencia ? 'text-amber-950' : 'text-emerald-800'
  return (
    <div className={color}>
      <strong>{estado}</strong>
      {duplicado && <p>{fila.producto.codigo ? 'Código ya existente' : 'Nombre ya existente'} <span className="font-medium">({fila.existente.nombre})</span>.</p>}
      {fila.advertencia && <p>{duplicado ? 'Categoría desconocida en el CSV.' : fila.advertencia}</p>}
    </div>
  )
}

function VistaPrevia({ filas }: { filas: FilaPlanificada[] }) {
  return (
    <div tabIndex={0} role="region" aria-label="Tabla de vista previa" className="max-h-[52dvh] overflow-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-100 text-slate-800">
          <tr>
            <th scope="col" className="px-3 py-2">Producto</th>
            <th scope="col" className="px-3 py-2">Estado</th>
            <th scope="col" className="px-3 py-2">Categoría</th>
            <th scope="col" className="px-3 py-2 text-right">Precio</th>
            <th scope="col" className="px-3 py-2 text-right">Stock</th>
            <th scope="col" className="px-3 py-2">Código</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {filas.map(fila => {
            const { producto, valores } = fila
            return (
              <tr key={fila.fila} className="align-top">
                <th scope="row" className="min-w-32 px-3 py-3">
                  <span className="block text-xs font-normal text-slate-600">Fila {fila.fila}</span>
                  <span className="break-words">{valores.nombre || 'Sin nombre'}</span>
                </th>
                <td className="min-w-40 px-3 py-3"><EstadoFila fila={fila} /></td>
                <td className="px-3 py-3">{producto?.categoria ?? (valores.categoria || '—')}</td>
                <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{producto ? cop.format(producto.precio) : valores.precio || '—'}</td>
                <td className="px-3 py-3 text-right tabular-nums">{producto?.stock ?? (valores.stock || '—')}</td>
                <td className="px-3 py-3 font-mono">{valores.codigo || '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function ImportarProductosPage() {
  const { productos, cargar, cargando, fallo } = useCatalogoVenta()
  const [texto, setTexto] = useState('')
  const [archivo, setArchivo] = useState('')
  const [politica, setPolitica] = useState<PoliticaDuplicados>('omitir')
  const [leyendo, setLeyendo] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [resultado, setResultado] = useState<ResultadoImportacion | null>(null)
  const enviando = useRef(false)

  const csv = useMemo(() => texto.trim() ? analizarCSV(texto) : null, [texto])
  const plan = useMemo(() => csv ? planificarImportacion(csv.filas, productos, politica) : [], [csv, productos, politica])
  const resumen = resumirImportacion(plan)

  function cambiarTexto(valor: string, nombreArchivo = '') {
    setTexto(valor)
    setArchivo(nombreArchivo)
    setResultado(null)
    setError('')
  }

  async function leerArchivo(evento: ChangeEvent<HTMLInputElement>) {
    const elegido = evento.target.files?.[0]
    evento.target.value = ''
    if (!elegido) return
    if (!/\.csv$/i.test(elegido.name)) {
      setError('Selecciona un archivo con extensión .csv.')
      return
    }
    setLeyendo(true)
    try {
      const contenido = await elegido.text()
      cambiarTexto(contenido, elegido.name)
      if (!contenido.trim()) setError('El archivo CSV está vacío.')
    } catch {
      setError('No se pudo leer el archivo CSV.')
    } finally {
      setLeyendo(false)
    }
  }

  async function importar() {
    if (enviando.current || leyendo || fallo || cargando || !plan.some(fila => fila.accion !== 'error')) return
    enviando.current = true
    setGuardando(true)
    setError('')
    const rechazadas = plan.filter(fila => fila.accion === 'error')
      .map(({ fila, errores }) => ({ fila, errores }))
    try {
      const response = await fetch('/api/productos/importar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          duplicados: politica,
          productos: plan.flatMap(fila => fila.accion === 'error' ? [] : [{ ...fila.producto, fila: fila.fila }])
        })
      })
      const datos = await response.json().catch(() => null) as ResultadoImportacion | { error: string } | null
      if (!response.ok || !datos || 'error' in datos) {
        setError(datos && 'error' in datos ? datos.error : 'No se pudo confirmar la importación.')
        return
      }
      setResultado({
        ...datos,
        errores: datos.errores + rechazadas.length,
        filasConError: [...rechazadas, ...datos.filasConError].sort((a, b) => a.fila - b.fila)
      })
      void cargar()
    } catch {
      setError('No se pudo confirmar la importación. Revisa el catálogo antes de reintentar.')
    } finally {
      enviando.current = false
      setGuardando(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-8 font-sans text-slate-950">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/productos" className="inline-flex min-h-11 items-center px-2 font-semibold text-blue-800">‹ Productos</Link>
        <a href="/productos/importar/plantilla" download="ejemplo-productos.csv" className={`${botonSecundario} inline-flex items-center`}>Descargar plantilla CSV</a>
      </div>
      <h1 className="text-3xl font-semibold tracking-tight">Importar productos</h1>

      {resultado ? (
        <section aria-labelledby="titulo-resultado" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 id="titulo-resultado" className="text-xl font-semibold">Resultado de la importación</h2>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="status">
            <li className="rounded-lg bg-emerald-50 p-3"><strong className="block text-2xl">{resultado.creados}</strong> creados</li>
            <li className="rounded-lg bg-blue-50 p-3"><strong className="block text-2xl">{resultado.actualizados}</strong> actualizados</li>
            <li className="rounded-lg bg-slate-100 p-3"><strong className="block text-2xl">{resultado.omitidos}</strong> omitidos</li>
            <li className="rounded-lg bg-red-50 p-3"><strong className="block text-2xl">{resultado.errores}</strong> con error</li>
          </ul>
          {resultado.filasConError.length > 0 && (
            <ul className="space-y-1 rounded-lg bg-red-50 p-3 text-sm text-red-900">
              {resultado.filasConError.map(({ fila, errores }) => <li key={fila}><strong>Fila {fila}.</strong> {errores.join(' ')}</li>)}
            </ul>
          )}
          <button type="button" className={botonSecundario} onClick={() => { cambiarTexto(''); setPolitica('omitir') }}>Importar otro CSV</button>
        </section>
      ) : (
        <>
          <section aria-label="Origen de los productos" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <label className={`${botonPrimario} relative inline-flex cursor-pointer items-center focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-700`}>
              {leyendo ? 'Leyendo archivo…' : 'Subir archivo CSV'}
              <input type="file" accept=".csv,text/csv" aria-label="Subir archivo CSV" className="absolute inset-0 size-full cursor-pointer opacity-0"
                onChange={leerArchivo} disabled={guardando || leyendo} />
            </label>
            {archivo && <p className="break-words text-sm text-slate-700">{archivo}</p>}
            <label className="block space-y-1">
              <span className="font-medium">O pega el texto del CSV</span>
              <textarea className={`${campoVenta} block font-mono text-sm`} rows={4} placeholder="nombre,categoria,precio,stock,codigo"
                value={texto} onChange={evento => cambiarTexto(evento.target.value)} disabled={guardando || leyendo}
                spellCheck={false} autoCapitalize="off" />
            </label>
          </section>
          <EstadoCatalogo cargando={cargando} fallo={fallo} cargar={() => void cargar()} />
          {(error || csv?.error) && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-900">{error || csv?.error}</p>}

          {!cargando && !fallo && plan.length > 0 && (
            <section className="space-y-3" aria-labelledby="titulo-vista-previa">
              <h2 id="titulo-vista-previa" className="text-xl font-semibold">Vista previa</h2>
              <fieldset className="flex flex-wrap gap-x-5 rounded-xl bg-slate-100 px-3" disabled={guardando || leyendo}>
                <legend className="px-1 font-medium">Productos duplicados</legend>
                <label className="flex min-h-11 cursor-pointer items-center gap-2">
                  <input type="radio" name="duplicados" checked={politica === 'omitir'} onChange={() => setPolitica('omitir')} className="accent-blue-700" />
                  Omitir
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-2">
                  <input type="radio" name="duplicados" checked={politica === 'actualizar'} onChange={() => setPolitica('actualizar')} className="accent-blue-700" />
                  Actualizar precio
                </label>
              </fieldset>
              <VistaPrevia filas={plan} />
              <p className="text-sm text-slate-700">
                {resumen.creados} por crear · {resumen.actualizados} por actualizar · {resumen.omitidos} para omitir · {resumen.errores} con error
              </p>
              <button type="button" className={`${botonPrimario} w-full sm:w-auto`} onClick={() => void importar()}
                disabled={guardando || leyendo || resumen.creados + resumen.actualizados + resumen.omitidos === 0}>
                {guardando ? 'Importando…' : 'Importar productos'}
              </button>
            </section>
          )}
        </>
      )}
    </div>
  )
}
