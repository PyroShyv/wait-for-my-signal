import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Pencil, Trash2, CheckSquare } from 'lucide-react'
import { useTable, today } from '../lib/data'
import { Empty, Field, Loading, Modal, PageHeader, fmtDate, useConfirm, useToast } from '../components/ui'

export const PRIOS = { alta: 'Alta', media: 'Média', baixa: 'Baixa' }
const RANK = { alta: 0, media: 1, baixa: 2 }
const CATS = ['Casa', 'Estudos', 'Trabalho', 'Saúde', 'Pessoal', 'Outros']

function TaskForm({ initial, onSave, onClose }) {
  const toast = useToast()
  const [v, setV] = useState({ title: '', description: '', category: '', priority: 'media', due_date: '', ...initial })
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!v.title.trim()) return toast('Dê um título para a tarefa.', 'error')
    setBusy(true)
    const ok = await onSave({
      title: v.title.trim(), description: v.description?.trim() || null, category: v.category || null,
      priority: v.priority, due_date: v.due_date || null,
    })
    setBusy(false)
    if (ok) onClose()
  }
  return (
    <form onSubmit={submit} className="stack">
      <Field label="Título"><input className="input" autoFocus maxLength={140} value={v.title} onChange={set('title')} /></Field>
      <Field label="Descrição"><textarea className="input" rows={3} value={v.description || ''} onChange={set('description')} /></Field>
      <div className="grid2">
        <Field label="Categoria">
          <select className="input" value={v.category || ''} onChange={set('category')}>
            <option value="">Sem categoria</option>{CATS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Prioridade">
          <select className="input" value={v.priority} onChange={set('priority')}>
            {Object.entries(PRIOS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Data"><input className="input" type="date" value={v.due_date || ''} onChange={set('due_date')} /></Field>
      <div className="row end">
        <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
        <button className="btn primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</button>
      </div>
    </form>
  )
}

export default function Tasks() {
  const { rows, loading, add, update, remove } = useTable('tasks')
  const confirm = useConfirm()
  const toast = useToast()
  const [sp, setSp] = useSearchParams()
  const [edit, setEdit] = useState(sp.get('novo') ? {} : null)
  const [filter, setFilter] = useState('pendentes')
  const [cat, setCat] = useState('')
  const close = () => { setEdit(null); if (sp.get('novo')) setSp({}, { replace: true }) }

  const list = useMemo(() => rows
    .filter((t) => (filter === 'pendentes' ? !t.completed : filter === 'concluidas' ? t.completed : true))
    .filter((t) => !cat || t.category === cat)
    .sort((a, b) => a.completed - b.completed || RANK[a.priority] - RANK[b.priority] ||
      (a.due_date || '9999').localeCompare(b.due_date || '9999')), [rows, filter, cat])
  const pending = rows.filter((t) => !t.completed).length

  const save = async (values) => (edit?.id ? update(edit.id, values) : add(values))
  const del = async (t) => {
    if (await confirm(`Excluir a tarefa “${t.title}”?`)) { if (await remove(t.id)) toast('Tarefa excluída.') }
  }

  return (
    <>
      <PageHeader title="Tarefas e rotina" subtitle={`${pending} pendente${pending === 1 ? '' : 's'}`}>
        <button className="btn primary" onClick={() => setEdit({})}><Plus size={16} /> Nova tarefa</button>
      </PageHeader>
      <div className="row wrap gap">
        {[['pendentes', 'Pendentes'], ['concluidas', 'Concluídas'], ['todas', 'Todas']].map(([k, l]) => (
          <button key={k} className={`chip btn-chip ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>{l}</button>
        ))}
        <select className="input auto" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Categoria">
          <option value="">Todas as categorias</option>{CATS.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      {loading ? <Loading /> : list.length === 0 ? (
        <Empty icon={<CheckSquare />} text={filter === 'pendentes' ? 'Nenhuma tarefa pendente. Que leveza ♡' : 'Nada por aqui ainda.'} />
      ) : (
        <div className="card list">
          {list.map((t) => (
            <div key={t.id} className={`list-row ${t.completed ? 'done' : ''}`}>
              <input type="checkbox" className="check" checked={t.completed} aria-label="Concluir"
                onChange={() => update(t.id, { completed: !t.completed })} />
              <div className="grow">
                <div className="title">{t.title}</div>
                <div className="meta">
                  {t.category && <span>{t.category}</span>}
                  {t.due_date && <span className={!t.completed && t.due_date < today() ? 'late' : ''}>📅 {fmtDate(t.due_date)}</span>}
                  {t.description && <span>{t.description}</span>}
                </div>
              </div>
              <span className={`prio ${t.priority}`}>{PRIOS[t.priority]}</span>
              <button className="icon-btn" onClick={() => setEdit(t)} aria-label="Editar"><Pencil size={16} /></button>
              <button className="icon-btn" onClick={() => del(t)} aria-label="Excluir"><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
      )}
      {edit && <Modal title={edit.id ? 'Editar tarefa' : 'Nova tarefa'} onClose={close}><TaskForm initial={edit} onSave={save} onClose={close} /></Modal>}
    </>
  )
}
