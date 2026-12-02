# Dulce Cake

Site de encomendas de bolos de pote. Feito com **Laravel (PHP) + MySQL** no backend e **React + TailwindCSS** no front. As chamadas à API usam apenas o `fetch` nativo do JavaScript (sem axios) e os gráficos do painel usam **Chart.js**.

> **Para IAs e novos desenvolvedores:** leia o [`ai_log.md`](ai_log.md) primeiro. Ele resume a arquitetura, as regras de negócio, a API, o deploy e o histórico do projeto, para não precisar ler o código todo.

## O que o site tem

**Para o cliente**
- Criar conta, entrar e sair; editar nome, celular e senha.
- Cardápio com filtro por categoria e carrinho (guardado no navegador).
- Finalização: entrega (taxa por bairro) ou retirada, data da encomenda (mínimo configurável, padrão 2 dias), pagamento (Pix, dinheiro com troco ou cartão na entrega) e observações.
- Total calculado na hora, **mas conferido e recalculado pelo servidor**.
- Acompanhamento do pedido com linha do tempo, chave Pix para copiar e cancelamento enquanto o pedido ainda não foi confirmado.

**Para a dona / o dono (`/painel`)**
- **Visão geral:** pedidos e faturamento por dia, pedidos por status, sabores mais pedidos, ticket médio (Chart.js).
- **Para fazer:** encomendas ainda não prontas, agrupadas por data de entrega, com a lista de produção (total de cada sabor no dia) e botão para avançar cada pedido.
- **Pedidos:** todos os pedidos, com busca, filtros, detalhes, confirmação de pagamento e cancelamento.
- **Cardápio:** criar, editar, esconder e remover sabores, com foto opcional.
- **Entregas:** bairros atendidos e taxa de cada um.
- **Configurações:** pausar pedidos, antecedência mínima, chave Pix, WhatsApp e endereço de retirada.

## Requisitos

- PHP 8.2.12 ou mais novo, com as extensões `pdo_mysql`, `mbstring`, `xml`, `curl`, `zip`, `gd` e `fileinfo`
- Composer 2
- Node 20+ e npm
- MySQL 8 (ou MariaDB 10.6+)

## Instalação

```bash
composer install
npm install

cp .env.example .env
php artisan key:generate
```

Crie o banco no MySQL:

```sql
CREATE DATABASE dulce_cake CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Edite o `.env`:

- `DB_USERNAME` e `DB_PASSWORD`: o usuário do seu MySQL.
- `OWNER_EMAIL`: o e-mail do login da dona / do dono.
- `OWNER_PASSWORD`: a senha dela(e). **Se deixar vazio, o sistema gera uma senha forte e mostra uma única vez** no terminal.

Depois:

```bash
php artisan migrate --seed
php artisan storage:link
```

O `--seed` cria a conta da dona / do dono, 5 bairros de exemplo e 10 sabores de exemplo (tudo editável depois pelo painel).

## Rodando em desenvolvimento

Em dois terminais:

```bash
npm run dev
php artisan serve
```

Abra http://localhost:8000. Para entrar no painel, use o `OWNER_EMAIL` e a senha definidos acima: o login leva direto para `/painel`.

## Testes

```bash
php artisan test
```

Os testes usam SQLite em memória (precisa da extensão `pdo_sqlite`) e não mexem no seu MySQL. Cobrem cadastro e login, limite de tentativas, cálculo de preço no servidor, regras de data, acesso restrito ao painel, fluxo de status e upload de imagem.

## Colocando no ar

### Com Docker (recomendado): Ubuntu + dulcecake.com.br

O projeto já vem com `Dockerfile` e `docker-compose.yml`: um comando sobe o site, o MySQL e o HTTPS automático (Let's Encrypt). O passo a passo completo (instalar o Docker, DNS, firewall, `.env`, criar a conta da dona / do dono, atualizar e fazer backup) está em **[DEPLOY.md](DEPLOY.md)**.

Resumo:

```bash
cd /var/www/dulcecake
cp .env.production.example .env      # preencha o .env
sudo docker compose up -d --build
sudo docker compose exec app php artisan db:seed --class=OwnerSeeder --force
```

### Sem Docker

1. Use **HTTPS** (obrigatório para um site com login).
2. No `.env` de produção:
   ```
   APP_ENV=production
   APP_DEBUG=false
   APP_URL=https://seu-dominio.com.br
   SESSION_SECURE_COOKIE=true
   ```
3. Rode:
   ```bash
   composer install --no-dev --optimize-autoloader
   npm ci && npm run build
   php artisan migrate --force
   php artisan db:seed --class=OwnerSeeder --force
   php artisan storage:link
   php artisan optimize
   ```
4. Aponte o servidor web para a pasta `public/`.
5. Use uma senha forte no banco e troque a senha da dona / do dono depois do primeiro acesso (Minha conta).

## Segurança: o que já está feito

- **Login por sessão** (cookie HttpOnly, SameSite, sessão criptografada) com **proteção CSRF** em todas as requisições. Nenhum token fica guardado no JavaScript.
- Sessão renovada a cada login e a cada troca de senha; encerrada de verdade no logout.
- **O campo `role` não é preenchível em massa:** ninguém vira dono(a) enviando um campo extra no cadastro. A conta da dona / do dono só nasce pelo seeder.
- Rotas do painel protegidas por login e por papel (`owner`), sempre validado no servidor.
- **Preços, taxa de entrega e total são sempre calculados no servidor** a partir do banco. O navegador só envia ids e quantidades.
- Valores em **centavos (inteiros)**; nome e preço de cada item ficam congelados no pedido.
- Cada cliente só enxerga os próprios pedidos (pedido de outra pessoa responde 404). Códigos de pedido aleatórios (`DC-7K3M9Q`), nunca sequenciais.
- **Limite de tentativas:** login (5 por minuto por e-mail e IP), cadastro, criação de pedidos e API em geral.
- Mensagem de login igual para e-mail inexistente e senha errada. Senha com mínimo de 8 caracteres, letras e números.
- Validação de tudo com Form Requests; busca com `LIKE` escapada; consultas com parâmetros (Eloquent).
- Upload de foto: só JPG, PNG ou WEBP (sem SVG), tipo detectado pelo conteúdo, até 2 MB e 4000 x 4000 px, nome aleatório.
- Cabeçalhos: Content-Security-Policy restrita ao próprio domínio, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` e HSTS (em HTTPS).
- A chave Pix só aparece para quem fez o pedido, enquanto falta pagar.
- React escapa todo texto; o único HTML injetado é o SVG do cupcake, que é um arquivo do projeto.

## Pontos de atenção

- **Pagamento:** não há cobrança online. O cliente paga por Pix, dinheiro ou cartão direto com a confeitaria e a dona / o dono marca o pedido como pago no painel. Nenhum dado de cartão passa pelo site.
- **Esqueci minha senha:** ainda não existe. Exige configurar o envio de e-mails (`MAIL_*` no `.env`); é um próximo passo natural.
- **Fotos dos bolos:** enquanto não houver fotos, cada sabor aparece com um potinho ilustrado cujas cores seguem o sabor.
- **Cor do botão:** o terracota `#C86D51` com texto branco tem contraste de 3,6:1 (abaixo dos 4,5:1 do nível AA para texto pequeno). Para links em texto usei uma variação mais escura (`terracotta-deep`, `#A8513A`). Se quiser o botão também no nível AA, basta trocar `bg-terracotta` por `bg-terracotta-deep` em `.btn-primary` no `resources/css/app.css`.

## Estrutura

```
app/Http/Controllers/Api/        API do cliente (auth, pedidos, cardápio)
app/Http/Controllers/Api/Admin/  API do painel
app/Services/OrderService.php    criação do pedido e cálculo de valores
app/Http/Middleware/             EnsureOwner, SecurityHeaders
database/migrations, seeders/    banco e dados de exemplo
routes/web.php                   rotas da API e da aplicação React
Dockerfile, docker-compose.yml   imagem e containers de produção
docker/                          Caddyfile (servidor web), entrypoint.sh, php.ini
DEPLOY.md                        passo a passo para colocar no ar
ai_log.md                        resumo do projeto e histórico (para IAs)
resources/js/                    aplicação React (pages, components, context, lib)
resources/css/app.css            tema Tailwind com a paleta da marca
tests/                           testes automatizados
```

## Paleta

| Função | Cor | Hex |
|---|---|---|
| Fundo principal | Creme Chantilly | `#FAF7F2` |
| Cards e formulários | Branco Baunilha | `#FFFFFF` |
| Texto principal | Cacau Escuro | `#2C221E` |
| Texto secundário | Caramelo Suave | `#7A6A63` |
| Botões e destaques | Terracota / Goiaba | `#C86D51` |
| Detalhes e foco | Rosa Morango Seco | `#E8B4B8` |
