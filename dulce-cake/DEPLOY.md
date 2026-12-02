# Colocando o Dulce Cake no ar (Ubuntu + Docker)

Este guia leva o site do zero até `https://dulcecake.com.br`, numa VM Ubuntu, com o projeto em `/var/www/dulcecake`.

## Como funciona

São dois containers, definidos no `docker-compose.yml`:

| Container | O que faz |
|---|---|
| `app` | O site (Laravel + React) servido pelo **FrankenPHP/Caddy**. Ele mesmo emite e renova o certificado HTTPS (Let's Encrypt) e redireciona `http://` para `https://`. |
| `db` | MySQL 8.4. **A porta do banco não é aberta para a internet**: só o `app` enxerga. |

Os dados ficam em volumes do Docker e sobrevivem a atualizações e reinícios:

| Volume | Guarda |
|---|---|
| `dulcecake_db_data` | o banco de dados (pedidos, clientes, cardápio) |
| `dulcecake_storage` | fotos dos sabores enviadas pelo painel, sessões, logs |
| `dulcecake_caddy_data` | os certificados HTTPS |

## 1. Antes de começar

- Uma VM **Ubuntu 22.04 ou 24.04** com IP público, pelo menos **2 GB de RAM** (1 GB funciona, mas a primeira montagem fica lenta) e 10 GB de disco.
- No painel onde você registrou o domínio, crie **um registro A**: `dulcecake.com.br` apontando para o IP da VM. Não crie registro AAAA (IPv6), a menos que saiba configurar IPv6 no Docker. Se o domínio estiver no Cloudflare, deixe a nuvem **cinza** ("somente DNS").
- No firewall do provedor da VM (grupo de segurança / firewall de rede), libere **22**, **80**, **443/tcp** e **443/udp**.
- Confira se o DNS já propagou (pode levar minutos ou horas). Na VM, `getent hosts dulcecake.com.br` deve mostrar o IP dela.

## 2. Instalar o Docker

Procedimento oficial do Docker para Ubuntu:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl unzip
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

Teste: `sudo docker run --rm hello-world`.

Firewall do próprio Ubuntu (se usar o `ufw`):

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp
sudo ufw enable
```

Se a VM veio com Apache ou Nginx instalado, desligue-os, senão as portas 80 e 443 ficam ocupadas:

```bash
sudo ss -ltnp | grep -E ':80 |:443 '
sudo systemctl disable --now apache2 nginx 2>/dev/null
```

## 3. Colocar o projeto em /var/www/dulcecake

No **seu computador**, envie o zip para a VM:

```bash
scp dulce-cake.zip SEU_USUARIO@IP_DA_VM:/tmp/
```

Na **VM**:

```bash
sudo mkdir -p /var/www/dulcecake
sudo chown "$USER":"$USER" /var/www/dulcecake

unzip -q /tmp/dulce-cake.zip -d /tmp
cp -a /tmp/dulce-cake/. /var/www/dulcecake/
rm -rf /tmp/dulce-cake /tmp/dulce-cake.zip

cd /var/www/dulcecake
ls   # deve mostrar Dockerfile, docker-compose.yml, app, resources...
```

## 4. Configurar o .env

```bash
cd /var/www/dulcecake
cp .env.production.example .env
chmod 600 .env
```

Gere a chave do site e as duas senhas do banco (cada comando gera um valor diferente; copie a saída para o `.env`):

```bash
echo "base64:$(openssl rand -base64 32)"   # -> APP_KEY
openssl rand -hex 24                       # -> DB_PASSWORD
openssl rand -hex 24                       # -> DB_ROOT_PASSWORD
```

Abra o arquivo (`nano .env`) e preencha:

- `ACME_EMAIL`: seu e-mail (o Let's Encrypt avisa se o certificado tiver problema);
- `APP_KEY`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`: os valores gerados acima;
- `OWNER_EMAIL`: o e-mail de login da dona / do dono;
- `OWNER_PASSWORD`: a senha dela(e), ou deixe vazio para o sistema gerar uma.

> Defina as senhas do banco **antes** do primeiro `up`. Depois que o MySQL cria o banco, trocar a senha no `.env` não troca a senha lá dentro.
> Guarde uma cópia do `.env` num lugar seguro (gerenciador de senhas): a `APP_KEY` não pode ser perdida.

## 5. Subir o site

```bash
cd /var/www/dulcecake
sudo docker compose up -d --build
```

A primeira vez demora alguns minutos (baixa as imagens, instala as dependências e compila o React). Acompanhe:

```bash
sudo docker compose logs -f app
```

Quando estiver tudo certo, o log mostra, nesta ordem:

1. `[dulcecake] MySQL respondeu.`
2. as migrations (`DONE`);
3. `[dulcecake] Iniciando o servidor...`
4. mensagens do Caddy, incluindo `certificate obtained successfully` para `dulcecake.com.br`.

Pare o acompanhamento com `Ctrl+C` (o site continua rodando). Depois abra **https://dulcecake.com.br**.

## 6. Criar a conta da dona / do dono

```bash
sudo docker compose exec app php artisan db:seed --class=OwnerSeeder --force
```

Se você deixou `OWNER_PASSWORD` vazio, a senha gerada aparece **uma única vez** nesse terminal: anote. Entre em https://dulcecake.com.br/entrar com o `OWNER_EMAIL`: o login leva direto para o painel (`/painel`). Em **Minha conta**, troque a senha.

Depois, apague a linha `OWNER_PASSWORD` do `.env` (se tiver preenchido) e rode `sudo docker compose up -d` para recriar o container sem ela.

**Dados de exemplo (opcional):** para começar com 5 bairros e 10 sabores de exemplo, rode `sudo docker compose exec app php artisan db:seed --force`. Só cria se o cardápio e os bairros ainda estiverem vazios. Em produção, o mais comum é cadastrar tudo pelo painel (**Cardápio** e **Entregas**).

## 7. Conferir

```bash
curl -I https://dulcecake.com.br          # deve responder 200 e mostrar strict-transport-security
curl -sI http://dulcecake.com.br | head -3 # deve redirecionar (308) para https
sudo docker compose ps                    # app e db "running" / "healthy"
```

No painel, faça um pedido de teste de ponta a ponta (cadastro de cliente → pedido → confirmar no painel).

## Dia a dia

```bash
cd /var/www/dulcecake

sudo docker compose ps                 # situação
sudo docker compose logs -f app        # logs do site
sudo docker compose logs -f db         # logs do banco
sudo docker compose restart app        # reiniciar o site
sudo docker compose stop               # parar tudo (os dados ficam guardados)
sudo docker compose up -d              # ligar de novo
sudo docker compose exec app php artisan tinker   # console do Laravel
```

Os containers têm `restart: unless-stopped`: sobem sozinhos quando a VM reinicia.

> **Nunca rode `docker compose down -v`** (nem `docker volume rm`). O `-v` apaga os volumes: pedidos, clientes, fotos e certificados. `docker compose down` (sem `-v`) é seguro.

## Atualizar o site

1. Envie o zip novo para a VM e extraia por cima (o `.env` não está no zip, então não é sobrescrito):

   ```bash
   unzip -q /tmp/dulce-cake.zip -d /tmp
   cp -a /tmp/dulce-cake/. /var/www/dulcecake/
   rm -rf /tmp/dulce-cake /tmp/dulce-cake.zip
   ```

   Se você apagou arquivos no projeto novo, apague-os também na VM (a cópia só adiciona e substitui).

2. Reconstrua e recrie:

   ```bash
   cd /var/www/dulcecake
   sudo docker compose up -d --build
   sudo docker image prune -f
   ```

As migrations rodam sozinhas ao iniciar. O site fica fora do ar por alguns segundos na troca.

## Backup

Os dados importantes são o **banco** e as **fotos**. Faça backup dos dois (e guarde uma cópia do `.env`).

```bash
cd /var/www/dulcecake
mkdir -p ~/backups

# Banco
sudo docker compose exec -T db sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines "$MYSQL_DATABASE"' | gzip > ~/backups/banco-$(date +%F).sql.gz

# Fotos dos sabores
sudo docker run --rm -v dulcecake_storage:/dados:ro -v ~/backups:/backup alpine tar czf /backup/fotos-$(date +%F).tar.gz -C /dados app/public
```

Para automatizar o backup do banco todo dia às 3h, guardando 14 dias, rode `sudo crontab -e` e adicione esta linha (uma linha só):

```cron
0 3 * * * mkdir -p /root/backups && cd /var/www/dulcecake && docker compose exec -T db sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines "$MYSQL_DATABASE"' | gzip > /root/backups/banco-$(date +\%F).sql.gz && find /root/backups -name 'banco-*.sql.gz' -mtime +14 -delete
```

Copie os backups também para fora da VM (outro servidor, Google Drive, etc.): backup na mesma máquina não protege se ela for perdida.

**Restaurar o banco** (apaga o que existe e volta ao backup):

```bash
gunzip -c ~/backups/banco-AAAA-MM-DD.sql.gz | sudo docker compose exec -T db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"'
```

## Travar as versões das dependências (recomendado, uma vez)

O projeto não vem com `composer.lock`, então o primeiro build instala as versões mais novas permitidas. Depois que o site estiver funcionando, guarde exatamente essas versões, para que futuras atualizações não mudem nada sem você querer:

```bash
cd /var/www/dulcecake
sudo docker compose cp app:/app/composer.lock ./composer.lock
sudo chown "$USER":"$USER" composer.lock
```

A partir daí o build usa esse arquivo. Guarde-o junto com o projeto.

## Opcional: também responder em www

1. Crie um registro A para `www.dulcecake.com.br` apontando para o mesmo IP.
2. No `docker-compose.yml`, troque a linha `SERVER_NAME:` por:

   ```yaml
   SERVER_NAME: "${APP_DOMAIN:-dulcecake.com.br}, www.${APP_DOMAIN:-dulcecake.com.br}"
   ```

3. `sudo docker compose up -d`.

Os dois endereços passam a mostrar o site (cada um com seu próprio login, pois o cookie é por endereço). Divulgue sempre um só.

## Problemas comuns

**`required variable ... is missing a value`**: falta preencher essa variável no `.env`.

**O site abre com aviso de certificado ou não abre pelo domínio.** Veja `sudo docker compose logs app | grep -i -E "acme|tls|certificate"`. Causas típicas:
- o DNS ainda não aponta para a VM (`getent hosts dulcecake.com.br` deve mostrar o IP dela);
- as portas 80/443 estão bloqueadas no firewall do provedor;
- outro programa (Apache/Nginx) está usando a porta 80 ou 443;
- Cloudflare com a nuvem laranja ligada.

O Let's Encrypt limita tentativas com erro (cerca de 5 falhas por hora por domínio). Corrija a causa, espere uns minutos e rode `sudo docker compose restart app`.

**`ERRO: APP_KEY não está definida`**: preencha `APP_KEY` no `.env` (veja o passo 4).

**`ERRO: não consegui conectar ao MySQL`**: o log mostra o motivo logo abaixo. Se for "Access denied", a senha do `.env` é diferente da que o MySQL gravou quando o banco foi criado. Se ainda **não há dados que importem**, recomece do zero com `sudo docker compose down -v` e `sudo docker compose up -d` (isso apaga o banco). Se já há dados, ajuste a senha dentro do MySQL ou volte o `.env` ao valor original.

**Ver o erro de uma tela do site**: `sudo docker compose logs --tail=100 app`. Por segurança, o navegador nunca mostra detalhes técnicos (`APP_DEBUG=false`).

**Mudei o `.env`, nada mudou**: o Docker lê o `.env` ao criar o container. Rode `sudo docker compose up -d` (ele recria o que mudou); `restart` não basta.

## Segurança: o que já está feito

- HTTPS automático, com renovação, redirecionamento de http para https e HSTS.
- Só as portas 80 e 443 são abertas; o MySQL fica numa rede interna do Docker.
- O site roda como usuário comum (não root), só com a permissão de abrir as portas 80/443, e o código dentro do container é somente leitura para ele.
- `APP_DEBUG=false`, cookies de sessão `Secure`, `HttpOnly` e criptografados, logs com rotação (não enchem o disco).
- Segredos só no `.env` (fora da imagem e fora do zip).

Recomendações para a VM: entrar por SSH apenas com chave (desligue login por senha), manter o sistema atualizado (`sudo apt-get update && sudo apt-get upgrade` de vez em quando ou `unattended-upgrades`) e fazer os backups acima.
