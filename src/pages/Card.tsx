import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { Card as Panel } from '../components/ui/Card'
import { CheckIcon, DownloadIcon, LinkIcon } from '../components/ui/icons'
import { useProfile } from '../context/ProfileContext'
import { addDays, dataEnd, fmt, languages, series, streaks } from '../lib/metrics'
import { level } from '../components/Heat'
import { FONT, THEMES, backdrop, footer, head, heat, langs, rr, tiles, type DrawData, type K, type Palette } from '../lib/carddraw'

const SIZES = [
  { id: 'wide', w: 1200, h: 630, label: 'Wide 1200 x 630', note: 'Link previews on LinkedIn and X' },
  { id: 'square', w: 1080, h: 1080, label: 'Square 1080 x 1080', note: 'LinkedIn and Instagram posts' },
  { id: 'vertical', w: 1080, h: 1920, label: 'Vertical 1080 x 1920', note: 'Stories and phone screens' },
] as const
type SizeId = (typeof SIZES)[number]['id']

function drawWide(c: CanvasRenderingContext2D, T: Palette, d: DrawData) {
  backdrop(c, T, 1200, 630)
  head(c, T, d, 1200, 112, 48)
  tiles(c, T, d.stats, 60, 215, 1080, 110, 4)
  langs(c, T, d.langs, 60, 372, 1080, 1)
  heat(c, T, d, 60, 490, 1080, 120, 1, level)
  footer(c, T, `${d.total} ${d.noun}`, 1200, 620)
}

function drawSquare(c: CanvasRenderingContext2D, T: Palette, d: DrawData) {
  backdrop(c, T, 1080, 1080)
  head(c, T, d, 1080, 140, 54)
  tiles(c, T, d.stats, 80, 300, 920, 170, 2)
  langs(c, T, d.langs, 80, 720, 920, 1.2)
  heat(c, T, d, 80, 850, 920, 185, 1.2, level)
  footer(c, T, `${d.total} ${d.noun}`, 1080, 1040)
}

function drawVertical(c: CanvasRenderingContext2D, T: Palette, d: DrawData) {
  backdrop(c, T, 1080, 1920)
  head(c, T, d, 1080, 180, 62)
  tiles(c, T, d.stats, 80, 400, 920, 190, 2)
  langs(c, T, d.langs, 80, 880, 920, 1.3)
  heat(c, T, d, 80, 1030, 920, 330, 1.3, level)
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
    const d: DrawData = {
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
