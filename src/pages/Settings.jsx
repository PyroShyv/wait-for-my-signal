import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { SignedImg, uploadImage, removeFiles } from '../lib/storage'
import { Field, Modal, PageHeader, useToast } from '../components/ui'

async function listAll(userId, prefix = '') {
  const base = prefix ? `${userId}/${prefix}` : userId
  const { data } = await supabase.storage.from('cantinho').list(base, { limit: 1000 })
  let files = []
  for (const it of data || []) {
    if (it.id) files.push(`${base}/${it.name}`)
    else files = files.concat(await listAll(userId, prefix ? `${prefix}/${it.name}` : it.name))
  }
  return files
}

export default function Settings() {
  const { user, profile, refreshProfile, signOut, updatePassword } = useAuth()
  const toast = useToast()
  const [name, setName] = useState(profile?.name || '')
  const [pw, setPw] = useState({ a: '', b: '' })
  const [del, setDel] = useState(false)
  const [word, setWord] = useState('')
  const [busy, setBusy] = useState(false)

  const saveName = async (e) => {
    e.preventDefault()
    if (name.trim().length < 2) return toast('Informe seu nome.', 'error')
    const { error } = await supabase.from('profiles').update({ name: name.trim() }).eq('user_id', user.id)
    if (error) return toast(error.message, 'error')
    await refreshProfile(); toast('Perfil atualizado.')
  }
  const avatar = async (file) => {
    if (!file) return
    try {
      const path = await uploadImage(user.id, file, 'perfil')
      if (profile?.avatar_url) removeFiles(profile.avatar_url)
      const { error } = await supabase.from('profiles').update({ avatar_url: path }).eq('user_id', user.id)
      if (error) throw error
      await refreshProfile(); toast('Foto de perfil atualizada.')
    } catch (e) { toast(e.message, 'error') }
  }
  const changePw = async (e) => {
    e.preventDefault()
    if (pw.a.length < 8) return toast('A senha precisa ter ao menos 8 caracteres.', 'error')
    if (pw.a !== pw.b) return toast('As senhas não conferem.', 'error')
    const { error } = await updatePassword(pw.a)
    if (error) return toast(error.message, 'error')
    setPw({ a: '', b: '' }); toast('Senha alterada.')
  }
  const deleteAccount = async () => {
    setBusy(true)
    try {
      await removeFiles(await listAll(user.id))
      const { error } = await supabase.rpc('delete_my_account')
      if (error) throw error
      await signOut()
    } catch (e) { toast(`Não foi possível excluir: ${e.message}`, 'error'); setBusy(false) }
  }

  return (
    <>
      <PageHeader title="Configurações" subtitle={user.email} />
      <section className="card pad-lg stack">
        <h3>Perfil</h3>
        <div className="row gap">
          <div className="avatar big">{profile?.avatar_url ? <SignedImg path={profile.avatar_url} alt="" /> : (profile?.name || '?')[0].toUpperCase()}</div>
          <label className="btn ghost">Trocar foto<input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { avatar(e.target.files[0]); e.target.value = '' }} /></label>
        </div>
        <form onSubmit={saveName} className="stack">
          <Field label="Nome"><input className="input" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <div className="row end"><button className="btn primary">Salvar</button></div>
        </form>
      </section>

      <section className="card pad-lg stack">
        <h3>Alterar senha</h3>
        <form onSubmit={changePw} className="stack">
          <div className="grid2">
            <Field label="Nova senha"><input className="input" type="password" autoComplete="new-password" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} /></Field>
            <Field label="Confirmar"><input className="input" type="password" autoComplete="new-password" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} /></Field>
          </div>
          <div className="row end"><button className="btn primary">Alterar senha</button></div>
        </form>
      </section>

      <section className="card pad-lg stack">
        <h3>Sessão e privacidade</h3>
        <div className="row gap wrap">
          <button className="btn ghost" onClick={signOut}><LogOut size={15} /> Sair</button>
          <button className="btn danger" onClick={() => setDel(true)}>Excluir minha conta e dados</button>
        </div>
      </section>

      {del && (
        <Modal title="Excluir conta" onClose={() => !busy && setDel(false)}>
          <p>Isso apaga <b>definitivamente</b> sua conta, diário, tarefas, metas, hábitos, favoritos e todas as fotos. Não há como desfazer.</p>
          <Field label="Digite EXCLUIR para confirmar"><input className="input" value={word} onChange={(e) => setWord(e.target.value)} /></Field>
          <div className="row end">
            <button className="btn ghost" disabled={busy} onClick={() => setDel(false)}>Cancelar</button>
            <button className="btn danger" disabled={busy || word !== 'EXCLUIR'} onClick={deleteAccount}>{busy ? 'Excluindo…' : 'Excluir tudo'}</button>
          </div>
        </Modal>
      )}
    </>
  )
}
