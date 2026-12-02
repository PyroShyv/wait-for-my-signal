import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Pencil, Trash2, Target, ImagePlus, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTable } from '../lib/data'
import { SignedImg, uploadImage, removeFiles } from '../lib/storage'
import { Empty, Field, Loading, Modal, PageHeader, fmtDate, useConfirm, useToast } from '../components/ui'

function GoalForm({ initial, onSave, onClose }) {
  const { user } = useAuth()
  const toast = useToast()
  const [v, setV] = useState({ title: '', description: '', deadline: '', progress: 0, image_url: null, ...initial })
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    if (!v.title.trim()) return toast('Dê um título para a meta.', 'error')
    setBusy(true)
    try {
      let image_url = v.image_url
      if (file) {
        image_url = await uploadImage(user.id, file, 'metas')
        if (initial.image_url) removeFiles(initial.image_url)
      }
      const progress = Math.min(100, Math.max(0, Number(v.progress) || 0))
      const ok = await onSave({
        title: v.title.trim(), description: v.description?.trim() || null, deadline: v.deadline || null,
        progress, image_url, completed: progress === 100,
      })
      if (ok) onClose()
    } catch (x) { toast(x.message, 'error') }
    setBusy(false)
  }
  return (
    <form onSubmit={submit} className="stack">
      <Field label="Título"><input className="input" autoFocus maxLength={140} value={v.title} onChange={set('title')} /></Field>
      <Field label="Descrição"><textarea className="input" rows={3} value={v.description || ''} onChange={set('description')} /></Field>
      <div className="grid2">
        <Field label="Prazo"><input className="input" type="date" value={v.deadline || ''} onChange={set('deadline')} /></Field>
        <Field label={`Progresso: ${v.progress}%`}><input type="range" min="0" max="100" step="1" value={v.progress} onChange={set('progress')} /></Field>
      </div>
      <Field label="Imagem de referência" hint="JPG, PNG, WEBP ou GIF até 5 MB">
        <input className="input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setFile(e.target.files[0] || null)} />
      </Field>
      <div className="row end">
        <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
        <button className="btn primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</button>
      </div>
    </form>
  )
}

export default function Goals() {
  const { rows, loading, add, update, remove } = useTable('goals')
  const confirm = useConfirm()
  const [sp, setSp] = useSearchParams()
  const [edit, setEdit] = useState(sp.get('novo') ? {} : null)
  const [tab, setTab] = useState('andamento')
  const close = () => { setEdit(null); if (sp.get('novo')) setSp({}, { replace: true }) }
  const list = rows.filter((g) => (tab === 'andamento' ? !g.completed : g.completed))

  const del = async (g) => {
    if (await confirm(`Excluir a meta “${g.title}”?`)) { await removeFiles(g.image_url); remove(g.id) }
  }
  const toggle = (g) => update(g.id, { completed: !g.completed, progress: !g.completed ? 100 : Math.min(g.progress, 99) })

  return (
    <>
      <PageHeader title="Metas e sonhos" subtitle="Acompanhe o que importa pra você.">
        <button className="btn primary" onClick={() => setEdit({})}><Plus size={16} /> Nova meta</button>
      </PageHeader>
      <div className="row gap">
        <button className={`chip btn-chip ${tab === 'andamento' ? 'on' : ''}`} onClick={() => setTab('andamento')}>Em andamento</button>
        <button className={`chip btn-chip ${tab === 'concluidas' ? 'on' : ''}`} onClick={() => setTab('concluidas')}>Concluídas</button>
      </div>
      {loading ? <Loading /> : list.length === 0 ? (
        <Empty icon={<Target />} text={tab === 'andamento' ? 'Sem metas em andamento. Sonhe alto ✨' : 'Nenhuma meta concluída ainda.'} />
      ) : (
        <div className="cards">
          {list.map((g) => (
            <article key={g.id} className="card goal">
              {g.image_url && <SignedImg path={g.image_url} className="goal-img" />}
              <div className="entry-body">
                <h3>{g.title}</h3>
                {g.description && <p className="muted clamp">{g.description}</p>}
                <div className="progress-row"><div className="bar"><i style={{ width: `${g.progress}%` }} /></div><b>{g.progress}%</b></div>
                <input type="range" min="0" max="100" value={g.progress} aria-label="Progresso"
                  onChange={(e) => update(g.id, { progress: Number(e.target.value), completed: Number(e.target.value) === 100 })} />
                <div className="row between">
                  <small className="muted">{g.deadline ? `Prazo: ${fmtDate(g.deadline)}` : 'Sem prazo'}</small>
                  <span className="row">
                    <button className="icon-btn" onClick={() => toggle(g)} aria-label={g.completed ? 'Reabrir' : 'Concluir'} title={g.completed ? 'Reabrir' : 'Concluir'}><CheckCircle2 size={17} /></button>
                    <button className="icon-btn" onClick={() => setEdit(g)} aria-label="Editar"><Pencil size={16} /></button>
                    <button className="icon-btn" onClick={() => del(g)} aria-label="Excluir"><Trash2 size={16} /></button>
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {edit && <Modal title={edit.id ? 'Editar meta' : 'Nova meta'} onClose={close}>
        <GoalForm initial={edit} onClose={close} onSave={(vals) => (edit.id ? update(edit.id, vals) : add(vals))} />
      </Modal>}
    </>
  )
}
