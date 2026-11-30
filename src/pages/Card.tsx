import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { Card as Panel } from '../components/ui/Card'
import { CheckIcon, DownloadIcon, LinkIcon } from '../components/ui/icons'
import { useProfile } from '../context/ProfileContext'
import { counts, dataEnd, addDays, fmt, langColor, languages, series, streaks } from '../lib/metrics'
import { level } from '../components/Heat'

const THEMES = {
  light: { bg: ['#ffffff', '#eef2ff'], text: '#0f172a', muted: '#64748b', accent: '#4f46e5', panel: 'rgba(79,70,229,0.07)', cells: ['#e2e8f0', '#c7d2fe', '#a5b4fc', '#6366f1', '#4338ca'] },
  dark: { bg: ['#0f172a', '#1e1b4b'], text: '#f1f5f9', muted: '#94a3b8', accent: '#818cf8', panel: 'rgba(255,255,255,0.06)', cells: ['#1e293b', '#312e81', '#4338ca', '#6366f1', '#a5b4fc'] },
} as const
type K = keyof typeof THEMES

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath() }

export default function CardPage() {
  const p = useProfile()
  const ref = useRef<HTMLCanvasElement>(null)
  const [theme, setTheme] = useState<K>('light')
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
    const c = cv.getContext('2d')!; const T = THEMES[theme]; const W = 1200, H = 630
    const font = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, T.bg[0]); g.addColorStop(1, T.bg[1]); c.fillStyle = g; c.fillRect(0, 0, W, H)
    c.save(); c.beginPath(); c.arc(116, 116, 56, 0, Math.PI * 2); c.closePath(); c.clip()
    if (img) c.drawImage(img, 60, 60, 112, 112); else { c.fillStyle = T.accent; c.fillRect(60, 60, 112, 112); c.fillStyle = '#fff'; c.font = `700 56px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.user.login[0].toUpperCase(), 116, 120) }
    c.restore(); c.textAlign = 'left'; c.textBaseline = 'alphabetic'
    c.fillStyle = T.text; c.font = `700 48px ${font}`; c.fillText((p.user.name ?? p.user.login).slice(0, 28), 200, 112)
    c.fillStyle = T.muted; c.font = `500 26px ${font}`; c.fillText('@' + p.user.login, 200, 152)
    c.fillStyle = T.accent; c.font = `700 22px ${font}`; c.textAlign = 'right'; c.fillText('Pulse for GitHub', 1140, 100); c.textAlign = 'left'

    const end = dataEnd(p); const cal = !!p.calendar
    const days = series(p, { from: addDays(end, cal ? -181 : -89), to: end })
    const st = streaks(days)
    const total = days.reduce((a, d) => a + d.count, 0)
    const stars = p.repos.reduce((a, r) => a + r.stargazers_count, 0)
    ;([[fmt(p.user.public_repos), 'Repositories'], [fmt(stars), 'Stars'], [fmt(p.user.followers), 'Followers'], [`${st.best}d`, 'Longest streak']] as const).forEach(([v, l], i) => {
      const x = 60 + i * 280
      c.fillStyle = T.panel; rr(c, x, 215, 260, 110, 18); c.fill()
      c.fillStyle = T.text; c.font = `700 46px ${font}`; c.fillText(v, x + 24, 275)
      c.fillStyle = T.muted; c.font = `500 20px ${font}`; c.fillText(l, x + 24, 307)
    })
    const langs = languages(p.repos).slice(0, 5)
    c.fillStyle = T.muted; c.font = `600 18px ${font}`; c.fillText('TOP LANGUAGES', 60, 372)
    const tot = langs.reduce((a, l) => a + l.count, 0) || 1; let x = 60
    langs.forEach((l) => { const w = Math.round((l.count / tot) * 1080); c.fillStyle = langColor(l.name); rr(c, x, 386, Math.max(w - 4, 6), 14, 7); c.fill(); x += w })
    let lx = 60; c.font = `500 20px ${font}`
    langs.forEach((l) => { c.fillStyle = langColor(l.name); c.beginPath(); c.arc(lx + 7, 430, 7, 0, 7); c.fill(); c.fillStyle = T.text; const t = `${l.name} ${l.pct}%`; c.fillText(t, lx + 22, 437); lx += 22 + c.measureText(t).width + 26 })
    const max = Math.max(1, ...days.map((q) => q.count)); void counts
    const pad = new Date(days[0].date + 'T00:00:00').getDay(); const cells = [...Array(pad).fill(null), ...days]
    const wk = Math.ceil(cells.length / 7); const cw = Math.min(30, Math.floor(1080 / wk) - 4)
    c.fillStyle = T.muted; c.font = `600 18px ${font}`; c.fillText(cal ? 'LAST 6 MONTHS OF CONTRIBUTIONS' : 'LAST 90 DAYS OF PUBLIC EVENTS', 60, 490)
    cells.forEach((q, i) => { if (!q) return; c.fillStyle = T.cells[level(q.count, max)]; rr(c, 60 + Math.floor(i / 7) * (cw + 4), 502 + (i % 7) * 15, cw, 12, 3); c.fill() })
    c.fillStyle = T.muted; c.font = `500 18px ${font}`; c.textAlign = 'right'; c.fillText(`${total} ${cal ? 'contributions' : 'public events'}`, 1140, 620); c.textAlign = 'left'
  }, [p, theme, img])

  const download = () => ref.current?.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `pulse-${p.user.login}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000) }, 'image/png')
  const copy = async () => { try { await navigator.clipboard.writeText(location.href.split('?')[0]); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* clipboard blocked */ } }
  const btn = 'inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
  return (
    <>
      <PageHeader title="Share card" subtitle="A 1200 x 630 image, the size LinkedIn and X show for link previews. Drawn in your browser, never uploaded." action={
        <div className="flex flex-wrap gap-2">
          <button onClick={copy} className={btn}>{copied ? <CheckIcon width={16} height={16} /> : <LinkIcon width={16} height={16} />}{copied ? 'Link copied' : 'Copy link'}</button>
          <button onClick={download} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"><DownloadIcon width={16} height={16} />Download PNG</button>
        </div>} />
      <div role="group" aria-label="Card theme" className="mb-4 inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
        {(Object.keys(THEMES) as K[]).map((k) => <button key={k} onClick={() => setTheme(k)} aria-pressed={theme === k} className={`rounded-md px-4 py-1.5 text-sm font-medium capitalize ${theme === k ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}>{k}</button>)}
      </div>
      <Panel className="!p-2 sm:!p-3"><canvas ref={ref} width={1200} height={630} className="h-auto w-full rounded-xl" role="img" aria-label={`Share card for ${p.user.login}`} /></Panel>
    </>
  )
}
