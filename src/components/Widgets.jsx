import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ImagePlus, Flame, Palette, Plus, Music } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useHabits, useTable, today, iso } from '../lib/data'
import { SignedImg, uploadImage } from '../lib/storage'
import { fmtDate, useToast } from './ui'
import { PRIOS } from '../pages/Tasks'

export const WIDGET_TYPES = {
  weather: 'Data e clima', calendar: 'Calendário', tasks: 'Minhas Tarefas', goals: 'Minhas Metas',
  habits: 'Hábitos', memories: 'Minhas Lembranças', quote: 'Frase favorita', notes: 'Anotações',
  music: 'Música / playlist', sticker: 'Figurinha', personalize: 'Personalização',
}
const Head = ({ title, to, icon }) => (
  <div className="w-head">{icon}<h3>{title}</h3>{to && <Link to={to}>Ver todas →</Link>}</div>
)

const WMO = (c) => (c === 0 ? ['☀️', 'Ensolarado'] : c <= 3 ? ['⛅', 'Parcialmente nublado'] : c <= 48 ? ['🌫️', 'Neblina']
  : c <= 67 ? ['🌧️', 'Chuva'] : c <= 77 ? ['❄️', 'Neve'] : c <= 82 ? ['🌦️', 'Pancadas'] : ['⛈️', 'Tempestade'])

function Weather({ data, onData }) {
  const [w, setW] = useState(null)
  const [err, setErr] = useState('')
  const load = (lat, lon) =>
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`)
      .then((r) => r.json()).then((j) => setW(j.current)).catch(() => setErr('Clima indisponível.'))
  useEffect(() => { if (data?.lat) load(data.lat, data.lon) }, [data?.lat]) // eslint-disable-line
  const enable = () => navigator.geolocation?.getCurrentPosition(
    (p) => onData({ lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }),
    () => setErr('Permissão de localização negada.'))
  const now = new Date()
  const [emoji, label] = w ? WMO(w.weather_code) : ['', '']
  return (
    <div className="w-weather">
      <div className="big-day">{now.getDate()}</div>
      <div>
        <div>{now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</div>
        <small className="muted">{now.toLocaleDateString('pt-BR', { weekday: 'long' })}</small>
      </div>
      <div className="wx">
        {w ? <><span className="emoji">{emoji}</span><b>{Math.round(w.temperature_2m)}°C</b><small className="muted">{label}</small></>
          : <button className="btn ghost sm" onClick={enable}>Ativar clima</button>}
        {err && <small className="late">{err}</small>}
      </div>
    </div>
  )
}

function Calendar() {
  const { rows } = useTable('tasks', { order: 'due_date', asc: true })
  const now = new Date()
  const first = new Date(now.getFullYear(), now.getMonth(), 1)
  const total = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const dues = useMemo(() => new Set(rows.filter((t) => !t.completed && t.due_date).map((t) => t.due_date)), [rows])
  const cells = [...Array(first.getDay()).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)]
  return (
    <div>
      <Head title={now.toLocaleDateString('pt-BR', { month: 'long' })} />
      <div className="cal">
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <b key={i} className="muted">{d}</b>)}
        {cells.map((d, i) => d == null ? <i key={i} /> : (
          <span key={i} className={`${d === now.getDate() ? 'today' : ''} ${dues.has(iso(new Date(now.getFullYear(), now.getMonth(), d))) ? 'has' : ''}`}>{d}</span>
        ))}
      </div>
    </div>
  )
}

function Tasks() {
  const { rows, loading, add, update } = useTable('tasks')
  const [t, setT] = useState('')
  const list = [...rows].sort((a, b) => a.completed - b.completed).slice(0, 6)
  return (
    <div>
      <Head title="Minhas Tarefas" to="/tarefas" />
      {loading ? <small className="muted">Carregando…</small> : list.length === 0 && <small className="muted">Nenhuma tarefa ainda.</small>}
      {list.map((x) => (
        <div key={x.id} className={`w-row ${x.completed ? 'done' : ''}`}>
          <input type="checkbox" className="check" checked={x.completed} onChange={() => update(x.id, { completed: !x.completed })} aria-label="Concluir" />
          <span className="grow">{x.title}</span>
          <span className={`prio ${x.priority}`}>{PRIOS[x.priority]}</span>
        </div>
      ))}
      <form className="w-add" onSubmit={async (e) => { e.preventDefault(); if (t.trim() && await add({ title: t.trim() })) setT('') }}>
        <input className="input" placeholder="Nova tarefa…" maxLength={140} value={t} onChange={(e) => setT(e.target.value)} />
        <button className="icon-btn" aria-label="Adicionar"><Plus size={16} /></button>
      </form>
    </div>
  )
}

function Goals() {
  const { rows } = useTable('goals')
  const list = rows.filter((g) => !g.completed).slice(0, 3)
  return (
    <div>
      <Head title="Minhas Metas" to="/metas" />
      {list.length === 0 && <small className="muted">Nenhuma meta em andamento.</small>}
      {list.map((g) => (
        <div key={g.id} className="w-goal">
          {g.image_url && <SignedImg path={g.image_url} className="w-goal-img" />}
          <div className="grow"><div>{g.title}</div><div className="progress-row"><div className="bar"><i style={{ width: `${g.progress}%` }} /></div><b>{g.progress}%</b></div></div>
        </div>
      ))}
    </div>
  )
}

function Habits() {
  const h = useHabits()
  return (
    <div>
      <Head title="Hábitos de hoje" to="/habitos" />
      {h.rows.length === 0 && <small className="muted">Cadastre um hábito para começar.</small>}
      {h.rows.slice(0, 5).map((x) => (
        <div key={x.id} className="w-row">
          <input type="checkbox" className="check" checked={h.done(x.id, today())} onChange={() => h.toggle(x.id)} aria-label={x.name} />
          <span className="grow">{x.name}</span>
          <span className="streak sm"><Flame size={14} />{h.streak(x.id)}</span>
        </div>
      ))}
    </div>
  )
}

function Memories() {
  const { rows } = useTable('memories', { order: 'memory_date' })
  return (
    <div>
      <Head title="Minhas Lembranças" to="/fotos" />
      {rows.length === 0 ? <small className="muted">Adicione fotos para vê-las aqui.</small> : (
        <div className="w-photos">{rows.slice(0, 4).map((m) => <SignedImg key={m.id} path={m.image_url} alt={m.title} />)}</div>
      )}
    </div>
  )
}

function Quote() {
  const { rows } = useTable('favorites')
  const phrases = rows.filter((f) => f.type === 'frase')
  const day = Math.floor(Date.now() / 864e5)
  const f = phrases.length ? phrases[day % phrases.length] : null
  return (
    <div className="w-quote">
      <span className="qm">“</span>
      <p className="quote-text">{f ? (f.content || f.title) : 'Sonhe, planeje, conquiste. ♡'}</p>
      {!f && <small className="muted">Salve frases em Favoritos para vê-las aqui.</small>}
    </div>
  )
}

function Notes({ data, onData }) {
  const [t, setT] = useState(data?.text || '')
  useEffect(() => {
    if (t === (data?.text || '')) return
    const id = setTimeout(() => onData({ text: t }), 800)
    return () => clearTimeout(id)
  }, [t]) // eslint-disable-line
  return (
    <div className="stack">
      <Head title="Anotações" />
      <textarea className="input notes" rows={6} maxLength={2000} placeholder="Escreva aqui… (salva sozinho)" value={t} onChange={(e) => setT(e.target.value)} />
    </div>
  )
}

function embed(url) {
  try {
    const u = new URL(url)
    if (u.hostname.endsWith('spotify.com')) return `https://open.spotify.com/embed${u.pathname.replace(/^\/intl-[a-z-]+/i, '')}`
    if (u.hostname.includes('youtube.com') && u.searchParams.get('list')) return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(u.searchParams.get('list'))}`
    if (u.hostname.includes('youtube.com') && u.searchParams.get('v')) return `https://www.youtube.com/embed/${encodeURIComponent(u.searchParams.get('v'))}`
    if (u.hostname === 'youtu.be') return `https://www.youtube.com/embed${u.pathname}`
  } catch { /* inválido */ }
  return null
}
function MusicW({ data, onData }) {
  const [url, setUrl] = useState('')
  const toast = useToast()
  const src = data?.url ? embed(data.url) : null
  return (
    <div className="stack">
      <Head title="Minha música" icon={<Music size={16} />} />
      {src ? (
        <>
          <iframe title="Player" src={src} className="player" allow="encrypted-media; autoplay" loading="lazy" />
          <button className="btn ghost sm" onClick={() => onData({ url: '' })}>Trocar playlist</button>
        </>
      ) : (
        <form className="w-add" onSubmit={(e) => { e.preventDefault(); if (!embed(url)) return toast('Cole um link do Spotify ou YouTube.', 'error'); onData({ url }) }}>
          <input className="input" placeholder="Link do Spotify ou YouTube" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button className="btn primary sm">Ok</button>
        </form>
      )}
    </div>
  )
}

function Sticker({ data, onData }) {
  const { user } = useAuth()
  const toast = useToast()
  return (
    <div className="w-sticker">
      {data?.path ? <SignedImg path={data.path} alt="Figurinha" /> : <small className="muted">Envie sua figurinha</small>}
      <label className="btn ghost sm"><ImagePlus size={14} /> {data?.path ? 'Trocar' : 'Escolher'}
        <input hidden type="file" accept="image/png,image/webp,image/gif,image/jpeg" onChange={async (e) => {
          const f = e.target.files[0]; if (!f) return
          try { onData({ path: await uploadImage(user.id, f, 'figurinhas') }) } catch (x) { toast(x.message, 'error') }
        }} />
      </label>
    </div>
  )
}

function Personalize() {
  const nav = useNavigate()
  return (
    <div className="w-personalize">
      <small>Seu Espaço, do seu jeito ♡</small>
      <p className="muted">Troque cores, fontes e temas e deixe seu cantinho com a sua cara.</p>
      <button className="btn primary sm" onClick={() => nav('/personalizar')}><Palette size={14} /> Explorar opções</button>
    </div>
  )
}

export function Widget({ w, onData }) {
  const p = { data: w.data, onData: (d) => onData(w.id, { ...(w.data || {}), ...d }) }
  switch (w.type) {
    case 'weather': return <Weather {...p} />
    case 'calendar': return <Calendar />
    case 'tasks': return <Tasks />
    case 'goals': return <Goals />
    case 'habits': return <Habits />
    case 'memories': return <Memories />
    case 'quote': return <Quote />
    case 'notes': return <Notes {...p} />
    case 'music': return <MusicW {...p} />
    case 'sticker': return <Sticker {...p} />
    case 'personalize': return <Personalize />
    default: return <small className="muted">Widget desconhecido</small>
  }
}
void fmtDate
