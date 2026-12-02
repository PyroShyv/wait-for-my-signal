# Meu Cantinho

Seu espaço. Seu mundo. Seu jeito. Vite + React + Supabase (Auth, Postgres, Storage, RLS).

## Como rodar

1. Crie um projeto em [supabase.com](https://supabase.com).
2. No **SQL Editor**, rode o arquivo `supabase/schema.sql` (tabelas, RLS, bucket privado e função de exclusão de conta).
3. Em **Authentication > Providers > Email**, desligue "Confirm email" (para o cadastro entrar direto em desenvolvimento).
   Em **Authentication > URL Configuration**, adicione `http://localhost:5173/redefinir` em Redirect URLs (recuperação de senha).
4. Copie `.env.example` para `.env` e preencha URL, chave `anon` e `service_role` (a `service_role` é só para os scripts; nunca vai ao navegador).
5. ```
   npm install
   npm run seed        # cria o usuário de teste + dados de exemplo
   npm run test:rls    # prova o isolamento entre contas
   npm run dev
   ```

## Usuário de teste

- e-mail: `email@email.com`
- senha: `Email@2026`

## Telas

Login · Cadastro · Recuperar/Redefinir senha · Início (widgets arrastáveis, redimensionáveis, salvos no banco) ·
Diário (autosave, fotos, favoritas, busca) · Tarefas · Metas · Minhas Fotos (álbuns) · Hábitos (sequência de dias) ·
Favoritos · Personalização (8 temas, cores, fontes, papel de parede, formato dos cartões) · Configurações (perfil, senha, exclusão de conta).
