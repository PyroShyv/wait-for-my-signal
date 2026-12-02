import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Star, Trash2, Search, BookOpen, ImagePlus, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useTable, today } from '../lib/data'
import { SignedImg, uploadImage, removeFiles } from '../lib/storage'
import { Empty, Field, Loading, Modal, PageHeader, fmtDate, useConfirm, useToast } from '../components/ui'

function Editor({ entry, onClose, onCreate, onChange }) {
  const { user } = useAuth()
  const toast = useToast()
  const [v, setV] = useState({ title: '', content: '', image_urls: [], is_favorite: false, entry_date: today(), ...entry })
  const [id, setId] = useState(entry.id || null)
  const [state, setState] = useState('') // '', 'salvando', 'salvo'
  const [busy, setBusy] = useState(false)
  const first = useRef(true)

  // salvamento automático (só depois que a entrada existe)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (!id || !v.title.trim()) return
    setState('salvando')
    const t = setTimeout(async () => {
      const { error } = await supabase.from('diary_entries').update({
        title: v.title.trim(), content: v.content, image_urls: v.image_urls, is_favorite: v.is_favorite,
      }).eq('id', id)
      if (error) { toast(error.message, 'error'); setState('') } else { setState('salvo'); onChange() }
    }, 900)
    return () => clearTimeout(t)
  }, [v.title, v.content, v.image_urls, v.is_favorite]) // eslint-disable-line

  const create = async () => {
    if (!v.title.trim()) return toast('Dê um título para a entrada.', 'error')
    setBusy(true)
    const row = await onCreate({ title: v.title.trim(), content: v.content, image_urls: v.image_urls, is_favorite: v.is_favorite })
    setBusy(false)
    if (row) { setId(row.id); setState('salvo'); toast('Entrada criada! Daqui em diante salvo sozinho.') }
  }
  const addPhotos = async (files) => {
    try {
      const paths = []
      for (const f of files) paths.push(await uploadImage(user.id, f, 'diario'))
      setV((x) => ({ ...x, image_urls: [...x.image_urls, ...paths] }))
    } catch (e) { toast(e.message, 'error') }
  }
  const dropPhoto = async (p) => { setV((x) => ({ ...x, image_urls: x.image_urls.filter((i) => i !== p) })); removeFiles(p) }

  return (
    <Modal title={id ? 'Editar entrada' : 'Nova entrada'} onClose={onClose} wide>
      <div className="stack">
        <div className="row between">
          <small className="muted">{fmtDate(v.entry_date)} {state && `· ${state === 'salvando' ? 'salvando…' : 'salvo ✓'}`}</small>
          <button type="button" className={`icon-btn ${v.is_favorite ? 'fav' : ''}`} onClick={() => setV({ ...v, is_favorite: !v.is_favorite })} aria-label="Favoritar">
            <Star size={18} fill={v.is_favorite ? 'currentColor' : 'none'} />
          </button>
        </div>
        <Field label="Título"><input className="input" maxLength={140} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} /></Field>
        <Field label="Texto"><textarea className="input diary-text" rows={10} value={v.content} onChange={(e) => setV({ ...v, content: e.target.value })} placeholder="Querido diário…" /></Field>
        <div className="thumbs">
          {v.image_urls.map((p) => (
            <div key={p} className="thumb"><SignedImg path={p} /><button className="thumb-x" onClick={() => dropPhoto(p)} aria-label="Remover foto"><X size={14} /></button></div>
          ))}
          <label className="thumb add"><ImagePlus size={20} /><input type="file" hidden multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => { addPhotos([...e.target.files]); e.target.value = '' }} /></label>
        </div>
        <div className="row end">
          <button className="btn ghost" onClick={onClose}>{id ? 'Fechar' : 'Cancelar'}</button>
          {!id && <button className="btn primary" disabled={busy} onClick={create}>{busy ? 'Salvando…' : 'Salvar entrada'}</button>}
        </div>
      </div>
    </Modal>
  )
}

export default function Diary() {
  const { rows, loading, add, remove, update, reload } = useTable('diary_entries', { order: 'entry_date', asc: false })
  const confirm = useConfirm()
  const [sp, setSp] = useSearchParams()
  const [edit, setEdit] = useState(sp.get('novo') ? {} : null)
  const [q, setQ] = useState('')
  const [asc, setAsc] = useState(false)
  const [onlyFav, setOnlyFav] = useState(false)
  const close = () => { setEdit(null); reload(); if (sp.get('novo')) setSp({}, { replace: true }) }

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    const r = rows.filter((e) => (!onlyFav || e.is_favorite) && (!s || e.title.toLowerCase().includes(s) || e.content.toLowerCase().includes(s)))
    return asc ? [...r].reverse() : r
  }, [rows, q, asc, onlyFav])

  const del = async (e) => {
    if (await confirm(`Excluir a entrada “${e.title}”? Isso não pode ser desfeito.`)) {
      await removeFiles(e.image_urls || [])
      await remove(e.id)
    }
  }

  return (
    <>
      <PageHeader title="Meu diário" subtitle="Seus pensamentos, do seu jeito.">
        <button className="btn primary" onClick={() => setEdit({})}><Plus size={16} /> Nova entrada</button>
      </PageHeader>
      <div className="row wrap gap">
        <div className="input-icon"><Search size={15} /><input className="input" placeholder="Pesquisar no diário…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <button className={`chip btn-chip ${onlyFav ? 'on' : ''}`} onClick={() => setOnlyFav(!onlyFav)}>★ Favoritas</button>
        <button className="chip btn-chip" onClick={() => setAsc(!asc)}>{asc ? 'Mais antigas primeiro' : 'Mais recentes primeiro'}</button>
      </div>
      {loading ? <Loading /> : list.length === 0 ? (
        <Empty icon={<BookOpen />} text={q || onlyFav ? 'Nenhuma entrada encontrada.' : 'Seu diário está em branco. Que tal escrever a primeira página?'} />
      ) : (
        <div className="cards">
          {list.map((e) => (
            <article key={e.id} className="card entry" onClick={() => setEdit(e)}>
              {e.image_urls?.[0] && <SignedImg path={e.image_urls[0]} className="entry-img" />}
              <div className="entry-body">
                <div className="row between"><small className="muted">{fmtDate(e.entry_date)}</small>
                  <span className="row">
                    <button className={`icon-btn ${e.is_favorite ? 'fav' : ''}`} aria-label="Favoritar" onClick={(ev) => { ev.stopPropagation(); update(e.id, { is_favorite: !e.is_favorite }) }}><Star size={16} fill={e.is_favorite ? 'currentColor' : 'none'} /></button>
                    <button className="icon-btn" aria-label="Excluir" onClick={(ev) => { ev.stopPropagation(); del(e) }}><Trash2 size={16} /></button>
                  </span>
                </div>
                <h3>{e.title}</h3>
                <p className="muted clamp">{e.content}</p>
              </div>
            </article>
          ))}
        </div>
      )}
      {edit && <Editor entry={edit} onClose={close} onCreate={add} onChange={() => {}} />}
    </>
  )
}
