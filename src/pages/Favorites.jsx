import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Pencil, Trash2, Heart, ExternalLink } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTable } from '../lib/data'
import { SignedImg, uploadImage, removeFiles } from '../lib/storage'
import { Empty, Field, Loading, Modal, PageHeader, useConfirm, useToast } from '../components/ui'

export const FAV_TYPES = { frase: 'Frase', imagem: 'Imagem', link: 'Link', inspiracao: 'Inspiração', ideia: 'Ideia', referencia: 'Referência visual' }

const safeUrl = (s) => { try { const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); return ['http:', 'https:'].includes(u.protocol) ? u.href : null } catch { return null } }

function FavForm({ initial, onSave, onClose }) {
  const { user } = useAuth()
  const toast = useToast()
  const [v, setV] = useState({ type: 'frase', title: '', content: '', image_url: null, ...initial })
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    if (!v.title.trim()) return toast('Dê um título.', 'error')
    if (v.type === 'link' && v.content && !safeUrl(v.content)) return toast('Informe um link válido.', 'error')
    setBusy(true)
    try {
      let image_url = v.image_url
      if (file) { image_url = await uploadImage(user.id, file, 'favoritos'); if (initial.image_url) removeFiles(initial.image_url) }
      if (await onSave({ type: v.type, title: v.title.trim(), content: v.content?.trim() || null, image_url })) onClose()
    } catch (x) { toast(x.message, 'error') }
    setBusy(false)
  }
  return (
    <form onSubmit={submit} className="stack">
      <Field label="Tipo"><select className="input" value={v.type} onChange={set('type')}>{Object.entries(FAV_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
      <Field label="Título"><input className="input" autoFocus maxLength={140} value={v.title} onChange={set('title')} /></Field>
      <Field label={v.type === 'link' ? 'Endereço (URL)' : 'Conteúdo'}><textarea className="input" rows={v.type === 'link' ? 1 : 4} value={v.content || ''} onChange={set('content')} /></Field>
      <Field label="Imagem (opcional)"><input className="input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setFile(e.target.files[0] || null)} /></Field>
      <div className="row end"><button type="button" className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</button></div>
    </form>
  )
}

export default function Favorites() {
  const { rows, loading, add, update, remove } = useTable('favorites')
  const confirm = useConfirm()
  const [sp, setSp] = useSearchParams()
  const [edit, setEdit] = useState(sp.get('novo') ? {} : null)
  const [type, setType] = useState('')
  const close = () => { setEdit(null); if (sp.get('novo')) setSp({}, { replace: true }) }
  const list = rows.filter((f) => !type || f.type === type)
  const del = async (f) => { if (await confirm(`Excluir “${f.title}” dos favoritos?`)) { await removeFiles(f.image_url); remove(f.id) } }

  return (
    <>
      <PageHeader title="Favoritos" subtitle="Frases, links e inspirações para guardar.">
        <button className="btn primary" onClick={() => setEdit({})}><Plus size={16} /> Novo favorito</button>
      </PageHeader>
      <div className="row wrap gap">
        <button className={`chip btn-chip ${!type ? 'on' : ''}`} onClick={() => setType('')}>Todos</button>
        {Object.entries(FAV_TYPES).map(([k, l]) => <button key={k} className={`chip btn-chip ${type === k ? 'on' : ''}`} onClick={() => setType(k)}>{l}</button>)}
      </div>
      {loading ? <Loading /> : list.length === 0 ? <Empty icon={<Heart />} text="Guarde aqui o que te inspira ♡" /> : (
        <div className="masonry">
          {list.map((f) => {
            const href = f.type === 'link' ? safeUrl(f.content || '') : null
            return (
              <article key={f.id} className="card fav-card">
                {f.image_url && <SignedImg path={f.image_url} className="fav-img" />}
                <span className="chip">{FAV_TYPES[f.type]}</span>
                <h3 className={f.type === 'frase' ? 'quote-text' : ''}>{f.title}</h3>
                {f.content && (f.type === 'link' ? null : <p className="muted pre">{f.content}</p>)}
                {href && <a href={href} target="_blank" rel="noopener noreferrer" className="link"><ExternalLink size={14} /> {f.content}</a>}
                <div className="row end">
                  <button className="icon-btn" onClick={() => setEdit(f)} aria-label="Editar"><Pencil size={16} /></button>
                  <button className="icon-btn" onClick={() => del(f)} aria-label="Excluir"><Trash2 size={16} /></button>
                </div>
              </article>
            )
          })}
        </div>
      )}
      {edit && <Modal title={edit.id ? 'Editar favorito' : 'Novo favorito'} onClose={close}>
        <FavForm initial={edit} onClose={close} onSave={(vals) => (edit.id ? update(edit.id, vals) : add(vals))} />
      </Modal>}
    </>
  )
}
