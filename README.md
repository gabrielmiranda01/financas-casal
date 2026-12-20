# 💚 Finanças do Casal

App web instalável (PWA) de controle financeiro do casal — feito para lançar
um gasto em 5 segundos: abrir, tocar no **+**, valor, categoria, salvar.

## O que tem

- **Dashboard**: saldo do casal, entrou/saiu do mês, gráfico por categoria
- **Lançamento rápido**: categorias com ícone e cor, descrição opcional,
  quem lançou (Gabriel ou Bia)
- **Projeção do mês seguinte**: renda média dos últimos meses − parcelas
  fixas conhecidas − gasto variável médio
- **Instalável no celular** sem loja de aplicativos: abrir o endereço no
  navegador e tocar em "Adicionar à tela inicial"
- **Sincronizado**: com o Supabase ligado, os dois celulares veem o mesmo

## Como rodar

```bash
npm install
npm run dev
```

Sem variáveis de ambiente, o app roda em **modo demonstração**: dados de
exemplo salvos no próprio navegador.

## Ligando o banco (Supabase, plano gratuito)

1. Criar um projeto novo no [Supabase](https://supabase.com) (separado de
   qualquer outro sistema).
2. No **SQL Editor**, colar e rodar o conteúdo de `schema.sql`.
3. Em **Authentication → Sign In / Providers**, desligar o cadastro público.
4. Em **Authentication → Users**, convidar só os dois e-mails do casal.
5. Em **Settings → API**, copiar a URL do projeto e a chave pública (anon).
6. Criar `.env.local` (local) ou cadastrar na Vercel (produção):

```
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-publica
```

A segurança é o **RLS** no banco: sem login, ninguém lê nada. A chave pública
no navegador é esperada e sozinha não abre acesso. A chave secreta nunca vai
para o código.

## Publicando (Vercel, plano gratuito)

1. Subir este repositório para o GitHub.
2. Na [Vercel](https://vercel.com), **Add New → Project** e importar o repo.
3. Cadastrar as duas variáveis de ambiente acima e fazer o deploy.
4. Abrir o endereço no celular dos dois e adicionar à tela inicial.

## Stack

Next.js · React · TypeScript · Tailwind CSS · Supabase (PostgreSQL + Auth + RLS)
