<?php

namespace Tests\Support;

use App\Models\Neighborhood;
use App\Models\Product;
use Carbon\Carbon;

trait CreatesShopData
{
    protected function makeProduct(array $overrides = []): Product
    {
        return Product::query()->create($overrides + [
            'name' => 'Ninho com Morango',
            'category' => 'Clássicos',
            'price_cents' => 1400,
            'description' => 'Teste',
            'is_active' => true,
            'sort_order' => 1,
        ]);
    }

    protected function makeNeighborhood(array $overrides = []): Neighborhood
    {
        return Neighborhood::query()->create($overrides + [
            'name' => 'Centro',
            'fee_cents' => 500,
            'is_active' => true,
        ]);
    }

    /**
     * Uma data válida para encomendar (padrão: hoje + 2 dias de antecedência).
     */
    protected function validDeliveryDate(int $days = 3): string
    {
        return Carbon::today()->addDays($days)->toDateString();
    }

    /**
     * @return array<string, mixed>
     */
    protected function deliveryPayload(int $productId, int $neighborhoodId, array $overrides = []): array
    {
        return $overrides + [
            'items' => [['product_id' => $productId, 'quantity' => 2]],
            'delivery_type' => 'delivery',
            'neighborhood_id' => $neighborhoodId,
            'street' => 'Rua das Flores',
            'number' => '123',
            'delivery_date' => $this->validDeliveryDate(),
            'payment_method' => 'pix',
            'phone' => '(51) 99999-9999',
        ];
    }
}
