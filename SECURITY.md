# 🔒 Checklist de segurança — Nosso Cantinho

Revisão da Fase 4. Legenda:

- ✅ **verificado**: testado por script (banco Postgres local com as mesmas
  migrations, papéis `anon`/`authenticated` e `auth.uid()` simulados) ou no
  navegador com os cabeçalhos de produção.
- 🔲 **confirme no seu Supabase**: configurações do painel, que só você vê.
- ⏳ **fase futura**: ainda não implementado.

---

## 1. Tabelas, RLS e políticas

Todas as tabelas do schema `public` têm RLS **ativo**. Nenhuma política usa
`using (true)`. As políticas de leitura usam `private.is_couple_member(couple_id)`.

| Tabela | RLS | Leitura (authenticated) | Escrita pelo cliente |
|---|---|---|---|
| `couples` | ✅ | só o próprio casal | ❌ nenhuma (só o seed) |
| `profiles` | ✅ | só perfis do próprio casal | só `display_name` do próprio perfil (privilégio de coluna + política) |
| `pets` | ✅ | só o pet do casal | ❌ só via RPC |
| `cacti` | ✅ | só o cacto do casal | ❌ só via RPC |
| `care_log` | ✅ | só o histórico do casal | ❌ só via RPC |
| `moods` | ✅ | só humores do casal | ❌ só via RPC |
| `notes` | ✅ | só bilhetes do casal | ❌ só via RPC |
| `heart_earnings` | ✅ | só os corações do casal | ❌ só via trigger das ações |
| `gifts` | ✅ | só os presentes do casal | ❌ só via RPC |
| `gift_prices` | ✅ | os preços, só para quem tem casal | ❌ só pelo SQL Editor |
| `shop_items` | ✅ | o catálogo, só para quem tem casal | ❌ só pelo SQL Editor |
| `heart_purchases` | ✅ | só as compras do casal | ❌ só via RPC |
| `room_decor` | ✅ | só a decoração do casal | ❌ só via RPC |

| View | Respeita RLS |
|---|---|
| `pet_status` | ✅ `security_invoker = true` |
| `cactus_status` | ✅ `security_invoker = true` |

- ✅ O papel `anon` (sem login) não tem **nenhum** privilégio em tabelas, views ou funções.
- ✅ Funções auxiliares `SECURITY DEFINER` ficam no schema `private` (fora da API),
  com `search_path = ''`.
- ✅ Todas as RPCs públicas são `SECURITY DEFINER` com `search_path = ''`. Começam
  por `private.require_couple()`, que lança "Acesso negado" para quem não é do casal.
- ✅ O cliente nunca escolhe `user_id`/`couple_id`: o servidor usa `auth.uid()`.
- ✅ Trigger impede um 3º membro no casal (inclusive para o admin; travado contra corrida).
- ✅ Tabelas e funções **criadas no futuro** nascem sem acesso para `anon`/`authenticated`
  (migration `…0400_hardening.sql`).
- ✅ Todo o SQL está versionado em `supabase/migrations/`.
- ✅ Notificações: aparelhos e chave de envio ficam em `private.push_subscriptions` e
  `private.push_keys` (fora da API). As RPCs `push_*` são só do `service_role`.
- ✅ O aviso não leva o texto do bilhete, só sai com bilhete novo de verdade e só para
  serviços de push conhecidos.

## 2. Teste do terceiro usuário (intruso)

- ✅ `supabase/tests/teste_intruso.sql`: **40 de 40 verificações bloqueadas**.
  - leitura das 9 tabelas/views = 0 linhas;
  - 10 escritas diretas negadas;
  - 12 RPCs com "Acesso negado";
  - função privada sem efeito;
  - visitante sem login negado;
  - um **controle positivo** confirma que o teste enxerga dados quando deveria.
- ✅ O teste **detecta brechas**: com uma política `using (true)` posta de propósito
  em `notes`, ele marcou ❌ exatamente nessa linha.
- 🔲 Rode `teste_intruso.sql` no **seu** projeto (instruções no topo do arquivo).
- 🔲 Rode `node scripts/teste-intruso.mjs`: login **real** pela internet com a 3ª
  conta. Testa a API, as RPCs, o Storage, o cadastro público e (no Node 22+) o Realtime.
- 🔲 Depois dos testes, **apague a 3ª conta** (Authentication → Users). Devem sobrar
  exatamente 2 usuários.

## 3. Chaves e segredos

- ✅ O código versionado não contém nenhuma chave ou segredo. Busca por JWTs,
  `sb_secret_`, `service_role` e senhas: só aparecem textos de aviso e a trava abaixo.
- ✅ Nenhum `.env` real em nenhum commit, nem nos zips entregues. Só o `.env.example`, vazio.
- ✅ `.gitignore` cobre `.env*` (exceto o exemplo) e o seed preenchido com e-mails.
- ✅ O front-end usa **só** a chave publishable/anon. O app **se recusa a iniciar** se
  receber uma chave `sb_secret_…` ou um JWT com `role = service_role`.
- ✅ Bundle de produção sem source maps.
- ✅ `npm audit`: 0 vulnerabilidades.
- 🔲 Se alguma vez a chave secret/service_role foi colada em algum lugar (chat,
  arquivo, print), **gere outra** em Project Settings → API Keys.

## 4. Site (front-end e cabeçalhos)

- ✅ CSP restritiva testada no navegador com o build de produção: **0 violações**
  no login e na casinha. O site não carrega scripts, estilos ou fontes de terceiros.
- ✅ `X-Frame-Options: DENY` + `frame-ancestors 'none'`: testado; o app **não abre**
  dentro de iframe de outro site.
- ✅ `Referrer-Policy: no-referrer`, `Permissions-Policy` restritiva, HSTS,
  `nosniff`, COOP/CORP, `noindex` (+ `robots.txt`).
- ✅ Nenhum analytics, rastreador ou CDN.
- ✅ Texto de bilhetes e humores é sempre exibido como texto (o React escapa).
  `<script>` aparece literalmente, sem executar.
- ✅ Login com mensagem genérica (não revela se o e-mail existe). Não há tela de cadastro.
- ✅ Rotas protegidas: sem sessão → `/login`. Logout visível.
- 🔲 No deploy: troque `SEU-PROJETO` no `vercel.json` (3 vezes) pelo ID do projeto.

## 5. Configurações do painel do Supabase

- 🔲 **Authentication → Sign In / Providers**: "Allow new users to sign up" **desligado**.
  O script `teste-intruso.mjs` também confere isso.
- 🔲 Só o provedor **Email** ligado. Login anônimo e provedores sociais desligados.
- 🔲 **Senha mínima** de 10 ou mais caracteres, nas opções do provedor Email. Use senhas fortes nas duas contas.
- 🔲 **Advisors → Security Advisor**: rodar e conferir que não há itens "Error".
  - "Leaked password protection" pode aparecer como aviso; é recurso de plano pago, opcional.
- 🔲 **Database → Publications → supabase_realtime**: só `pets`, `cacti`, `care_log`,
  `moods`, `notes`.
- 🔲 (Opcional) **Database → Extensions → `pg_graphql`**: pode desligar. O app não usa
  GraphQL, e desligar reduz a superfície exposta. O RLS já protege de qualquer forma.

## 6. Riscos conhecidos e aceitos

| Item | Por que é aceitável |
|---|---|
| Eventos de **DELETE** do Realtime não passam pelo RLS e trazem só o **id** numérico da linha apagada (ex.: id de um bilhete). | Nenhum conteúdo vaza, e só usuários logados assinam o Realtime. Com o cadastro desligado, só existem vocês dois. O app nem usa esses eventos. |
| A sessão fica no `localStorage` (padrão do SDK). | Um ataque XSS poderia lê-la, mas a CSP proíbe scripts de fora e scripts inline, e o app não renderiza HTML de usuário. |
| O "humor do dia" usa o relógio do aparelho para decidir o que é "hoje". | É só exibição. Regras de jogo (cooldowns, decaimento) usam o relógio do **servidor**. |

## 7. Fase futura: mural de fotos (⏳)

Quando as fotos forem implementadas:

- [ ] Bucket **privado** (`public = false`), por exemplo `fotos`.
- [ ] Caminho obrigatório `couple_id/arquivo`.
- [ ] Políticas em `storage.objects` usando
  `private.is_couple_member(((storage.foldername(name))[1])::uuid)` para select,
  insert e delete.
- [ ] Exibição só por **URL assinada** com validade curta (`createSignedUrl`).
- [ ] Limite de tamanho e de tipo (`image/jpeg`, `image/png`, `image/webp`) no bucket.
- [ ] A CSP já permite `img-src` do domínio do Supabase. Nada a mudar.
- [ ] Rodar de novo `teste_intruso.sql` e `teste-intruso.mjs`, que já listam os buckets.
