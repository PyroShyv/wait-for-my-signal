import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { signedUrl } from '../lib/storage'
import { useAuth } from './AuthContext'

export const THEMES = {
  vintage:     { label: 'Vintage',            bg: '#F5EFE6', card: '#FFFBF5', text: '#4A382E', muted: '#806653', primary: '#C99A94', secondary: '#E6D5C3', head: 'Playfair Display' },
  coquette:    { label: 'Coquette',           bg: '#FFF1F4', card: '#FFFFFF', text: '#5B3A44', muted: '#9A6B78', primary: '#E8A0B4', secondary: '#F8D7E0', head: 'Cormorant Garamond' },
  clean:       { label: 'Clean',              bg: '#F6F7F9', card: '#FFFFFF', text: '#222831', muted: '#6B7280', primary: '#5B8DEF', secondary: '#E3EAF8', head: 'DM Serif Display' },
  dark:        { label: 'Dark Academia',      bg: '#231C17', card: '#2E251F', text: '#EADFCB', muted: '#B09A7C', primary: '#A67B5B', secondary: '#3B3028', head: 'Cormorant Garamond' },
  cottagecore: { label: 'Cottagecore',        bg: '#EEF0E2', card: '#FAFBF3', text: '#3F4A2E', muted: '#6F7C55', primary: '#8FA06A', secondary: '#DCE3C6', head: 'Lora' },
  minimalista: { label: 'Minimalista',        bg: '#FAFAFA', card: '#FFFFFF', text: '#161616', muted: '#767676', primary: '#222222', secondary: '#EDEDED', head: 'Inter' },
  pinterest:   { label: 'Pinterest Aesthetic', bg: '#F3E9E2', card: '#FFFDFB', text: '#4A382E', muted: '#806653', primary: '#D4756B', secondary: '#EBD6CB', head: 'Playfair Display' },
  soft:        { label: 'Soft',               bg: '#EEF2FB', card: '#FFFFFF', text: '#45506B', muted: '#7C88A6', primary: '#9DB4E8', secondary: '#DDE6F8', head: 'Quicksand' },
}
export const HEAD_FONTS = ['Playfair Display', 'Cormorant Garamond', 'DM Serif Display', 'Lora', 'Quicksand', 'Caveat', 'Inter']
export const BODY_FONTS = ['Inter', 'Nunito', 'Quicksand', 'Lora']
export const RADII = { square: '6px', soft: '18px', round: '30px' }

export const DEFAULT_LAYOUT = {
  widgets: [
    { id: 'w1', type: 'weather', size: 'sm' },
    { id: 'w2', type: 'tasks', size: 'sm' },
    { id: 'w3', type: 'goals', size: 'sm' },
    { id: 'w4', type: 'music', size: 'sm' },
    { id: 'w5', type: 'memories', size: 'md' },
    { id: 'w6', type: 'quote', size: 'sm' },
    { id: 'w7', type: 'personalize', size: 'sm' },
  ],
  cardStyle: 'soft',
  fontScale: 1,
  bodyFont: 'Inter',
}

const Ctx = createContext(null)
export const useCustomization = () => useContext(Ctx)

const readable = (hex) => {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || '')
  if (!m) return '#fff'
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16))
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? '#2b1f18' : '#ffffff'
}

export function CustomizationProvider({ children }) {
  const { user } = useAuth()
  const [cfg, setCfg] = useState(null)
  const [status, setStatus] = useState('idle') // idle | saving | saved | error
  const ref = useRef(null)
  const timer = useRef(null)

  useEffect(() => {
    if (!user) { setCfg(null); return }
    let alive = true
    ;(async () => {
      const { data } = await supabase.from('user_customization').select('*').eq('user_id', user.id).maybeSingle()
      if (!alive) return
      const base = data || { theme: 'vintage', background_url: null, primary_color: null, secondary_color: null, font_family: null, layout_config: {} }
      const merged = { ...base, layout_config: { ...DEFAULT_LAYOUT, ...(base.layout_config || {}) } }
      if (!merged.layout_config.widgets?.length && !base.layout_config?.widgets) merged.layout_config.widgets = DEFAULT_LAYOUT.widgets
      ref.current = merged
      setCfg(merged)
    })()
    return () => { alive = false }
  }, [user?.id]) // eslint-disable-line

  // Salvamento automático (debounce) no banco
  const save = useCallback((patch) => {
    const next = { ...ref.current, ...patch }
    if (patch.layout_config) next.layout_config = { ...ref.current.layout_config, ...patch.layout_config }
    ref.current = next
    setCfg(next)
    setStatus('saving')
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      const c = ref.current
      const { error } = await supabase.from('user_customization').upsert({
        user_id: user.id, theme: c.theme, background_url: c.background_url,
        primary_color: c.primary_color, secondary_color: c.secondary_color,
        font_family: c.font_family, layout_config: c.layout_config,
      }, { onConflict: 'user_id' })
      setStatus(error ? 'error' : 'saved')
    }, 600)
  }, [user?.id]) // eslint-disable-line

  // Aplica o tema na página
  useEffect(() => {
    const root = document.documentElement
    if (!cfg) return
    const t = THEMES[cfg.theme] || THEMES.vintage
    const lc = cfg.layout_config
    const primary = cfg.primary_color || t.primary
    const set = (k, v) => root.style.setProperty(k, v)
    set('--bg', t.bg); set('--card', t.card); set('--text', t.text); set('--muted', t.muted)
    set('--primary', primary); set('--on-primary', readable(primary))
    set('--secondary', cfg.secondary_color || t.secondary)
    set('--font-head', `'${cfg.font_family || t.head}', serif`)
    set('--font-body', `'${lc.bodyFont || 'Inter'}', system-ui, sans-serif`)
    set('--radius', RADII[lc.cardStyle] || RADII.soft)
    set('--scale', String(lc.fontScale || 1))
    root.dataset.dark = cfg.theme === 'dark' ? '1' : '0'
  }, [cfg])

  useEffect(() => {
    let alive = true
    if (!cfg?.background_url) { document.documentElement.style.setProperty('--wallpaper', 'none'); document.body.dataset.wall = '0'; return }
    signedUrl(cfg.background_url).then((u) => {
      if (!alive) return
      document.documentElement.style.setProperty('--wallpaper', u ? `url("${u}")` : 'none')
      document.body.dataset.wall = u ? '1' : '0'
    })
    return () => { alive = false }
  }, [cfg?.background_url])

  return <Ctx.Provider value={{ cfg, save, status, ready: Boolean(cfg) }}>{children}</Ctx.Provider>
}
