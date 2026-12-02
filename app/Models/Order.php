<?php

namespace App\Models;

use App\Enums\DeliveryType;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    // Atenção: este modelo só é preenchido pelo OrderService, nunca direto
    // a partir de dados da requisição.
    protected $fillable = [
        'code',
        'user_id',
        'customer_name',
        'customer_phone',
        'delivery_type',
        'neighborhood_id',
        'neighborhood_name',
        'street',
        'number',
        'complement',
        'reference',
        'delivery_date',
        'payment_method',
        'change_for_cents',
        'payment_status',
        'status',
        'subtotal_cents',
        'delivery_fee_cents',
        'total_cents',
        'notes',
    ];

    /**
     * delivery_date fica como string "Y-m-d" de propósito (sem cast de data),
     * assim a comparação funciona igual em MySQL e SQLite.
     *
     * @return array<string, mixed>
     */
    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'payment_method' => PaymentMethod::class,
            'payment_status' => PaymentStatus::class,
            'delivery_type' => DeliveryType::class,
            'change_for_cents' => 'integer',
            'subtotal_cents' => 'integer',
            'delivery_fee_cents' => 'integer',
            'total_cents' => 'integer',
        ];
    }

    /**
     * Os pedidos são acessados pelo código público (DC-XXXXXX), nunca pelo id.
     */
    public function getRouteKeyName(): string
    {
        return 'code';
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function neighborhood(): BelongsTo
    {
        return $this->belongsTo(Neighborhood::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }
}
