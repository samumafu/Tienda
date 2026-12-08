import { campoVenta } from './VentaUI'

export default function BuscarProducto({ texto, onChange, onEscanear, escaneoDeshabilitado }: {
  texto: string
  onChange: (texto: string) => void
  onEscanear: () => void
  escaneoDeshabilitado: boolean
}) {
  return (
    <div className="relative">
      <input type="search" aria-label="Buscar producto o código de barras"
        className={`${campoVenta} pr-12`} placeholder="Buscar por nombre o código"
        value={texto} onChange={evento => onChange(evento.target.value)} />
      <button type="button" aria-label="Escanear código para buscar" title="Escanear código para buscar" disabled={escaneoDeshabilitado}
        className="absolute inset-y-0 right-0 grid min-h-11 w-11 place-items-center rounded-xl text-slate-600 hover:bg-blue-50 hover:text-blue-800 disabled:opacity-40"
        onClick={onEscanear}>
        <svg className="size-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
          <path d="M3 8V5h4m10 0h4v3m0 8v3h-4M7 19H3v-3m4-7v6m3-6v6m4-6v6m3-6v6" />
        </svg>
      </button>
    </div>
  )
}
