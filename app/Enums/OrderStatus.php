<?php

namespace App\Enums;

enum OrderStatus: string
{
    case Pending = 'pending';
    case Confirmed = 'confirmed';
    case Preparing = 'preparing';
    case Ready = 'ready';
    case Delivered = 'delivered';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Aguardando confirmação',
            self::Confirmed => 'Confirmado',
            self::Preparing => 'Em preparo',
            self::Ready => 'Pronto',
            self::Delivered => 'Entregue',
            self::Cancelled => 'Cancelado',
        };
    }

    /**
     * Posição na linha do tempo do pedido (o cancelamento fica fora do fluxo).
     */
    public function position(): int
    {
        return match ($this) {
            self::Pending => 0,
            self::Confirmed => 1,
            self::Preparing => 2,
            self::Ready => 3,
            self::Delivered => 4,
            self::Cancelled => 5,
        };
    }

    public function isFinal(): bool
    {
        return $this === self::Delivered || $this === self::Cancelled;
    }

    /**
     * O pedido só anda para frente na linha do tempo, ou é cancelado
     * enquanto ainda não foi finalizado.
     */
    public function canTransitionTo(self $next): bool
    {
        if ($this->isFinal() || $next === $this) {
            return false;
        }

        if ($next === self::Cancelled) {
            return true;
        }

        return $next->position() > $this->position();
    }

    /**
     * Pedidos que ainda não foram entregues nem cancelados.
     *
     * @return array<int, string>
     */
    public static function openValues(): array
    {
        return [
            self::Pending->value,
            self::Confirmed->value,
            self::Preparing->value,
            self::Ready->value,
        ];
    }

    /**
     * Pedidos que ainda precisam ser produzidos pela confeitaria.
     *
     * @return array<int, string>
     */
    public static function toMakeValues(): array
    {
        return [
            self::Pending->value,
            self::Confirmed->value,
            self::Preparing->value,
        ];
    }
}
