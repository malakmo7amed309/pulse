import { langColor } from './metrics'

/** Shared canvas drawing for the share cards and the summary report, so both keep one look. */

export const THEMES = {
  light: { bg: ['#ffffff', '#eef2ff'], text: '#0f172a', muted: '#64748b', accent: '#4f46e5', panel: 'rgba(79,70,229,0.07)', cells: ['#e2e8f0', '#c7d2fe', '#a5b4fc', '#6366f1', '#4338ca'] },
  dark: { bg: ['#0f172a', '#1e1b4b'], text: '#f1f5f9', muted: '#94a3b8', accent: '#818cf8', panel: 'rgba(255,255,255,0.06)', cells: ['#1e293b', '#312e81', '#4338ca', '#6366f1', '#a5b4fc'] },
} as const

export type K = keyof typeof THEMES
export type Palette = (typeof THEMES)[K]

export const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

export function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath()
}

export type DrawData = {
  login: string
  name: string
  avatar: HTMLImageElement | null
  stats: [string, string][]
  langs: { name: string; count: number; pct: number }[]
  days: { date: string; count: number }[]
  heatLabel: string
  total: number
  noun: string
  top: { name: string; stars: number }[]
}

export function backdrop(c: CanvasRenderingContext2D, T: Palette, W: number, H: number) {
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, T.bg[0]); g.addColorStop(1, T.bg[1])
  c.fillStyle = g; c.fillRect(0, 0, W, H)
}

export function head(c: CanvasRenderingContext2D, T: Palette, d: DrawData, W: number, avatarSize: number, nameSize: number, pad = 60) {
  const x = pad + avatarSize + 40, y = pad + avatarSize / 2
  c.save(); c.beginPath(); c.arc(pad + avatarSize / 2, y, avatarSize / 2, 0, Math.PI * 2); c.closePath(); c.clip()
  if (d.avatar) c.drawImage(d.avatar, pad, pad, avatarSize, avatarSize)
  else {
    c.fillStyle = T.accent; c.fillRect(pad, pad, avatarSize, avatarSize)
    c.fillStyle = '#fff'; c.font = `700 ${Math.round(avatarSize / 2)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(d.login[0].toUpperCase(), pad + avatarSize / 2, y + 4); c.textAlign = 'left'; c.textBaseline = 'alphabetic'
  }
  c.restore()
  c.fillStyle = T.text; c.font = `700 ${nameSize}px ${FONT}`; c.fillText(d.name.slice(0, 26), x, y - nameSize * 0.05)
  c.fillStyle = T.muted; c.font = `500 ${Math.round(nameSize * 0.54)}px ${FONT}`; c.fillText('@' + d.login, x, y + nameSize * 0.62)
  c.fillStyle = T.accent; c.font = `700 ${Math.round(nameSize * 0.44)}px ${FONT}`; c.textAlign = 'right'; c.fillText('Pulse for GitHub', W - pad, pad + nameSize * 0.75); c.textAlign = 'left'
}

export function tiles(c: CanvasRenderingContext2D, T: Palette, stats: [string, string][], x: number, y: number, w: number, h: number, cols: number, gap = 24) {
  const cw = (w - gap * (cols - 1)) / cols
  stats.forEach(([v, l], i) => {
    const tx = x + (i % cols) * (cw + gap), ty = y + Math.floor(i / cols) * (h + gap)
    c.fillStyle = T.panel; rr(c, tx, ty, cw, h, 18); c.fill()
    c.fillStyle = T.text; c.font = `700 ${Math.round(h * 0.42)}px ${FONT}`; c.fillText(v, tx + 24, ty + h * 0.58)
    c.fillStyle = T.muted; c.font = `500 ${Math.round(h * 0.18)}px ${FONT}`; c.fillText(l, tx + 24, ty + h * 0.82)
  })
}

export function langs(c: CanvasRenderingContext2D, T: Palette, list: DrawData['langs'], x: number, y: number, w: number, scale: number) {
  c.fillStyle = T.muted; c.font = `600 ${18 * scale}px ${FONT}`; c.fillText('TOP LANGUAGES', x, y)
  if (!list.length) { c.fillStyle = T.muted; c.font = `500 ${20 * scale}px ${FONT}`; c.fillText('No language detected yet', x, y + 40 * scale); return }
  const tot = list.reduce((a, l) => a + l.count, 0) || 1; let bx = x
  list.forEach((l) => { const seg = Math.round((l.count / tot) * w); c.fillStyle = langColor(l.name); rr(c, bx, y + 16 * scale, Math.max(seg - 4, 6), 14 * scale, 7 * scale); c.fill(); bx += seg })
  let lx = x; c.font = `500 ${20 * scale}px ${FONT}`
  list.forEach((l) => {
    c.fillStyle = langColor(l.name); c.beginPath(); c.arc(lx + 7 * scale, y + 60 * scale, 7 * scale, 0, 7); c.fill()
    c.fillStyle = T.text; const t = `${l.name} ${l.pct}%`; c.fillText(t, lx + 22 * scale, y + 67 * scale)
    lx += 22 * scale + c.measureText(t).width + 26 * scale
  })
}

export function heat(c: CanvasRenderingContext2D, T: Palette, d: DrawData, x: number, y: number, w: number, h: number, scale: number, level: (count: number, max: number) => number) {
  c.fillStyle = T.muted; c.font = `600 ${18 * scale}px ${FONT}`; c.fillText(d.heatLabel, x, y)
  const max = Math.max(1, ...d.days.map((q) => q.count))
  const pad = new Date(d.days[0].date + 'T00:00:00').getDay()
  const cells: ({ date: string; count: number } | null)[] = [...Array(pad).fill(null), ...d.days]
  const weeks = Math.ceil(cells.length / 7)
  const top = y + 20 * scale
  const pitchY = (h - 20 * scale) / 7
  const cellH = Math.max(7, pitchY * 0.76)
  const cellW = Math.max(6, Math.min(cellH * 2.2, (w - 4 * weeks) / weeks, 40))
  cells.forEach((q, i) => {
    if (!q) return
    c.fillStyle = T.cells[level(q.count, max)]
    rr(c, x + Math.floor(i / 7) * (cellW + 4), top + (i % 7) * (cellH + 4), cellW, cellH, 3 * scale)
    c.fill()
  })
}

export function footer(c: CanvasRenderingContext2D, T: Palette, text: string, W: number, y: number, pad = 60) {
  c.fillStyle = T.muted; c.font = `500 18px ${FONT}`; c.textAlign = 'right'; c.fillText(text, W - pad, y); c.textAlign = 'left'
}
