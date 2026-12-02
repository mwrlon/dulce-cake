# syntax=docker/dockerfile:1
#
# Dulce Cake: imagem de produção (Laravel + React + FrankenPHP/Caddy).
#
# FrankenPHP é o Caddy com o PHP embutido: um único processo serve o site
# e emite/renova o certificado HTTPS (Let's Encrypt) sozinho.
#
# Etapas:
#   1) assets  -> compila o React/Tailwind (Vite)
#   2) base    -> FrankenPHP + extensões do PHP
#   3) vendor  -> instala as dependências do PHP (Composer)
#   4) final   -> junta tudo, roda sem ser root

ARG PHP_VERSION=8.2
ARG NODE_VERSION=22

# ---------------------------------------------------------------------------
# 1) Front-end
# ---------------------------------------------------------------------------
FROM node:${NODE_VERSION}-bookworm-slim AS assets

WORKDIR /build

COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund

COPY vite.config.js ./
COPY resources ./resources
RUN npm run build


# ---------------------------------------------------------------------------
# 2) Base do PHP
# ---------------------------------------------------------------------------
FROM dunglas/frankenphp:1-php${PHP_VERSION} AS base

# pdo_mysql: banco | opcache: velocidade | zip: usado pelo Composer
# mbstring: extensão necessária pelo Laravel; fica explícita para garantir sua presença.
RUN install-php-extensions pdo_mysql opcache zip mbstring


# ---------------------------------------------------------------------------
# 3) Dependências do PHP (só as de produção)
# ---------------------------------------------------------------------------
FROM base AS vendor

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
ENV COMPOSER_ALLOW_SUPERUSER=1 \
    COMPOSER_NO_INTERACTION=1

WORKDIR /app

# composer.lock é opcional: se existir, as versões ficam travadas.
COPY composer.json composer.lock* ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist

COPY . .
RUN composer dump-autoload --no-dev --classmap-authoritative --no-scripts


# ---------------------------------------------------------------------------
# 4) Imagem final
# ---------------------------------------------------------------------------
FROM base AS final

ARG USER=appuser

ENV APP_ENV=production \
    APP_DEBUG=false

WORKDIR /app

# Configurações do PHP, do servidor web e do script de inicialização.
COPY docker/php.ini /usr/local/etc/php/conf.d/zz-dulcecake.ini
COPY docker/Caddyfile /etc/frankenphp/Caddyfile
COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/dulce-entrypoint

# Código da aplicação (pertence ao root: o usuário do site só lê).
COPY . .
COPY --from=vendor /app/vendor ./vendor
# Guarda o composer.lock gerado no build (veja DEPLOY.md, "Travar versões").
COPY --from=vendor /app/composer.lock ./composer.lock
COPY --from=assets /build/public/build ./public/build

RUN set -eux; \
    # Usuário sem privilégios para rodar o site.
    useradd --create-home "${USER}"; \
    # Permite ao servidor abrir as portas 80 e 443 sem ser root.
    setcap CAP_NET_BIND_SERVICE=+eip /usr/local/bin/frankenphp; \
    # Pastas onde a aplicação grava (o resto do código fica somente leitura).
    mkdir -p \
        storage/app/public \
        storage/framework/cache/data \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs \
        bootstrap/cache \
        /data/caddy \
        /config/caddy; \
    # Fotos enviadas pelo painel: /storage/... -> storage/app/public
    ln -sfn ../storage/app/public public/storage; \
    chown -R "${USER}:${USER}" storage bootstrap/cache /data /config; \
    chmod -R ug+rwX storage bootstrap/cache

USER ${USER}

EXPOSE 80 443 443/udp

# Ao definir ENTRYPOINT, o Docker descarta o CMD da imagem base: repetimos aqui.
ENTRYPOINT ["/usr/local/bin/dulce-entrypoint"]
CMD ["--config", "/etc/frankenphp/Caddyfile", "--adapter", "caddyfile"]
