import { Redis } from '@upstash/redis'

type Lectura =
  | ['GET', string]
  | ['HGET', string, string]
  | ['HLEN', string]

type Comprobacion = [Lectura, string | number | null]

type Escritura =
  | ['SET', string, string]
  | ['INCR', string]
  | ['HSET', string, string, string]
  | ['HDEL', string, string]
  | ['RPUSH', string, string]

type RedisClient = {
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<unknown>
  incr(key: string): Promise<number>
  hget(key: string, field: string): Promise<string | null>
  hgetall(key: string): Promise<Record<string, string>>
  hdel(key: string, field: string): Promise<number>
  lrange(key: string, start: number, end: number): Promise<string[]>
  aplicar(comprobaciones: Comprobacion[], escrituras: Escritura[]): Promise<boolean>
}

// Comprueba que el estado leído sigue vigente antes de cambiar cualquier llave.
const APLICAR = `
  local comprobaciones = cjson.decode(ARGV[1])
  local escrituras = cjson.decode(ARGV[2])
  for _, comprobacion in ipairs(comprobaciones) do
    local comando, valor = comprobacion[1], comprobacion[2]
    local actual = redis.call(comando[1], KEYS[comando[2]], unpack(comando, 3))
    if actual == false then actual = cjson.null end
    if actual ~= valor then return 0 end
  end

  -- Redis no revierte las escrituras si un comando posterior falla.
  local tipos = {HSET = 'hash', HDEL = 'hash', RPUSH = 'list', INCR = 'string'}
  local confirmados = {}
  for _, comando in ipairs(escrituras) do
    local tipo = tipos[comando[1]]
    local indice = comando[2]
    if tipo and not confirmados[indice] then
      local actual = redis.call('TYPE', KEYS[indice]).ok
      if actual ~= 'none' and actual ~= tipo then
        return redis.error_reply('Tipo inesperado en ' .. KEYS[indice])
      end
      confirmados[indice] = true
    end
  end
  for _, comando in ipairs(escrituras) do
    redis.call(comando[1], KEYS[comando[2]], unpack(comando, 3))
  end
  return 1
`

function conectarUpstash(url: string, token: string): RedisClient {
  // Conservar el JSON original permite compararlo byte por byte dentro de Lua.
  const upstash = new Redis({ url, token, automaticDeserialization: false, retry: false })

  return {
    get: (key) => upstash.get<string>(key),
    set: (key, value) => upstash.set(key, value),
    incr: (key) => upstash.incr(key),
    hget: (key, field) => upstash.hget<string>(key, field),
    async hgetall(key) {
      // Sin deserialización, HGETALL devuelve una lista de pares campo/valor.
      const pares = await upstash.hgetall(key) as unknown as string[] | null
      const campos: [string, string][] = []
      for (let i = 0; pares && i < pares.length; i += 2) {
        campos.push([pares[i], pares[i + 1]])
      }
      return Object.fromEntries(campos)
    },
    hdel: (key, field) => upstash.hdel(key, field),
    lrange: (key, start, end) => upstash.lrange<string>(key, start, end),
    async aplicar(comprobaciones, escrituras) {
      const keys = [...new Set([
        ...comprobaciones.map(([comando]) => comando[1]),
        ...escrituras.map(comando => comando[1])
      ])]
      const indices = new Map(keys.map((key, i) => [key, i + 1]))
      const traducir = ([operacion, key, ...args]: Lectura | Escritura) =>
        [operacion, indices.get(key), ...args]
      const aplicado = await upstash.eval<[string, string], number>(APLICAR, keys, [
        JSON.stringify(comprobaciones.map(([comando, valor]) => [traducir(comando), valor])),
        JSON.stringify(escrituras.map(traducir))
      ])
      return aplicado === 1
    }
  }
}

function crearRedisEnMemoria(): RedisClient {
  console.warn('Upstash Redis sin configurar. Los datos se guardan solo en memoria y NO persisten al reiniciar ni se comparten entre instancias.')
  const cadenas = new Map<string, string>()
  const hashes = new Map<string, Map<string, string>>()
  const listas = new Map<string, string[]>()

  function leer([operacion, key, field]: Lectura) {
    switch (operacion) {
      case 'GET': return cadenas.get(key) ?? null
      case 'HGET': return hashes.get(key)?.get(field) ?? null
      case 'HLEN': return hashes.get(key)?.size ?? 0
    }
  }

  function escribir(comando: Escritura) {
    const key = comando[1]
    switch (comando[0]) {
      case 'SET':
        cadenas.set(key, comando[2])
        return 'OK'
      case 'INCR': {
        const siguiente = Number(cadenas.get(key) ?? '0') + 1
        cadenas.set(key, String(siguiente))
        return siguiente
      }
      case 'HSET': {
        const hash = hashes.get(key) ?? new Map<string, string>()
        hash.set(comando[2], comando[3])
        hashes.set(key, hash)
        break
      }
      case 'HDEL':
        return hashes.get(key)?.delete(comando[2]) ? 1 : 0
      case 'RPUSH': {
        const lista = listas.get(key) ?? []
        lista.push(comando[2])
        listas.set(key, lista)
        break
      }
    }
  }

  return {
    async get(key) { return cadenas.get(key) ?? null },
    async set(key, value) { return escribir(['SET', key, value]) },
    async incr(key) { return Number(escribir(['INCR', key])) },
    async hget(key, field) { return hashes.get(key)?.get(field) ?? null },
    async hgetall(key) { return Object.fromEntries(hashes.get(key) ?? []) },
    async hdel(key, field) { return Number(escribir(['HDEL', key, field])) },
    async lrange(key, start, end) {
      const lista = listas.get(key) ?? []
      const indiceFinal = end < 0 ? lista.length + end : end
      if (indiceFinal < 0) return []
      return lista.slice(start, indiceFinal + 1)
    },
    async aplicar(comprobaciones, escrituras) {
      // Este bloque es síncrono, incluso si llegan varias peticiones a la vez.
      if (comprobaciones.some(([lectura, esperado]) => leer(lectura) !== esperado)) return false
      for (const escritura of escrituras) escribir(escritura)
      return true
    }
  }
}

const url = process.env.UPSTASH_REDIS_REST_URL
const token = process.env.UPSTASH_REDIS_REST_TOKEN
const proceso = globalThis as typeof globalThis & { redisTiendaEnMemoria?: RedisClient }

export const redis = url && token
  ? conectarUpstash(url, token)
  : (proceso.redisTiendaEnMemoria ??= crearRedisEnMemoria())

export function decodificar<T>(valor: string): T {
  return JSON.parse(valor) as T
}

export class TransaccionRedis {
  private comprobaciones: Comprobacion[] = []
  private escrituras: Escritura[] = []

  async get(key: string) {
    const dato = await redis.get(key)
    this.comprobaciones.push([['GET', key], dato])
    return dato
  }

  async hget<T>(key: string, campo: string): Promise<T | null> {
    const dato = await redis.hget(key, campo)
    this.comprobaciones.push([['HGET', key, campo], dato])
    return dato === null ? null : decodificar<T>(dato)
  }

  async hgetall<T>(key: string): Promise<T[]> {
    const datos = Object.entries(await redis.hgetall(key))
    this.comprobaciones.push([['HLEN', key], datos.length])
    for (const [campo, dato] of datos) this.comprobaciones.push([['HGET', key, campo], dato])
    return datos.map(([, dato]) => decodificar<T>(dato))
  }

  set(key: string, valor: string) { this.escrituras.push(['SET', key, valor]) }
  incr(key: string) { this.escrituras.push(['INCR', key]) }
  hset(key: string, campo: string, dato: unknown) {
    this.escrituras.push(['HSET', key, campo, JSON.stringify(dato)])
  }
  hdel(key: string, campo: string) { this.escrituras.push(['HDEL', key, campo]) }
  rpush(key: string, dato: unknown) {
    this.escrituras.push(['RPUSH', key, JSON.stringify(dato)])
  }

  async aplicar() {
    return this.escrituras.length === 0 || redis.aplicar(this.comprobaciones, this.escrituras)
  }
}

export async function transaccionRedis<T>(preparar: (tx: TransaccionRedis) => Promise<T>): Promise<T> {
  for (let intento = 0; intento < 12; intento++) {
    const tx = new TransaccionRedis()
    const resultado = await preparar(tx)
    if (await tx.aplicar()) return resultado
    // Espaciar reintentos para que las mismas peticiones no vuelvan a competir en bloque.
    await new Promise(resolve => setTimeout(resolve, Math.random() * 30))
  }
  throw new Error('Los datos cambiaron mientras se guardaban. Inténtalo de nuevo.')
}
