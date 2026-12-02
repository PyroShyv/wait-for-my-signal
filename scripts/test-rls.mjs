// Prova o isolamento entre contas (RLS). Cria um 2º usuário temporário e o apaga ao final.
// Uso: npm run test:rls   (rode antes: npm run seed)
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const anon = process.env.VITE_SUPABASE_ANON_KEY
const svc = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !anon || !svc) { console.error('Faltam variáveis no .env'); process.exit(1) }
const opts = { auth: { persistSession: false, autoRefreshToken: false } }
const admin = createClient(url, svc, opts)
let failed = 0
const check = (name, ok) => { console.log(`${ok ? '✔' : '✘'} ${name}`); if (!ok) failed++ }

const login = async (email, password) => {
  const c = createClient(url, anon, opts)
  const { data, error } = await c.auth.signInWithPassword({ email, password })
  if (error) throw new Error(`login ${email}: ${error.message}`)
  return { c, id: data.user.id }
}

const other = `rls-${Date.now()}@teste.local`
const { data: created, error: ce } = await admin.auth.admin.createUser({
  email: other, password: 'Teste@12345', email_confirm: true,
})
if (ce) throw ce
try {
  const A = await login('email@email.com', 'Email@2026')
  const B = await login(other, 'Teste@12345')

  const { data: mine, error: e1 } = await A.c.from('tasks').insert({ user_id: A.id, title: 'segredo da A' }).select().single()
  check('A cria a própria tarefa', !e1 && mine)

  const { data: seen } = await B.c.from('tasks').select('*').eq('id', mine.id)
  check('B NÃO enxerga a tarefa de A', seen.length === 0)

  const { data: upd } = await B.c.from('tasks').update({ title: 'hackeado' }).eq('id', mine.id).select()
  check('B NÃO consegue alterar a tarefa de A', upd.length === 0)

  const { data: del } = await B.c.from('tasks').delete().eq('id', mine.id).select()
  check('B NÃO consegue excluir a tarefa de A', del.length === 0)

  const { error: spoof } = await B.c.from('tasks').insert({ user_id: A.id, title: 'forjada' })
  check('B NÃO consegue inserir em nome de A', !!spoof)

  const { data: prof } = await B.c.from('profiles').select('user_id')
  check('B só vê o próprio perfil', prof.length === 1 && prof[0].user_id === B.id)

  const { data: ab } = await A.c.from('albums').insert({ user_id: A.id, title: 'álbum da A' }).select().single()
  const { error: crossAlbum } = await B.c.from('memories').insert({
    user_id: B.id, title: 'x', image_url: 'x', album_id: ab.id,
  })
  check('B NÃO consegue ligar memória a álbum de A', !!crossAlbum)

  const f = new Blob(['x'], { type: 'image/png' })
  const { error: up1 } = await A.c.storage.from('cantinho').upload(`${A.id}/teste.png`, f)
  check('A envia arquivo na própria pasta', !up1)
  const { error: up2 } = await B.c.storage.from('cantinho').upload(`${A.id}/invasao.png`, f)
  check('B NÃO envia arquivo na pasta de A', !!up2)
  const { data: dl } = await B.c.storage.from('cantinho').createSignedUrl(`${A.id}/teste.png`, 60)
  check('B NÃO gera link do arquivo de A', !dl)

  await A.c.storage.from('cantinho').remove([`${A.id}/teste.png`])
  await A.c.from('albums').delete().eq('id', ab.id)
  await A.c.from('tasks').delete().eq('id', mine.id)
} finally {
  await admin.auth.admin.deleteUser(created.user.id)
}
console.log(failed ? `\n${failed} verificação(ões) FALHARAM` : '\nRLS ok: isolamento entre contas confirmado.')
process.exit(failed ? 1 : 0)
