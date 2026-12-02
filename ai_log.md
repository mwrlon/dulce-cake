# ai_log.md — Dulce Cake (IAs: leiam este arquivo primeiro)

Objetivo: dar a qualquer IA o contexto do projeto **sem precisar ler o código todo**. Leia este arquivo, abra só os arquivos da tarefa, e **atualize o log no fim** (seção 14 e regras na seção 15).
Idioma do projeto: **português do Brasil** (textos da interface, mensagens de erro, comentários, commits). Código e nomes técnicos em inglês.

## 1. O que é

Site de encomendas da **Dulce Cake** (confeitaria que vende **bolos de pote**). Pedido do cliente (amigo do usuário): o usuário é o desenvolvedor, a dona / o dono da confeitaria usa o painel.

- **Cliente:** cria conta / entra, vê o cardápio, monta o carrinho, finaliza o pedido (entrega ou retirada, data, pagamento) e acompanha o pedido.
- **Dona / dono (`/painel`):** dashboard (pedidos por dia, Chart.js), "encomendas para fazer" (produção por data), todos os pedidos, cardápio (CRUD de sabores com foto), bairros e taxas, configurações da loja.
- Decisões do cliente: pagamento **na entrega/retirada + Pix manual** (sem cobrança online); **taxa de entrega por bairro**; **um tamanho/preço por sabor**; **antecedência mínima de 2 dias** (configurável).
- Exigências do usuário: Laravel (PHP) + React + TailwindCSS + MySQL; chamadas por **`fetch` nativo (sem axios)**; Chart.js; muito seguro; estética minimalista de confeitaria com a paleta definida (seção 9).

## 2. Estado atual (28/11/2026)

| Parte | Estado |
|---|---|
| Backend Laravel (API, regras, painel) | Escrito e sem erros de sintaxe (`php -l`). |
| Front React | Escrito, compilado (`npm run build` OK) e conferido visualmente com um servidor mock + Playwright (sem erros no console). |
| Testes PHPUnit (33 testes) | Escritos, **nunca executados**: o ambiente da IA não alcançava o Packagist, então `composer install` não rodou. |
| Docker (Dockerfile, compose, Caddyfile, entrypoint) | Escrito; compose validado com `docker compose config`, Dockerfile com hadolint, script com `sh -n`/shellcheck, etapa do React simulada. **Nunca foi feito build nem execução** (sem daemon Docker). |
| Laravel real rodando | **Nunca rodou de ponta a ponta** (sem `vendor/`). A API foi conferida lendo o código-fonte do framework, não executando. |

**Implicação:** o primeiro `composer install`, `php artisan test` e `docker compose up --build` reais podem revelar erros. Se algo falhar, corrija e registre na seção 14.

## 3. Stack (versões do `composer.json` / `package.json`)

- PHP `^8.2.12` (imagem Docker usa a linha PHP 8.2), **Laravel `^12.0`**, `laravel/tinker`. Dev: PHPUnit 11.5, Pint 1.30.4, Faker, Mockery e Pail. Laravel PAO foi removido porque exige PHP 8.3+.
- **MySQL 8.4** (produção); testes usam SQLite em memória (precisa de `pdo_sqlite`).
- **React 19**, `react-router-dom` 7, **Vite 8** + `laravel-vite-plugin` + `@vitejs/plugin-react`, **Tailwind CSS 4** (`@tailwindcss/vite`, tokens em `@theme`), `chart.js` 4, `lucide-react` (ícones), fontes `@fontsource-variable/{fraunces,dm-sans,dancing-script}`.
- **Sem axios**; o cliente HTTP é `resources/js/lib/api.js`. Sem TypeScript. Sem Inertia: é SPA separada que fala com `/api`.
- `.npmrc`: `ignore-scripts=true`, `audit=true`.

## 4. Mapa de arquivos (onde mexer)

```
routes/web.php                      TODAS as rotas (API em /api + fallback da SPA). Sem closures (route:cache).
bootstrap/app.php                   middleware (alias `owner`, SecurityHeaders) e erros JSON em português
app/Http/Controllers/SpaController.php   devolve view('app'); /api/* inexistente => 404 JSON
app/Http/Controllers/Api/*          Auth, Account, Order, Product, Shop (cliente/público)
app/Http/Controllers/Api/Admin/*    Dashboard, Production, Order, Product, Neighborhood, Settings (dono)
app/Http/Requests/ (+ Admin/)       validação (FormRequests)
app/Http/Resources/                 formato JSON: Order, Product, Neighborhood, User
app/Services/OrderService.php       cria o pedido e calcula preços/taxa/total (única fonte de verdade)
app/Support/ShopSettings.php        lê/grava a tabela settings; datas mínima/máxima de entrega
app/Enums/                          OrderStatus (regras de transição), PaymentMethod, PaymentStatus, DeliveryType
app/Models/                         User, Product, Neighborhood, Setting, Order, OrderItem
app/Http/Middleware/                EnsureOwner (403 se não for dono), SecurityHeaders (CSP, HSTS, etc.)
app/Providers/AppServiceProvider.php   rate limiters: api, login, register, orders
config/dulce.php                    limites de negócio, padrões das settings, flag da CSP, dados do dono
config/app.php                      timezone America/Sao_Paulo, locale pt_BR
database/migrations/2026_11_27_*    products, neighborhoods, settings, orders, order_items (+ users com phone/role)
database/seeders/                   OwnerSeeder, NeighborhoodSeeder (5), ProductSeeder (10), DatabaseSeeder
lang/pt_BR/                         validation.php, auth.php
tests/Feature/{Auth,Order,Admin}Test.php, tests/Unit/OrderStatusTest.php, tests/Support/CreatesShopData.php
resources/views/app.blade.php       única view: <div id="root"> + @vite
resources/css/app.css               tema Tailwind (cores/fontes) + classes .btn-* etc.
resources/js/main.jsx, App.jsx      entrada e rotas do React Router (páginas do painel em lazy())
resources/js/lib/                   api.js (fetch), format.js (dinheiro/data/telefone), statuses.js, chartSetup.js
resources/js/context/               Toast, Auth, Shop, Cart (nesta ordem de aninhamento, de fora para dentro)
resources/js/components/            ui.jsx (Button, TextField, Modal, Alert...), ProductCard, JarArt, Logo, Guards, OrderDetailModal, ChartCanvas
resources/js/layouts/               SiteLayout (cliente), AdminLayout (painel)
resources/js/pages/                 Home, Menu, Cart, Auth, Checkout, Order, MyOrders, Account, NotFound + admin/{Dashboard,Production,Orders,Products,Neighborhoods,Settings}Page.jsx
Dockerfile, docker-compose.yml, docker/{Caddyfile,entrypoint.sh,php.ini}, .dockerignore, .env.production.example
DEPLOY.md                           passo a passo (Ubuntu + Docker) em português
README.md                           visão geral, instalação local, segurança
```

Onde mexer para…
- **Nova regra de pedido / preço:** `OrderService` (+ `StoreOrderRequest` se for validação de entrada).
- **Novo status ou transição:** `OrderStatus` (+ `resources/js/lib/statuses.js`, que espelha o fluxo no front).
- **Nova configuração da loja:** `config/dulce.php` (`settings_defaults`), `ShopSettings` (lista `$allowed` e `all()`), `Admin/SettingsRequest`, `admin/SettingsPage.jsx`.
- **Nova rota de API:** `routes/web.php` + controller + Resource + teste em `tests/Feature`.
- **Visual / cores:** `resources/css/app.css` (`@theme`) e `components/ui.jsx`.

## 5. Regras de negócio (fonte de verdade)

**Dinheiro:** sempre **inteiros em centavos** (`*_cents`). No front: `money(cents)` e `parseMoney(texto)` em `lib/format.js`.

**Pedido (`OrderService::place`):**
- O navegador envia só `product_id` + `quantity` (e dados de entrega/pagamento). **Preço, taxa e total nunca vêm do cliente**: são calculados no servidor a partir do banco.
- Falha (422) se: loja fechada (`shop_open=false`, chave de erro `shop`); usuário com ≥ 5 pedidos `pending` (`max_pending_orders_per_user`); algum produto inativo/inexistente (`items`); bairro inativo/inexistente em entrega (`neighborhood_id`); troco (`change_for_cents`) menor que o total.
- Limites (`config/dulce.php`): até 30 itens distintos, até 50 unidades por item, data de entrega entre hoje + `min_lead_days` (padrão 2) e hoje + 90 dias.
- **Entrega** (`delivery`): exige bairro ativo (taxa = `neighborhoods.fee_cents`), rua e número. **Retirada** (`pickup`): sem taxa e sem endereço (o front mostra `pickup_address`).
- Pagamento: `pix`, `cash` (com troco opcional) ou `card` (maquininha na entrega). `payment_status` nasce `unpaid`; **o dono marca como `paid`** no painel.
- Nome e preço de cada item são **copiados** para `order_items` (pedido antigo não muda se o sabor mudar/for removido). O nome do bairro também é copiado.
- Código do pedido: `DC-` + 6 caracteres aleatórios sem I, O, 0, 1 (ex.: `DC-7K3M9Q`), nunca sequencial.
- Telefone: só dígitos, 10 ou 11 (a máscara é do front). E-mail é salvo em minúsculas.

**Status (`OrderStatus`):** `pending → confirmed → preparing → ready → delivered`, mais `cancelled`.
- Só anda para frente; pode ir para `cancelled` de qualquer status não final; `delivered` e `cancelled` são finais (travados).
- **Cliente** só cancela enquanto `pending` (`can_cancel` no JSON; senão 422 "fale com a confeitaria").
- **Dono** muda o status em `PATCH /api/admin/orders/{code}/status` (dentro de transação com `lockForUpdate`).
- "Em aberto" = pending/confirmed/preparing/ready. "Para fazer" = **pending/confirmed/preparing** (`OrderStatus::toMakeValues()`).

**Painel:**
- *Dashboard* (`days` ∈ 7/14/30, padrão 14): uma linha por dia (inclui dias sem pedido) por `created_at`; **cancelados não entram** em pedidos/faturamento; KPIs (hoje, pendentes, para fazer, ticket médio), pedidos por status, 6 sabores mais pedidos.
- *Encomendas / produção* (`days` ∈ 7/14/30/60): pedidos "para fazer" agrupados por `delivery_date`, **incluindo atrasados** (`overdue`), com o total de cada sabor por dia (lista de produção).
- *Pedidos:* filtros `status` (`open` ou um status), `delivery_date` (YYYY-MM-DD), `q` (código, nome ou telefone; `LIKE` com escape), paginação de 15.
- *Cardápio:* `price_cents` entre 50 e 200000; foto opcional (JPG/PNG/WEBP, ≤ 2 MB, ≤ 4000×4000, sem SVG), salva em `storage/app/public/products`; **remover = soft delete** (+ `is_active=false`, apaga a foto).
- *Bairros:* excluir não quebra pedidos antigos (FK vira `null`, o nome já está no pedido).
- *Configurações* (tabela `settings`, chave/valor): `store_name`, `shop_open`, `min_lead_days`, `pickup_address`, `pix_key`, `whatsapp`.

**Pix:** a chave só aparece (`pix_key` no JSON do pedido) para **o dono do pedido**, com método `pix`, `unpaid` e não cancelado. Nunca em `/api/shop`.

## 6. Banco de dados

`users` (+`phone`, `role` = `customer`|`owner`) · `products` (name, description, ingredients, category, `price_cents`, `image_path`, `is_active`, `sort_order`, soft delete) · `neighborhoods` (name único, `fee_cents`, `is_active`) · `settings` (key único, value) · `orders` (code único, `user_id` restrict, dados do cliente e da entrega copiados, `delivery_date`, `payment_method`, `payment_status`, `status`, `subtotal_cents`, `delivery_fee_cents`, `total_cents`, `change_for_cents`, `notes`; índice `[status, delivery_date]`) · `order_items` (order_id cascade, product_id nullOnDelete, `product_name`, `unit_price_cents`, `quantity`, `line_total_cents`). Também as tabelas padrão `sessions`, `cache`, `jobs` (sessão e cache usam o banco).
`Order` usa **`code` como route key** (`/api/orders/DC-XXXXXX`). Enums viram `cast` nos models.
Categorias de exemplo dos sabores: Clássicos, Especiais, Frutados.

## 7. API (todas em `/api`, JSON)

Erros: `{ "message": "...", "errors": { campo: ["..."] } }`; **422** validação, **401** sem login, **403** sem permissão, **404** não encontrado (inclusive pedido de outra pessoa), **419** CSRF/sessão expirada, **429** limite de tentativas. Mensagens em português.

| Método e rota | Quem | O que faz |
|---|---|---|
| `GET /shop` | público | dados da loja, bairros ativos, datas mínima/máxima, limite por item (sem chave Pix) |
| `GET /products` | público | sabores ativos |
| `POST /auth/register` | público (limite 10/h por IP) | cria cliente (**role sempre `customer`**) e já loga; `201 {user}` |
| `POST /auth/login` | público (limite 5/min por e-mail+IP) | `{user}`; erro igual para e-mail inexistente e senha errada |
| `POST /auth/logout` | logado | encerra a sessão |
| `GET /auth/me` | público | `{user}` ou `{user: null}` |
| `PUT /account`, `PUT /account/password` | logado | nome/telefone; troca de senha (exige a atual) |
| `GET /orders`, `GET /orders/{code}` | logado | só os pedidos da própria pessoa |
| `POST /orders` | logado (6/min) | cria pedido (`OrderService`) |
| `POST /orders/{code}/cancel` | logado | só enquanto `pending` |
| `GET /admin/dashboard`, `GET /admin/production` | dono | ver seção 5 |
| `GET /admin/orders`, `GET /admin/orders/{code}` | dono | lista com filtros / detalhe |
| `PATCH /admin/orders/{code}/status`, `PATCH /admin/orders/{code}/payment` | dono | muda status / `payment_status` |
| `GET/POST /admin/products`, `POST /admin/products/{id}`, `DELETE /admin/products/{id}` | dono | CRUD de sabores. **Atualizar é `POST`** (multipart com arquivo) |
| `GET/POST /admin/neighborhoods`, `PUT/DELETE /admin/neighborhoods/{id}` | dono | CRUD de bairros |
| `GET/PUT /admin/settings` | dono | configurações da loja |

Limite geral `throttle:api`: 120/min por usuário ou IP. Rotas `/admin/*` passam por `auth` + `owner` (403 se não for dono).

## 8. Segurança: invariantes que NÃO podem quebrar

1. **Sessão por cookie** (HttpOnly, SameSite=lax, sessão criptografada, `Secure` em produção) + **CSRF** (Laravel grava `XSRF-TOKEN`; `api.js` devolve em `X-XSRF-TOKEN`). **Nenhum token no JavaScript/localStorage.** As rotas de API ficam no grupo `web` de propósito.
2. **`role` não é preenchível em massa** (`User` só aceita name, email, phone, password). O dono só nasce pelo `OwnerSeeder`.
3. **Valores monetários nunca vêm do navegador.** Não adicione campo de preço/total em `StoreOrderRequest`.
4. Cada cliente só acessa os próprios pedidos (outro pedido => **404**, não 403).
5. Painel sempre validado no servidor (`auth` + `owner`); `RequireOwner` no front é só conveniência.
6. Upload: nada de SVG; tipo detectado pelo conteúdo; nome aleatório. O servidor web serve `/storage/*` só como arquivo estático (nunca executa PHP).
7. CSP restrita ao próprio domínio (ligada fora de `APP_ENV=local`; `DULCE_CSP` força): `script-src 'self'`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob:`. **Não carregue scripts/fontes de CDN**; tudo é empacotado pelo Vite. Mais: HSTS (em HTTPS), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
8. Rate limits (seção 7) e mensagens de erro sem vazar detalhes. `APP_DEBUG=false` em produção.
9. React escapa texto; o único HTML injetado é o SVG do cupcake (arquivo do projeto, `resources/js/assets/cupcake.svg`).

## 9. Frontend: como funciona

- **Paleta** (tokens em `resources/css/app.css`): `cream #FAF7F2` (fundo), `vanilla #FFFFFF` (cards), `cocoa #2C221E` (texto), `caramel #7A6A63` (texto secundário), `terracotta #C86D51` (CTA), `strawberry #E8B4B8` (detalhes/foco). Extras: `terracotta-deep #A8513A` (links/contraste), `line`, `blush`, `danger`, `sage`. Fontes: Fraunces (títulos), DM Sans (texto), Dancing Script (logotipo).
- **Rotas** (`App.jsx`): públicas `/`, `/cardapio`, `/carrinho`, `/entrar`, `/cadastro` · logado (`RequireAuth`, volta com `?next=`) `/finalizar`, `/pedido/:code`, `/meus-pedidos`, `/conta` · dono (`RequireOwner`) `/painel`, `/painel/encomendas`, `/pedidos`, `/cardapio`, `/entregas`, `/configuracoes`. Após login, dono vai para `/painel`. `safeNext()` valida o `next` (evita redirecionamento aberto).
- **Estado:** `AuthContext` (`user`, `ready`, `login`, `register`, `logout`, `isOwner`; escuta o evento `auth:expired` disparado por `api.js` em 401), `ShopContext` (carrega `/api/shop` e `/api/products` de uma vez), `CartContext` (carrinho no `localStorage` chave `dulce.cart.v1`, só ids e quantidades; o total exibido é só estimativa, o servidor recalcula), `ToastContext`.
- **`api.js`:** `api.get/post/put/patch/delete/postForm`, `ApiError(message, status, errors)`, helpers `query()`, `fieldError()`, `generalError()`. Erro de rede vira `ApiError` com status 0.
- **Páginas do painel são `lazy()`**; o Chart.js só entra no chunk de `DashboardPage` (registro em `lib/chartSetup.js`, canvas em `ChartCanvas.jsx`).
- **UI:** modais usam `<dialog>` nativo (`Modal`, `ConfirmModal` em `ui.jsx`); cards de produto usam container queries (`@container`, `@xs:`). Sem foto, o sabor mostra um potinho SVG (`JarArt.jsx`) cujas cores seguem o nome do sabor.
- **Datas:** `delivery_date` é string `YYYY-MM-DD`; use `parseISODate`/`formatDate` de `lib/format.js` (evita bug de fuso). Capitalizar datas com `first-letter:uppercase` (não `capitalize`).

## 10. Deploy (Docker) — decisões e armadilhas

Alvo do usuário: **VM Ubuntu**, projeto em **`/var/www/dulcecake`**, domínio **dulcecake.com.br**. Passo a passo humano em `DEPLOY.md`.

- **`app`** = imagem `dunglas/frankenphp:1-php8.2` (Caddy + PHP): serve o site, emite/renova HTTPS (Let's Encrypt), redireciona http→https. **`db`** = `mysql:8.4` (porta não publicada). Portas publicadas: 80, 443/tcp, 443/udp.
- `Dockerfile` em 4 etapas: `assets` (node 22 bookworm: `npm ci` + `npm run build`), `base` (extensões `pdo_mysql opcache zip mbstring`), `vendor` (`composer install --no-dev`, sem scripts), `final` (usuário `appuser` não-root, `setcap` para as portas 80/443; código somente leitura; só `storage/`, `bootstrap/cache`, `/data`, `/config` são graváveis).
- **Ao definir `ENTRYPOINT` no Docker o `CMD` da base é descartado**: por isso o `CMD` está repetido no Dockerfile.
- `docker/entrypoint.sh` (só quando sobe como servidor): valida `APP_KEY` → espera o MySQL (PDO) → `migrate --force` → `optimize` → `exec docker-php-entrypoint`. Comandos avulsos (`docker compose run ... php artisan`) pulam esses passos.
- **Configuração por variáveis de ambiente reais** (sem arquivo `.env` na imagem): o `docker-compose.yml` lista cada variável do Laravel em `environment:` a partir do `.env` do projeto (usado só para interpolação do compose). Variáveis obrigatórias com mensagem em português (`APP_KEY`, `ACME_EMAIL`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`).
- `route:cache` exige **zero closures em rotas**: por isso `SpaController`. Se alguém adicionar closure em `routes/web.php`, o `optimize` do entrypoint falha (só dá aviso) e o site fica mais lento.
- `docker/Caddyfile` próprio: `/build/*` com cache imutável de 1 ano (arquivos com hash do Vite), `/storage/*` estático com cache de 7 dias, resto vai para `php_server`. Cabeçalhos de segurança dinâmicos ficam no Laravel (`SecurityHeaders`).
- Volumes nomeados: `dulcecake_db_data` (banco), `dulcecake_storage` (fotos/sessões/logs), `dulcecake_caddy_data` (certificados), `dulcecake_caddy_config`. **`docker compose down -v` apaga tudo.**
- Senha do MySQL só vale na **primeira criação** do volume; `MYSQL_USER` não pode ser `root`. Não usar `no-new-privileges` (bloqueia o `setcap`). `composer.lock` não existe no repositório (o build resolve versões novas; `DEPLOY.md` explica como travar).
- `LOG_CHANNEL=stderr` (logs via `docker compose logs`). Fila `sync` (não há jobs). E-mail `log` (não há envio de e-mail).
- Sem Docker: seção "Sem Docker" do `README.md`.

## 11. Como rodar e verificar

```bash
# local
composer install && npm install
cp .env.example .env && php artisan key:generate
php artisan migrate --seed && php artisan storage:link
npm run dev            # e, em outro terminal: php artisan serve
php artisan test       # SQLite em memória
npm run build          # compila o React para public/build

# produção (Docker)
sudo docker compose up -d --build
sudo docker compose exec app php artisan db:seed --class=OwnerSeeder --force
sudo docker compose logs -f app
```

Verificações úteis: `php -l arquivo.php` · `docker compose config` (com `.env` preenchido) · `sh -n docker/entrypoint.sh`.
Sem acesso ao Packagist/Docker, dá para validar o front com `npm run build` e um servidor mock da API (foi o que a IA fez na criação).

## 12. Decisões e "por quês" (não desfaça sem motivo)

- **Sessão + CSRF em vez de tokens (Sanctum/JWT):** mesmo domínio, sem token acessível ao JS (reduz risco de XSS roubar credencial).
- **Centavos inteiros** e **cálculo só no servidor**: evita erro de arredondamento e adulteração de preço.
- **Itens do pedido congelam nome/preço:** histórico confiável mesmo se o cardápio mudar.
- **Soft delete de produto, FK `nullOnDelete` em bairro/produto:** nunca perder pedidos antigos.
- **Atualizar produto por `POST`:** formulário com arquivo (multipart) não funciona bem com `PUT` no PHP.
- **Botão terracota com texto branco tem contraste 3,6:1** (abaixo do AA para texto pequeno). Para trocar: `bg-terracotta-deep` em `.btn-primary` (`app.css`). Links de texto já usam o tom mais escuro.
- **FrankenPHP (não Nginx+PHP-FPM):** um container só, HTTPS automático, menos peças para o usuário configurar.
- **Sem "esqueci minha senha"**: exigiria envio de e-mail (`MAIL_*`). Hoje a dona/o dono só troca a senha logado.

## 13. Pendências e ideias

- Rodar de verdade pela primeira vez: `composer install`, `php artisan test`, build e `up` do Docker; corrigir o que aparecer.
- Gerar e versionar o `composer.lock`.
- "Esqueci minha senha" (precisa configurar e-mail).
- Notificação de novo pedido para a confeitaria (e-mail/WhatsApp) — hoje só aparece no painel.
- Pix com QR Code / "copia e cola" (hoje é chave manual).
- Teste automatizado de front (não existe) e teste com CSP ligada em navegador real.
- Cloudflare/proxy na frente exigiria configurar *trusted proxies* no Laravel (hoje o IP real vem direto do Caddy).

## 14. Histórico (mais recente por último; uma linha por sessão/mudança)

- **27/11/2026 — Criação do projeto.** Usuário pediu o site completo. IA perguntou pagamento/entrega/tamanho/antecedência (respostas na seção 1). Gerou backend Laravel (modelos, enums, `OrderService`, controllers, requests, resources, middleware de segurança, rate limits, migrations, seeders, testes), front React + Tailwind + Chart.js, README. Ambiente sem Packagist: clonou `laravel/laravel` do GitHub e escreveu tudo à mão; conferiu APIs lendo o código do framework.
- **27/11/2026 — Ajustes visuais** (verificados com servidor mock + Playwright): datas capitalizadas, botão "Adicionar ao pedido" em cards estreitos (container queries), potinhos maiores na home, telefone mascarado no modal do admin, rótulos do gráfico sem rotação, mensagens de erro em português (404 modelo, 419 CSRF).
- **27/11/2026 — Pergunta do usuário:** "existe aba para o dono adicionar produtos?" Resposta: sim, `/painel/cardapio` (botão "Novo sabor").
- **28/11/2026 — Docker.** Usuário vai hospedar numa VM Ubuntu em `/var/www/dulcecake` com `dulcecake.com.br`. IA criou `Dockerfile`, `docker-compose.yml`, `docker/{Caddyfile,entrypoint.sh,php.ini}`, `.dockerignore`, `.env.production.example`, `DEPLOY.md`. Trocou as closures de `routes/web.php` por `SpaController` (para `route:cache`). Atualizou o README. **Não testado em Docker real** (sem daemon). Zip do projeto regenerado.
- **28/11/2026 — Este arquivo.** Criado `ai_log.md` e excluído da imagem Docker (`.dockerignore`).

## 15. Como manter este log (IAs: obrigatório)

1. **Antes de começar:** leia este arquivo; só abra os arquivos que a tarefa exige.
2. **Ao terminar qualquer mudança**, adicione **uma linha** na seção 14 (data, o que mudou, o que **não** foi testado) e corrija as seções 2–13 se algo ficou desatualizado (rota nova → seção 7; regra nova → seção 5; etc.).
3. Seja objetivo: fatos, caminhos de arquivo e o "porquê". Sem narrativa longa; este arquivo existe para **economizar tokens**.
4. Nunca escreva segredos (senhas, `APP_KEY`, chaves Pix reais) aqui.
5. Se descobrir que este arquivo está errado, corrija-o e registre a correção na seção 14.
