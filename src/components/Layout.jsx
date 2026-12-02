import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Home, BookOpen, CheckSquare, Target, Image, Repeat, Heart, Palette, Settings, Search, Bell, Menu, X, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { SignedImg } from '../lib/storage'
import { today } from '../lib/data'

const NAV = [
  ['/', 'Início', Home], ['/diario', 'Diário', BookOpen], ['/tarefas', 'Tarefas', CheckSquare],
  ['/metas', 'Metas', Target], ['/fotos', 'Minhas Fotos', Image], ['/habitos', 'Hábitos', Repeat],
  ['/favoritos', 'Favoritos', Heart], ['/personalizar', 'Personalização', Palette], ['/configuracoes', 'Configurações', Settings],
]

function SearchBox() {
  const [q, setQ] = useState('')
  const [res, setRes] = useState([])
  const [open, setOpen] = useState(false)
  const input = useRef()
  const nav = useNavigate()

  useEffect(() => {
    const h = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus() } }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  useEffect(() => {
    const term = q.trim().replace(/[,()%*]/g, ' ')
    if (term.length < 2) { setRes([]); return }
    const t = setTimeout(async () => {
      const s = `%${term}%`
      const [d, k, m, g, f] = await Promise.all([
        supabase.from('diary_entries').select('id,title').or(`title.ilike.${s},content.ilike.${s}`).limit(4),
        supabase.from('tasks').select('id,title').or(`title.ilike.${s},description.ilike.${s}`).limit(4),
        supabase.from('memories').select('id,title').or(`title.ilike.${s},description.ilike.${s}`).limit(4),
        supabase.from('goals').select('id,title').or(`title.ilike.${s},description.ilike.${s}`).limit(4),
        supabase.from('favorites').select('id,title').or(`title.ilike.${s},content.ilike.${s}`).limit(4),
      ])
      const tag = (rows, kind, to) => (rows.data || []).map((r) => ({ key: kind + r.id, kind, title: r.title, to }))
      setRes([...tag(d, 'Diário', '/diario'), ...tag(k, 'Tarefa', '/tarefas'), ...tag(m, 'Lembrança', '/fotos'),
        ...tag(g, 'Meta', '/metas'), ...tag(f, 'Favorito', '/favoritos')])
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  return (
    <div className="search">
      <Search size={16} />
      <input ref={input} value={q} placeholder="Buscar por notas, tarefas, lembranças…"
        onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)} aria-label="Buscar" />
      <kbd>Ctrl K</kbd>
      {open && q.trim().length >= 2 && (
        <div className="dropdown card">
          {res.length === 0 && <div className="muted pad">Nada encontrado.</div>}
          {res.map((r) => (
            <button key={r.key} className="dd-item" onMouseDown={() => { nav(r.to); setQ('') }}>
              <span className="chip">{r.kind}</span> {r.title}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Notifications() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const nav = useNavigate()
  const loc = useLocation()
  useEffect(() => {
    supabase.from('tasks').select('id,title,due_date').eq('completed', false).not('due_date', 'is', null)
      .lte('due_date', today()).order('due_date').limit(8).then(({ data }) => setItems(data || []))
  }, [loc.pathname])
  return (
    <div className="bell-wrap">
      <button className="icon-btn" onClick={() => setOpen(!open)} aria-label="Notificações">
        <Bell size={19} />{items.length > 0 && <span className="badge">{items.length}</span>}
      </button>
      {open && (
        <div className="dropdown card right" onMouseLeave={() => setOpen(false)}>
          <strong className="pad">Para hoje e atrasadas</strong>
          {items.length === 0 && <div className="muted pad">Tudo em dia ♡</div>}
          {items.map((t) => (
            <button key={t.id} className="dd-item" onClick={() => { nav('/tarefas'); setOpen(false) }}>
              {t.title} <small className="muted">{t.due_date < today() ? '· atrasada' : '· hoje'}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Layout() {
  const { profile, signOut } = useAuth()
  const [drawer, setDrawer] = useState(false)
  const loc = useLocation()
  const nav = useNavigate()
  useEffect(() => setDrawer(false), [loc.pathname])
  const initial = useMemo(() => (profile?.name || '?')[0].toUpperCase(), [profile])

  return (
    <div className="app">
      {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}
      <aside className={`sidebar ${drawer ? 'open' : ''}`}>
        <div className="side-logo">
          <span className="bow">🎀</span>
          <div className="brand sm">Meu<br />Cantinho ♡</div>
          <button className="icon-btn only-mobile" onClick={() => setDrawer(false)} aria-label="Fechar menu"><X size={18} /></button>
        </div>
        <nav>
          {NAV.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={17} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="side-promo card">
          <small>Personalize seu espaço!</small>
          <button className="btn primary sm" onClick={() => nav('/personalizar')}><Palette size={14} /> Personalizar</button>
        </div>
        <button className="nav-item logout" onClick={signOut}><LogOut size={17} /> Sair</button>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn only-mobile" onClick={() => setDrawer(true)} aria-label="Abrir menu"><Menu size={20} /></button>
          <SearchBox />
          <div className="row">
            <Notifications />
            <button className="avatar" onClick={() => nav('/configuracoes')} aria-label="Perfil">
              {profile?.avatar_url ? <SignedImg path={profile.avatar_url} alt="" /> : initial}
            </button>
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  )
}
