# 🏡 Nosso Cantinho

Um cantinho digital privado para um casal: uma casinha compartilhada com um pet
virtual e um cacto que vocês cuidam juntos.

**Stack:** React + Vite + TypeScript · Supabase (Auth, Postgres, Realtime, Storage) · deploy na Vercel.

> **Status:** Fase 4 (revisão de segurança). Veja o checklist em [`SECURITY.md`](SECURITY.md).

---

## Como a segurança funciona (resumo)

- Só existem **duas contas**, criadas à mão no painel. Não há tela de cadastro e
  o cadastro público fica **desligado** no Supabase.
- O casal nasce de um **script de seed** que liga as duas contas a um único
  `couple`. Um **trigger** impede um terceiro membro.
- **RLS em todas as tabelas.** As políticas usam `private.is_couple_member()`:
  cada pessoa só enxerga dados do próprio casal. Nenhuma política `using (true)`.
- Além do RLS, os privilégios de tabela são mínimos: o papel `anon` (não logado)
  não tem acesso a nada; `authenticated` só pode ler e mudar o próprio apelido.
- O navegador usa **somente a chave pública** (publishable/anon). O app se
  recusa a iniciar se você colar a chave secreta por engano.
- Funções auxiliares ficam no schema `private`, que não é exposto pela API.

---

## Passo a passo do Supabase (faça uma vez)

### 1. Criar o projeto
1. Em [supabase.com](https://supabase.com), crie um projeto novo. Guarde a senha do banco.
2. Em **Project Settings → API**, anote:
   - **Project URL** (ex.: `https://abcd1234.supabase.co`)
   - **Publishable key** (ou a chave `anon` legada). **Não** use a `secret`/`service_role`.

### 2. Desligar o cadastro público ⚠️
**Authentication → Sign In / Providers** (em versões antigas: *Providers → Email*):
- Desative **“Allow new users to sign up”**.
- Mantenha o provedor **Email** ativo (é ele que faz o login com senha).
- Opcional: desative os outros provedores (Google, GitHub etc.) e o login anônimo.

Sem isso, qualquer pessoa com a URL do projeto poderia criar uma conta. Mesmo
que criasse, ela não veria nada (RLS), mas o certo é fechar a porta.

### 3. Criar as duas contas
**Authentication → Users → Add user → Create new user**
- Preencha e-mail e senha de cada um.
- Marque **Auto Confirm User** (assim não precisa de e-mail de confirmação).
- Repita para a segunda pessoa.

### 4. Rodar as migrations
Todo SQL fica versionado em `supabase/migrations/`, em ordem pelo nome:

| Arquivo | O que faz |
|---|---|
| `20261208000100_base_couples_profiles.sql` | tabelas `couples` e `profiles`, schema `private`, `is_couple_member`, trigger de 2 membros, privilégios e RLS |
| `20261209000200_pet_cactus.sql` | pet, cacto e histórico; RPCs do jogo com cooldown; views de leitura; RLS; Realtime |
| `20261209000300_moods_notes.sql` | humor do dia e bilhetinhos; RPCs `set_mood`, `send_note`, `mark_note_read`, `delete_note`; RLS; Realtime |
| `20261210000400_hardening.sql` | reforço: tabelas/funções futuras nascem fechadas; pente-fino de privilégios |
| `20261229000500_pet_tranquilo.sql` | pet mais tranquilo: uma visita por dia basta |
| `20261229000600_push.sql` | notificações de bilhetinho: aparelhos, chave de envio e RPCs |
| `20261229000700_comida_dura_mais.sql` | barriguinha cai mais devagar e 8 h entre refeições |
| `20261229000800_nome_do_cacto.sql` | o cacto pode ter nome (`name_cactus`) |
| `20261229000900_avatares.sql` | avatares desenhados (`set_avatar`) |
| `20261229001000_acordar_pet.sql` | acordar o pet antes da hora (`wake_pet`) |
| `20261230001100_carinhos.sql` | carinhos com animação e aviso (`send_affection`, `mark_affections_seen`) |
| `20261231001200_coracoes.sql` | corações: 20 por ação, por pessoa, por dia (`heart_earnings`, `heart_status`) |
| `20270101001300_loja.sql` | loja: itens e preços, compras e decoração (`buy_item`, `set_decor`) |
| `20270102001400_presentes.sql` | presentes com recado (`send_gift`, `open_gift`, estante `gift_shelf`) |

**Opção A — SQL Editor (mais simples):** abra **SQL Editor → New query**, cole o
conteúdo de cada arquivo **na ordem** e clique em **Run**. Cada arquivo roda uma vez só.

**Opção B — Supabase CLI:**
```bash
npx supabase login
```
```bash
npx supabase link --project-ref SEU-PROJETO
```
```bash
npx supabase db push
```

### 5. Rodar o seed do casal
1. Copie `supabase/seed/seed_couple.example.sql` para `supabase/seed/seed_couple.sql`
   (esse nome está no `.gitignore`, então seus e-mails não vão para o Git).
2. Edite os e-mails, apelidos e o nome da casinha no topo do arquivo.
3. Cole no **SQL Editor** e rode **uma vez**.

O script para sem alterar nada se um e-mail não existir ou se alguma conta já
estiver num casal.

### 6. Conferir o Realtime
A migration da Fase 2 adiciona `pets`, `cacti` e `care_log` à publicação
`supabase_realtime`. Para conferir: **Database → Publications → supabase_realtime**
deve listar `pets`, `cacti`, `care_log`, `moods`, `notes`, `affections`, `heart_earnings`, `heart_purchases`, `room_decor` e `gifts`. O Realtime respeita o RLS: cada pessoa só recebe
eventos do próprio casal.

### 7. Publicar a função das notificações
Em **Edge Functions → Deploy a new function → Via Editor**, dê o nome
`avisar-bilhete`, cole `supabase/functions/avisar-bilhete/index.ts` e publique.
Deixe a verificação de JWT ligada. Não há segredos para cadastrar: a chave de
envio (VAPID) é criada no primeiro uso e fica no schema `private`.

No iPhone (iOS 16.4+), as notificações só funcionam com o site adicionado à Tela
de Início. Se o endereço do site mudar, atualize `SITE` no topo da função.

### 8. Conferir a segurança
Veja o checklist completo em [`SECURITY.md`](SECURITY.md). Em resumo:

- `supabase/tests/teste_intruso.sql`: cole no SQL Editor (depois de criar uma 3ª
  conta de teste). Ele mostra uma tabela com ✅/❌ e não grava nada.
- `node scripts/teste-intruso.mjs`: faz login de verdade com a 3ª conta e tenta
  ler e alterar tudo pela internet.
- Depois, apague a 3ª conta.

Para uma auditoria rápida a qualquer momento, rode `supabase/tests/audit_rls.sql` no SQL Editor. Ele só lê e mostra: tabelas e
se o RLS está ativo, políticas, políticas `using (true)` (deve vir vazio),
privilégios do `anon` (deve vir vazio) e membros por casal (máximo 2).

---

## Rodando localmente

```bash
npm install
```
```bash
cp .env.example .env.local
```
Preencha `.env.local` com a URL e a chave **pública**, depois:
```bash
npm run dev
```
Abra o endereço que o Vite mostrar (normalmente `http://localhost:5173`).

---

## Deploy na Vercel (quando chegar a hora)

1. Importe o repositório na Vercel (framework: Vite).
2. Em **Settings → Environment Variables**, cadastre `VITE_SUPABASE_URL` e
   `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. **Edite o `vercel.json`**: troque as três ocorrências de `SEU-PROJETO` pelo
   ID do seu projeto Supabase. A CSP só permite conexões com esse endereço;
   sem a troca, o login não funciona em produção.
4. No Supabase, em **Authentication → URL Configuration**, coloque a URL da Vercel
   como **Site URL**.

O `vercel.json` define CSP restritiva (sem scripts, fontes ou estilos de
terceiros), `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`,
`Permissions-Policy`, HSTS e `noindex`.

---

## Regras do jogo (todas no servidor)

O navegador só **lê**. Toda ação é uma função RPC no Postgres que confere se
você é do casal, aplica o cooldown e calcula os valores. Nada de UPDATE direto.

**Pet**: escolhido a dois (um sugere espécie e nome, o outro aceita).
Atributos de 0 a 100, sempre "quanto maior, melhor": barriguinha, felicidade e
energia. Eles caem devagar com o tempo (−0,8, −0,8 e −1 por hora), calculados a
partir de timestamps, sem cron. Sem morte: no pior caso o pet fica tristinho.

| Ação | Cooldown | Efeito |
|---|---|---|
| Alimentar | 8 h | barriguinha +60, felicidade +5 (recusa se já está cheio) |
| Brincar | 1 h | felicidade +25, energia −10, barriguinha −5 (recusa se muito cansado) |
| Carinho | 10 min | felicidade +15 (pode até dormindo) |
| Dormir | 6 h | energia +50, dorme 8 h (recusa se sem sono) |
| Acordar | — | encerra a soneca; a energia ganha fica |

**Cacto**: rega ideal entre 2 e 5 dias (≈ a cada 3). Regar antes de 2 dias
deixa ele **encharcado** por 24 h, sem perder o crescimento. Pôr no sol (a cada
12 h) dá bônus de crescimento na próxima rega e seca 12 h do encharcado.
Estágios: brotinho → pequeno (3) → médio (7) → grandão (12 pontos). Grandão +
3 regas certas seguidas = **flor** (e ela fica).

**Humor do dia**: emoji (de uma lista fechada) + frase de até 60 letras. Vale
pelo dia do calendário de quem está vendo; no dia seguinte aparece como "ainda
não contou o humor de hoje".

**Bilhetinhos**: até 280 letras, em 4 cores de papel. Chegam como cartinhas no
chão da casinha; abrir marca como lida (só quem recebeu consegue). Quem
escreveu pode apagar. Freio de 5 bilhetes por minuto. O Realtime avisa novos
bilhetes na hora; um bilhete apagado some do outro lado em até 1 minuto (eventos
de DELETE do Realtime não passam pelo RLS, então o app não depende deles).

**Corações**: a moeda da casa, num cofrinho só do casal. Cada ação que dá certo
rende 20 corações por pessoa, uma vez por dia (vira à meia-noite de Brasília):
alimentar, brincar, carinho, dormir, acordar, regar na hora certa, pôr no sol,
mandar bilhete, ler bilhete, abrir presente, contar o humor e cada um dos 6 carinhos. Regar
demais não rende. Os valores ficam em `private.heart_value`.

**Loja**: decoração da sala, vaso do cacto e roupinhas do pet. A compra sai do
cofrinho do casal e é para sempre; cada lugar mostra um item por vez e trocar é
de graça. Preços em `shop_items`. Para criar um item: uma linha no SQL da loja,
o nome em `src/lib/shop.ts` e o desenho em `components/house/decor.tsx` (ou `pet/PetWear.tsx`).

**Presentes**: 12 mimos pagos com o cofrinho do casal (preços em `gift_prices`), cada um com um recado padrão que a pessoa pode
trocar pelo seu (até 140 letras). Chegam embrulhados na sala, só quem recebeu
abre, e depois ficam na estante e no histórico. Freio de 5 por minuto.

## Estrutura

```
src/
  lib/supabase.ts         cliente Supabase (só chave pública)
  auth/                   contexto de sessão e rota protegida
  pages/                  Login e Home (a casinha)
  components/house/       a sala em SVG (dia/entardecer/noite)
  components/pet/         pet em SVG, painel, adoção a dois
  components/cactus/      cacto em SVG e painel
  components/mood/        escolha do humor do dia
  components/notes/       bilhetinhos e cartinha aberta
  components/gifts/       presentes, embrulho e estante
  components/shop/        loja com a sala para experimentar
  components/hearts/      contador de corações e lista do dia
  components/             abas, botões, avatares, histórico, toast
  hooks/useHome.ts        lê o estado e assina o Realtime
  lib/push.ts             liga/desliga as notificações neste aparelho
  lib/game.ts             tipos e textos (as regras ficam no Postgres)
supabase/
  migrations/             todo o SQL versionado (rodar em ordem)
  functions/              Edge Function que envia as notificações
  seed/                   modelo do seed do casal
  tests/audit_rls.sql     auditoria de RLS (somente leitura)
  tests/teste_intruso.sql prova que uma 3ª conta não acessa nada
scripts/teste-intruso.mjs teste de ponta a ponta do intruso (pela internet)
SECURITY.md               checklist de segurança
vercel.json               headers de segurança + fallback SPA
```

Sem analytics, rastreadores, fontes de CDN ou scripts de terceiros.
