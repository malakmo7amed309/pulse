import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { Card as Panel } from '../components/ui/Card'
import { CheckIcon, DownloadIcon, LinkIcon } from '../components/ui/icons'
import { useProfile } from '../context/ProfileContext'
import { addDays, dataEnd, fmt, langColor, languages, series, streaks } from '../lib/metrics'
import { level } from '../components/Heat'

const THEMES = {
  light: { bg: ['#ffffff', '#eef2ff'], text: '#0f172a', muted: '#64748b', accent: '#4f46e5', panel: 'rgba(79,70,229,0.07)', cells: ['#e2e8f0', '#c7d2fe', '#a5b4fc', '#6366f1', '#4338ca'] },
  dark: { bg: ['#0f172a', '#1e1b4b'], text: '#f1f5f9', muted: '#94a3b8', accent: '#818cf8', panel: 'rgba(255,255,255,0.06)', cells: ['#1e293b', '#312e81', '#4338ca', '#6366f1', '#a5b4fc'] },
} as const
type K = keyof typeof THEMES

const SIZES = [
  { id: 'wide', w: 1200, h: 630, label: 'Wide 1200 x 630', note: 'Link previews on LinkedIn and X' },
  { id: 'square', w: 1080, h: 1080, label: 'Square 1080 x 1080', note: 'LinkedIn and Instagram posts' },
  { id: 'vertical', w: 1080, h: 1920, label: 'Vertical 1080 x 1920', note: 'Stories and phone screens' },
] as const
type SizeId = (typeof SIZES)[number]['id']

const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath() }

type Data = {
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

function backdrop(c: CanvasRenderingContext2D, T: typeof THEMES[K], W: number, H: number) {
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, T.bg[0]); g.addColorStop(1, T.bg[1])
  c.fillStyle = g; c.fillRect(0, 0, W, H)
}

function head(c: CanvasRenderingContext2D, T: typeof THEMES[K], d: Data, W: number, avatarSize: number, nameSize: number) {
  const x = avatarSize + 100, y = 60 + avatarSize / 2
  c.save(); c.beginPath(); c.arc(60 + avatarSize / 2, y, avatarSize / 2, 0, Math.PI * 2); c.closePath(); c.clip()
  if (d.avatar) c.drawImage(d.avatar, 60, 60, avatarSize, avatarSize)
  else {
    c.fillStyle = T.accent; c.fillRect(60, 60, avatarSize, avatarSize)
    c.fillStyle = '#fff'; c.font = `700 ${Math.round(avatarSize / 2)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(d.login[0].toUpperCase(), 60 + avatarSize / 2, y + 4); c.textAlign = 'left'; c.textBaseline = 'alphabetic'
  }
  c.restore()
  c.fillStyle = T.text; c.font = `700 ${nameSize}px ${FONT}`; c.fillText(d.name.slice(0, 26), x, y - nameSize * 0.05)
  c.fillStyle = T.muted; c.font = `500 ${Math.round(nameSize * 0.54)}px ${FONT}`; c.fillText('@' + d.login, x, y + nameSize * 0.62)
  c.fillStyle = T.accent; c.font = `700 ${Math.round(nameSize * 0.44)}px ${FONT}`; c.textAlign = 'right'; c.fillText('Pulse for GitHub', W - 60, 60 + nameSize * 0.75); c.textAlign = 'left'
}

function tiles(c: CanvasRenderingContext2D, T: typeof THEMES[K], stats: [string, string][], x: number, y: number, w: number, h: number, cols: number) {
  const gap = 24, cw = (w - gap * (cols - 1)) / cols, ch = h
  stats.forEach(([v, l], i) => {
    const tx = x + (i % cols) * (cw + gap), ty = y + Math.floor(i / cols) * (ch + gap)
    c.fillStyle = T.panel; rr(c, tx, ty, cw, ch, 18); c.fill()
    c.fillStyle = T.text; c.font = `700 ${Math.round(ch * 0.42)}px ${FONT}`; c.fillText(v, tx + 24, ty + ch * 0.58)
    c.fillStyle = T.muted; c.font = `500 ${Math.round(ch * 0.18)}px ${FONT}`; c.fillText(l, tx + 24, ty + ch * 0.82)
  })
}

function langs(c: CanvasRenderingContext2D, T: typeof THEMES[K], list: Data['langs'], x: number, y: number, w: number, scale: number) {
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

function heat(c: CanvasRenderingContext2D, T: typeof THEMES[K], d: Data, x: number, y: number, w: number, h: number, scale: number) {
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

function footer(c: CanvasRenderingContext2D, T: typeof THEMES[K], text: string, W: number, y: number) {
  c.fillStyle = T.muted; c.font = `500 18px ${FONT}`; c.textAlign = 'right'; c.fillText(text, W - 60, y); c.textAlign = 'left'
}

function drawWide(c: CanvasRenderingContext2D, T: typeof THEMES[K], d: Data) {
  backdrop(c, T, 1200, 630)
  head(c, T, d, 1200, 112, 48)
  tiles(c, T, d.stats, 60, 215, 1080, 110, 4)
  langs(c, T, d.langs, 60, 372, 1080, 1)
  heat(c, T, d, 60, 490, 1080, 120, 1)
  footer(c, T, `${d.total} ${d.noun}`, 1200, 620)
}

function drawSquare(c: CanvasRenderingContext2D, T: typeof THEMES[K], d: Data) {
  backdrop(c, T, 1080, 1080)
  head(c, T, d, 1080, 140, 54)
  tiles(c, T, d.stats, 80, 300, 920, 170, 2)
  langs(c, T, d.langs, 80, 720, 920, 1.2)
  heat(c, T, d, 80, 850, 920, 185, 1.2)
  footer(c, T, `${d.total} ${d.noun}`, 1080, 1040)
}

function drawVertical(c: CanvasRenderingContext2D, T: typeof THEMES[K], d: Data) {
  backdrop(c, T, 1080, 1920)
  head(c, T, d, 1080, 180, 62)
  tiles(c, T, d.stats, 80, 400, 920, 190, 2)
  langs(c, T, d.langs, 80, 880, 920, 1.3)
  heat(c, T, d, 80, 1030, 920, 330, 1.3)
  if (d.top.length) {
    c.fillStyle = T.muted; c.font = `600 22px ${FONT}`; c.fillText('TOP REPOSITORIES', 80, 1470)
    d.top.forEach((r, i) => {
      const y = 1512 + i * 78
      c.fillStyle = T.panel; rr(c, 80, y - 34, 920, 62, 14); c.fill()
      c.fillStyle = T.text; c.font = `600 26px ${FONT}`; c.fillText(r.name.slice(0, 30), 108, y + 6)
      c.fillStyle = T.muted; c.font = `500 22px ${FONT}`; c.textAlign = 'right'; c.fillText(`${r.stars} stars`, 972, y + 6); c.textAlign = 'left'
    })
  }
  c.fillStyle = T.accent; c.font = `600 26px ${FONT}`; c.fillText(`github.com/${d.login}`, 80, 1830)
  footer(c, T, `${d.total} ${d.noun}`, 1080, 1830)
}

const DRAW = { wide: drawWide, square: drawSquare, vertical: drawVertical }

export default function CardPage() {
  const p = useProfile()
  const ref = useRef<HTMLCanvasElement>(null)
  const [theme, setTheme] = useState<K>('light')
  const [size, setSize] = useState<SizeId>('wide')
  const [copied, setCopied] = useState(false)
  const [img, setImg] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    setImg(null)
    const i = new Image(); i.crossOrigin = 'anonymous'
    i.onload = () => setImg(i); i.onerror = () => setImg(null)
    i.src = p.user.avatar_url + (p.user.avatar_url.includes('?') ? '&' : '?') + 's=200'
  }, [p.user.avatar_url])

  useEffect(() => {
    const cv = ref.current; if (!cv) return
    const c = cv.getContext('2d')!; const T = THEMES[theme]
    const end = dataEnd(p); const cal = !!p.calendar
    const days = series(p, { from: addDays(end, cal ? -181 : -89), to: end })
    const st = streaks(days)
    const total = days.reduce((a, x) => a + x.count, 0)
    const stars = p.repos.reduce((a, r) => a + r.stargazers_count, 0)
    const d: Data = {
      login: p.user.login,
      name: p.user.name ?? p.user.login,
      avatar: img,
      stats: [[fmt(p.user.public_repos), 'Repositories'], [fmt(stars), 'Stars'], [fmt(p.user.followers), 'Followers'], [`${st.best}d`, 'Longest streak']],
      langs: languages(p.repos).slice(0, 5),
      days,
      heatLabel: cal ? 'LAST 6 MONTHS OF CONTRIBUTIONS' : 'LAST 90 DAYS OF PUBLIC EVENTS',
      total,
      noun: cal ? 'contributions' : 'public events',
      top: [...p.repos].filter((r) => !r.fork).sort((a, b) => b.stargazers_count - a.stargazers_count || +new Date(b.pushed_at) - +new Date(a.pushed_at)).slice(0, 3).map((r) => ({ name: r.name, stars: r.stargazers_count })),
    }
    DRAW[size](c, T, d)
  }, [p, theme, img, size])

  const current = SIZES.find((s) => s.id === size)!
  const download = () => ref.current?.toBlob((b) => {
    if (!b) return
    const a = document.createElement('a'); a.href = URL.createObjectURL(b)
    a.download = `pulse-${p.user.login}-${current.w}x${current.h}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }, 'image/png')
  const copy = async () => { try { await navigator.clipboard.writeText(location.href.split('?')[0]); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* clipboard blocked */ } }
  const btn = 'inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
  const seg = 'rounded-md px-3 py-1.5 text-sm font-medium'
  const on = 'bg-white text-brand-700 shadow-sm dark:bg-slate-700 dark:text-white'
  const off = 'text-slate-600 dark:text-slate-300'
  return (
    <>
      <PageHeader title="Share card" subtitle="Three sizes, same numbers. Drawn in your browser, never uploaded." action={
        <div className="flex flex-wrap gap-2">
          <button onClick={copy} className={btn}>{copied ? <CheckIcon width={16} height={16} /> : <LinkIcon width={16} height={16} />}{copied ? 'Link copied' : 'Copy link'}</button>
          <button onClick={download} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"><DownloadIcon width={16} height={16} />Download PNG</button>
        </div>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Card size" className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {SIZES.map((s) => <button key={s.id} onClick={() => setSize(s.id)} aria-pressed={size === s.id} title={s.note} className={`${seg} ${size === s.id ? on : off}`}>{s.label}</button>)}
        </div>
        <div role="group" aria-label="Card theme" className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {(Object.keys(THEMES) as K[]).map((k) => <button key={k} onClick={() => setTheme(k)} aria-pressed={theme === k} className={`${seg} capitalize ${theme === k ? on : off}`}>{k}</button>)}
        </div>
      </div>
      <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">{current.note}. The file downloads as {current.w} x {current.h} pixels.</p>
      <Panel className="!p-2 sm:!p-3">
        <div className="mx-auto" style={{ maxWidth: size === 'wide' ? '100%' : size === 'square' ? 520 : 340 }}>
          <canvas ref={ref} width={current.w} height={current.h} className="h-auto w-full rounded-xl" role="img" aria-label={`Share card for ${p.user.login}, ${current.w} by ${current.h}`} />
        </div>
      </Panel>
    </>
  )
}
