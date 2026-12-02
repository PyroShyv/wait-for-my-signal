import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, FolderPlus, Trash2, Image as ImageIcon, Pencil } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTable, today } from '../lib/data'
import { SignedImg, uploadImage, removeFiles } from '../lib/storage'
import { Empty, Field, Loading, Modal, PageHeader, fmtDate, useConfirm, useToast } from '../components/ui'

function MemoryForm({ initial, albums, defaultAlbum, onSave, onClose }) {
  const { user } = useAuth()
  const toast = useToast()
  const [v, setV] = useState({ title: '', description: '', memory_date: today(), album_id: defaultAlbum || '', ...initial })
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    if (!v.title.trim()) return toast('Dê um título para a lembrança.', 'error')
    if (!initial.id && !file) return toast('Escolha uma foto.', 'error')
    setBusy(true)
    try {
      let image_url = initial.image_url
      if (file) { image_url = await uploadImage(user.id, file, 'lembrancas'); if (initial.image_url) removeFiles(initial.image_url) }
      const ok = await onSave({
        title: v.title.trim(), description: v.description?.trim() || null,
        memory_date: v.memory_date || today(), album_id: v.album_id || null, image_url,
      })
      if (ok) onClose()
    } catch (x) { toast(x.message, 'error') }
    setBusy(false)
  }
  return (
    <form onSubmit={submit} className="stack">
      <Field label={initial.id ? 'Trocar foto (opcional)' : 'Foto'} hint="JPG, PNG, WEBP ou GIF até 5 MB">
        <input className="input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setFile(e.target.files[0] || null)} />
      </Field>
      <Field label="Título"><input className="input" maxLength={140} value={v.title} onChange={set('title')} /></Field>
      <Field label="Descrição"><textarea className="input" rows={3} value={v.description || ''} onChange={set('description')} /></Field>
      <div className="grid2">
        <Field label="Data"><input className="input" type="date" value={v.memory_date} onChange={set('memory_date')} /></Field>
        <Field label="Álbum">
          <select className="input" value={v.album_id || ''} onChange={set('album_id')}>
            <option value="">Sem álbum</option>{albums.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
        </Field>
      </div>
      <div className="row end">
        <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
        <button className="btn primary" disabled={busy}>{busy ? 'Enviando…' : 'Salvar'}</button>
      </div>
    </form>
  )
}

function AlbumForm({ initial, onSave, onClose }) {
  const toast = useToast()
  const [v, setV] = useState({ title: '', description: '', ...initial })
  return (
    <form className="stack" onSubmit={async (e) => {
      e.preventDefault()
      if (!v.title.trim()) return toast('Dê um nome ao álbum.', 'error')
      if (await onSave({ title: v.title.trim(), description: v.description?.trim() || null })) onClose()
    }}>
      <Field label="Nome"><input className="input" autoFocus maxLength={80} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} /></Field>
      <Field label="Descrição"><textarea className="input" rows={2} value={v.description || ''} onChange={(e) => setV({ ...v, description: e.target.value })} /></Field>
      <div className="row end"><button type="button" className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn primary">Salvar</button></div>
    </form>
  )
}

export default function Photos() {
  const mem = useTable('memories', { order: 'memory_date', asc: false })
  const alb = useTable('albums', { order: 'created_at', asc: true })
  const confirm = useConfirm()
  const [sp, setSp] = useSearchParams()
  const [album, setAlbum] = useState('') // '' = todas
  const [edit, setEdit] = useState(sp.get('novo') ? {} : null)
  const [albumEdit, setAlbumEdit] = useState(null)
  const [view, setView] = useState(null)
  const close = () => { setEdit(null); if (sp.get('novo')) setSp({}, { replace: true }) }
  const current = alb.rows.find((a) => a.id === album)
  const list = mem.rows.filter((m) => !album || m.album_id === album)

  const delMemory = async (m) => {
    if (await confirm(`Excluir a lembrança “${m.title}”?`)) { await removeFiles(m.image_url); await mem.remove(m.id); setView(null) }
  }
  const delAlbum = async (a) => {
    if (await confirm(`Excluir o álbum “${a.title}”? As fotos continuam em “Todas”.`)) {
      await alb.remove(a.id); setAlbum(''); mem.reload()
    }
  }

  return (
    <>
      <PageHeader title="Minhas fotos" subtitle="Lembranças que valem guardar.">
        <button className="btn ghost" onClick={() => setAlbumEdit({})}><FolderPlus size={16} /> Novo álbum</button>
        <button className="btn primary" onClick={() => setEdit({})}><Plus size={16} /> Adicionar foto</button>
      </PageHeader>
      <div className="row wrap gap">
        <button className={`chip btn-chip ${!album ? 'on' : ''}`} onClick={() => setAlbum('')}>Todas</button>
        {alb.rows.map((a) => <button key={a.id} className={`chip btn-chip ${album === a.id ? 'on' : ''}`} onClick={() => setAlbum(a.id)}>{a.title}</button>)}
      </div>
      {current && (
        <div className="row between album-bar">
          <span className="muted">{current.description || 'Álbum sem descrição'}</span>
          <span className="row">
            <button className="icon-btn" onClick={() => setAlbumEdit(current)} aria-label="Editar álbum"><Pencil size={16} /></button>
            <button className="icon-btn" onClick={() => delAlbum(current)} aria-label="Excluir álbum"><Trash2 size={16} /></button>
          </span>
        </div>
      )}
      {mem.loading ? <Loading /> : list.length === 0 ? (
        <Empty icon={<ImageIcon />} text="Nenhuma foto aqui ainda. Adicione sua primeira lembrança ♡" />
      ) : (
        <div className="masonry">
          {list.map((m) => (
            <figure key={m.id} className="polaroid" onClick={() => setView(m)}>
              <SignedImg path={m.image_url} alt={m.title} />
              <figcaption><b>{m.title}</b><small className="muted">{fmtDate(m.memory_date)}</small></figcaption>
            </figure>
          ))}
        </div>
      )}

      {view && (
        <Modal title={view.title} onClose={() => setView(null)} wide>
          <SignedImg path={view.image_url} alt={view.title} className="lightbox" />
          <p className="muted">{fmtDate(view.memory_date)}{view.album_id && ` · ${alb.rows.find((a) => a.id === view.album_id)?.title || ''}`}</p>
          {view.description && <p>{view.description}</p>}
          <div className="row end">
            {view.album_id && <button className="btn ghost" onClick={async () => { await alb.update(view.album_id, { cover_url: view.image_url }) }}>Usar como capa</button>}
            <button className="btn ghost" onClick={() => { setEdit(view); setView(null) }}><Pencil size={15} /> Editar</button>
            <button className="btn danger" onClick={() => delMemory(view)}><Trash2 size={15} /> Excluir</button>
          </div>
        </Modal>
      )}
      {edit && <Modal title={edit.id ? 'Editar lembrança' : 'Nova lembrança'} onClose={close}>
        <MemoryForm initial={edit} albums={alb.rows} defaultAlbum={album} onClose={close}
          onSave={(vals) => (edit.id ? mem.update(edit.id, vals) : mem.add(vals))} />
      </Modal>}
      {albumEdit && <Modal title={albumEdit.id ? 'Editar álbum' : 'Novo álbum'} onClose={() => setAlbumEdit(null)}>
        <AlbumForm initial={albumEdit} onClose={() => setAlbumEdit(null)}
          onSave={(vals) => (albumEdit.id ? alb.update(albumEdit.id, vals) : alb.add(vals))} />
      </Modal>}
    </>
  )
}
