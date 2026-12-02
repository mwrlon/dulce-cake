#!/bin/sh
# Inicialização do container do Dulce Cake.
#
# Quando o container sobe como servidor, este script:
#   1. confere se a APP_KEY existe;
#   2. espera o MySQL aceitar conexões;
#   3. cria/atualiza as tabelas (migrations);
#   4. gera os caches de produção do Laravel;
# e então entrega o controle ao FrankenPHP.
#
# Comandos avulsos (ex.: "docker compose run --rm app php artisan ...") pulam
# os passos 1 a 4 e são executados direto.
set -eu

log() {
    printf '[dulcecake] %s\n' "$*"
}

case "${1:-}" in
    -* | frankenphp) RUN_SERVER=1 ;;
    *) RUN_SERVER=0 ;;
esac

if [ "$RUN_SERVER" = "1" ]; then
    # 1) Chave de criptografia (sessões e cookies dependem dela).
    case "${APP_KEY:-}" in
        base64:?*) ;;
        *)
            log "ERRO: APP_KEY não está definida (ou está num formato inválido) no arquivo .env."
            log 'Gere uma com:  echo "base64:$(openssl rand -base64 32)"'
            exit 1
            ;;
    esac

    # Pastas de escrita (o volume "storage" começa vazio na primeira vez).
    mkdir -p \
        storage/app/public \
        storage/framework/cache/data \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs

    php artisan package:discover --ansi

    # 2) Espera o banco. Tenta por cerca de 1 minuto.
    check_db() {
        php -r '
            $port = getenv("DB_PORT") ?: "3306";
            new PDO(
                "mysql:host=".getenv("DB_HOST").";port=".$port.";dbname=".getenv("DB_DATABASE"),
                getenv("DB_USERNAME"),
                getenv("DB_PASSWORD"),
                [PDO::ATTR_TIMEOUT => 3]
            );
        '
    }

    tries=0
    until check_db >/dev/null 2>&1; do
        tries=$((tries + 1))
        if [ "$tries" -ge 30 ]; then
            log "ERRO: não consegui conectar ao MySQL. Motivo:"
            check_db || true
            log "Confira DB_DATABASE, DB_USERNAME e DB_PASSWORD no .env (veja DEPLOY.md, 'Problemas comuns')."
            exit 1
        fi
        log "Aguardando o MySQL ($tries/30)..."
        sleep 2
    done
    log "MySQL respondeu."

    # 3) Tabelas. Se alguma migration falhar, o container para (e o Docker tenta de novo).
    php artisan migrate --force --no-interaction

    # 4) Caches de produção (config, rotas, views, eventos).
    if ! php artisan optimize; then
        log "AVISO: não consegui gerar os caches. O site funciona, só fica um pouco mais lento."
    fi

    log "Iniciando o servidor..."
fi

exec docker-php-entrypoint "$@"
