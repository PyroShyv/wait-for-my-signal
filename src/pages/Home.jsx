import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Maximize2, Plus, SlidersHorizontal, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCustomization } from '../context/CustomizationContext'
import { Widget, WIDGET_TYPES } from '../components/Widgets'
import { Modal } from '../components/ui'

const QUOTES = [
  'Que seu dia seja leve e cheio de boas coisas! ♡', 'Um passo de cada vez ainda é caminhar.',
  'Hoje é um bom dia para começar de novo.', 'Cuide de você com carinho.',
  'Pequenos hábitos, grandes mudanças.', 'Você está fazendo o seu melhor, e isso basta.',
]
const SIZES = ['sm', 'md', 'lg']
const SIZE_LABEL = { sm: 'Pequeno', md: 'Médio', lg: 'Grande' }

export default function Home() {
  const { profile } = useAuth()
  const { cfg, save, status } = useCustomization()
  const nav = useNavigate()
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  const [dragId, setDragId] = useState(null)
  const widgets = cfg.layout_config.widgets || []
  const setWidgets = (w) => save({ layout_config: { widgets: w } })

  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'
  const quote = QUOTES[Math.floor(Date.now() / 864e5) % QUOTES.length]
  const first = (profile?.name || '').split(' ')[0]

  const move = (id, dir) => {
    const i = widgets.findIndex((w) => w.id === id), j = i + dir
    if (j < 0 || j >= widgets.length) return
    const n = [...widgets];[n[i], n[j]] = [n[j], n[i]]
    setWidgets(n)
  }
  const drop = (targetId) => {
    if (!dragId || dragId === targetId) return
    const from = widgets.findIndex((w) => w.id === dragId)
    const n = [...widgets]; const [item] = n.splice(from, 1)
    n.splice(n.findIndex((w) => w.id === targetId), 0, item)
    setWidgets(n); setDragId(null)
  }
  const resize = (id) => setWidgets(widgets.map((w) => (w.id === id ? { ...w, size: SIZES[(SIZES.indexOf(w.size) + 1) % 3] } : w)))
  const setData = (id, data) => setWidgets(widgets.map((w) => (w.id === id ? { ...w, data } : w)))
  const addWidget = (type) => { setWidgets([...widgets, { id: crypto.randomUUID(), type, size: type === 'notes' || type === 'calendar' ? 'sm' : 'md' }]); setAdding(false) }

  return (
    <>
      <section className="hero">
        <div>
          <h1 className="hello">{hello}, {first || 'você'}! ♡</h1>
          <p className="script">{quote}</p>
        </div>
        <div className="row wrap gap">
          <button className="btn chip-btn" onClick={() => nav('/diario?novo=1')}><Plus size={15} /> Nova Nota</button>
          <button className="btn chip-btn" onClick={() => nav('/tarefas?novo=1')}><Plus size={15} /> Nova Tarefa</button>
          <button className="btn chip-btn" onClick={() => nav('/metas?novo=1')}><Plus size={15} /> Nova Meta</button>
          <button className="btn chip-btn" onClick={() => nav('/fotos?novo=1')}><Plus size={15} /> Adicionar Foto</button>
        </div>
      </section>

      <div className="row between home-tools">
        <small className="muted">{status === 'saving' ? 'Salvando layout…' : status === 'saved' ? 'Layout salvo ✓' : status === 'error' ? 'Erro ao salvar o layout' : ''}</small>
        <span className="row">
          {editing && <button className="btn ghost sm" onClick={() => setAdding(true)}><Plus size={14} /> Adicionar widget</button>}
          <button className={`btn ${editing ? 'primary' : 'ghost'} sm`} onClick={() => setEditing(!editing)}>
            {editing ? <><Check size={14} /> Concluir</> : <><SlidersHorizontal size={14} /> Editar página</>}
          </button>
        </span>
      </div>

      <div className="widgets">
        {widgets.map((w) => (
          <div key={w.id} className={`card widget ${w.size} ${editing ? 'editing' : ''} ${dragId === w.id ? 'dragging' : ''}`}
            draggable={editing} onDragStart={() => setDragId(w.id)} onDragEnd={() => setDragId(null)}
            onDragOver={(e) => editing && e.preventDefault()} onDrop={() => editing && drop(w.id)}>
            {editing && (
              <div className="w-tools">
                <button className="icon-btn" onClick={() => move(w.id, -1)} aria-label="Mover para trás"><ArrowLeft size={14} /></button>
                <button className="icon-btn" onClick={() => move(w.id, 1)} aria-label="Mover para frente"><ArrowRight size={14} /></button>
                <button className="icon-btn" onClick={() => resize(w.id)} aria-label="Redimensionar" title={`Tamanho: ${SIZE_LABEL[w.size]}`}><Maximize2 size={14} /></button>
                <button className="icon-btn" onClick={() => setWidgets(widgets.filter((x) => x.id !== w.id))} aria-label="Remover widget"><X size={14} /></button>
              </div>
            )}
            <Widget w={w} onData={setData} />
          </div>
        ))}
        {widgets.length === 0 && <div className="card empty">Sua página está vazia. Toque em “Editar página” e adicione widgets.</div>}
      </div>

      {adding && (
        <Modal title="Adicionar widget" onClose={() => setAdding(false)}>
          <div className="pick-grid">
            {Object.entries(WIDGET_TYPES).map(([k, l]) => <button key={k} className="btn ghost" onClick={() => addWidget(k)}>{l}</button>)}
          </div>
        </Modal>
      )}
    </>
  )
}
