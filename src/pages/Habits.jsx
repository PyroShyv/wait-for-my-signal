import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Pencil, Trash2, Flame, Repeat, Check } from 'lucide-react'
import { addDays, iso, today, useHabits } from '../lib/data'
import { Empty, Field, Loading, Modal, PageHeader, useConfirm, useToast } from '../components/ui'

function HabitForm({ initial, onSave, onClose }) {
  const toast = useToast()
  const [v, setV] = useState({ name: '', description: '', ...initial })
  return (
    <form className="stack" onSubmit={async (e) => {
      e.preventDefault()
      if (!v.name.trim()) return toast('Dê um nome ao hábito.', 'error')
      if (await onSave({ name: v.name.trim(), description: v.description?.trim() || null })) onClose()
    }}>
      <Field label="Nome"><input className="input" autoFocus maxLength={80} placeholder="Leitura, hidratação, estudos…" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
      <Field label="Descrição"><textarea className="input" rows={2} value={v.description || ''} onChange={(e) => setV({ ...v, description: e.target.value })} /></Field>
      <div className="row end"><button type="button" className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn primary">Salvar</button></div>
    </form>
  )
}

export default function Habits() {
  const h = useHabits()
  const confirm = useConfirm()
  const [sp, setSp] = useSearchParams()
  const [edit, setEdit] = useState(sp.get('novo') ? {} : null)
  const close = () => { setEdit(null); if (sp.get('novo')) setSp({}, { replace: true }) }
  const days = useMemo(() => Array.from({ length: 21 }, (_, i) => iso(addDays(new Date(), i - 20))), [])
  const t = today()

  const del = async (x) => { if (await confirm(`Excluir o hábito “${x.name}” e todo o histórico dele?`)) h.remove(x.id) }

  return (
    <>
      <PageHeader title="Hábitos" subtitle="Pequenos passos, todos os dias.">
        <button className="btn primary" onClick={() => setEdit({})}><Plus size={16} /> Novo hábito</button>
      </PageHeader>
      {h.loading ? <Loading /> : h.rows.length === 0 ? (
        <Empty icon={<Repeat />} text="Cadastre seu primeiro hábito e acompanhe a sequência de dias." />
      ) : (
        <div className="cards">
          {h.rows.map((x) => {
            const s = h.streak(x.id)
            return (
              <article key={x.id} className="card habit">
                <div className="row between">
                  <div><h3>{x.name}</h3>{x.description && <small className="muted">{x.description}</small>}</div>
                  <span className="row">
                    <button className="icon-btn" onClick={() => setEdit(x)} aria-label="Editar"><Pencil size={16} /></button>
                    <button className="icon-btn" onClick={() => del(x)} aria-label="Excluir"><Trash2 size={16} /></button>
                  </span>
                </div>
                <div className="row between">
                  <span className="streak"><Flame size={18} /> {s} dia{s === 1 ? '' : 's'} seguidos</span>
                  <small className="muted">{h.total(x.id)} no total</small>
                </div>
                <div className="dots" aria-label="Últimos 21 dias">
                  {days.map((d) => (
                    <button key={d} className={`dot ${h.done(x.id, d) ? 'on' : ''} ${d === t ? 'today' : ''}`}
                      title={new Date(d + 'T12:00').toLocaleDateString('pt-BR')} onClick={() => h.toggle(x.id, d)} aria-label={`Marcar ${d}`} />
                  ))}
                </div>
                <button className={`btn ${h.done(x.id, t) ? 'ghost' : 'primary'}`} onClick={() => h.toggle(x.id, t)}>
                  {h.done(x.id, t) ? <><Check size={15} /> Feito hoje</> : 'Marcar hoje'}
                </button>
              </article>
            )
          })}
        </div>
      )}
      {edit && <Modal title={edit.id ? 'Editar hábito' : 'Novo hábito'} onClose={close}>
        <HabitForm initial={edit} onClose={close} onSave={(vals) => (edit.id ? h.update(edit.id, vals) : h.add(vals))} />
      </Modal>}
    </>
  )
}
