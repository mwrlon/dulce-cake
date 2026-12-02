<?php

namespace App\Http\Resources;

use App\Enums\DeliveryType;
use App\Enums\OrderStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Sempre carregue a relação "items" antes de usar este resource.
 *
 * @mixin \App\Models\Order
 */
class OrderResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $isDelivery = $this->delivery_type === DeliveryType::Delivery;

        return [
            'code' => $this->code,
            'status' => $this->status->value,
            'status_label' => $this->status->label(),
            'payment_status' => $this->payment_status->value,
            'payment_status_label' => $this->payment_status->label(),
            'payment_method' => $this->payment_method->value,
            'payment_method_label' => $this->payment_method->label(),
            'delivery_type' => $this->delivery_type->value,
            'delivery_type_label' => $this->delivery_type->label(),
            'delivery_date' => $this->delivery_date,
            'customer' => [
                'name' => $this->customer_name,
                'phone' => $this->customer_phone,
            ],
            'address' => $isDelivery ? [
                'neighborhood' => $this->neighborhood_name,
                'street' => $this->street,
                'number' => $this->number,
                'complement' => $this->complement,
                'reference' => $this->reference,
            ] : null,
            'items' => $this->relationLoaded('items')
                ? $this->items->map(fn ($item) => [
                    'product_name' => $item->product_name,
                    'unit_price_cents' => $item->unit_price_cents,
                    'quantity' => $item->quantity,
                    'line_total_cents' => $item->line_total_cents,
                ])->values()->all()
                : [],
            'subtotal_cents' => $this->subtotal_cents,
            'delivery_fee_cents' => $this->delivery_fee_cents,
            'total_cents' => $this->total_cents,
            'change_for_cents' => $this->change_for_cents,
            'notes' => $this->notes,
            'can_cancel' => $this->status === OrderStatus::Pending,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
