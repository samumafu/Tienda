export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function damerauLevenshtein(a: string, b: string): number {
  const alen = a.length
  const blen = b.length
  const dp: number[][] = Array.from({ length: alen + 1 }, () => new Array(blen + 1).fill(0))
  for (let i = 0; i <= alen; i++) dp[i][0] = i
  for (let j = 0; j <= blen; j++) dp[0][j] = j
  for (let i = 1; i <= alen; i++) {
    for (let j = 1; j <= blen; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,        // eliminación
        dp[i][j - 1] + 1,        // inserción
        dp[i - 1][j - 1] + cost  // sustitución
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + cost) // transposición
      }
    }
  }
  return dp[alen][blen]
}

function thresholdFor(len: number): number {
  if (len <= 4) return 1
  if (len <= 8) return 2
  return 3
}

export function fuzzyIncludes(query: string, text: string): boolean {
  const q = normalizeText(query)
  const t = normalizeText(text)
  if (!q) return true
  if (t.includes(q)) return true
  const tokens = t.split(' ')
  const th = thresholdFor(q.length)
  for (const tok of tokens) {
    const d = damerauLevenshtein(q, tok)
    if (d <= th) return true
  }
  // ventana deslizante simple sobre el texto para aproximaciones largas
  for (let i = 0; i <= t.length - q.length; i++) {
    const seg = t.slice(i, i + q.length)
    if (damerauLevenshtein(q, seg) <= th) return true
  }
  return false
}