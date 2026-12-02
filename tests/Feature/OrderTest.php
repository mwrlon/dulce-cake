<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use App\Support\ShopSettings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\CreatesShopData;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use CreatesShopData;
    use RefreshDatabase;

    public function test_guest_cannot_create_or_list_orders(): void
    {
        $this->getJson('/api/orders')->assertStatus(401);
        $this->postJson('/api/orders', [])->assertStatus(401);
    }

    public function test_order_total_is_calculated_on_the_server_from_database_prices(): void
    {
        $user = User::factory()->create();
        $product = $this->makeProduct(['price_cents' => 1400]);
        $neighborhood = $this->makeNeighborhood(['fee_cents' => 500]);

        // O navegador tenta "ajudar" mandando preços falsos: tudo isso deve ser ignorado.
        $payload = $this->deliveryPayload($product->id, $neighborhood->id, [
            'total_cents' => 1,
            'subtotal_cents' => 1,
            'delivery_fee_cents' => 0,
            'items' => [['product_id' => $product->id, 'quantity' => 3, 'unit_price_cents' => 1]],
        ]);

        $response = $this->actingAs($user)->postJson('/api/orders', $payload);

        $response->assertCreated()
            ->assertJsonPath('subtotal_cents', 4200)
            ->assertJsonPath('delivery_fee_cents', 500)
            ->assertJsonPath('total_cents', 4700)
            ->assertJsonPath('status', 'pending')
            ->assertJsonPath('items.0.unit_price_cents', 1400)
            ->assertJsonPath('items.0.quantity', 3);

        $this->assertMatchesRegularExpression('/^DC-[A-Z2-9]{6}$/', $response->json('code'));
        $this->assertDatabaseCount('order_items', 1);
    }

    public function test_pickup_order_has_no_delivery_fee_and_no_address(): void
    {
        $user = User::factory()->create();
        $product = $this->makeProduct();

        $response = $this->actingAs($user)->postJson('/api/orders', [
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
            'delivery_type' => 'pickup',
            'delivery_date' => $this->validDeliveryDate(),
            'payment_method' => 'cash',
            'change_for_cents' => 5000,
            'phone' => '51999999999',
        ]);

        $response->assertCreated()
            ->assertJsonPath('delivery_fee_cents', 0)
            ->assertJsonPath('total_cents', 1400)
            ->assertJsonPath('address', null)
            ->assertJsonPath('change_for_cents', 5000);
    }

    public function test_inactive_or_unknown_products_are_rejected(): void
    {
        $user = User::factory()->create();
        $inactive = $this->makeProduct(['is_active' => false]);
        $neighborhood = $this->makeNeighborhood();

        $this->actingAs($user)
            ->postJson('/api/orders', $this->deliveryPayload($inactive->id, $neighborhood->id))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['items']);

        $this->actingAs($user)
            ->postJson('/api/orders', $this->deliveryPayload(9999, $neighborhood->id))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['items']);

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_delivery_requires_an_active_neighborhood_and_address(): void
    {
        $user = User::factory()->create();
        $product = $this->makeProduct();
        $disabled = $this->makeNeighborhood(['name' => 'Fechado', 'is_active' => false]);

        $this->actingAs($user)
            ->postJson('/api/orders', $this->deliveryPayload($product->id, $disabled->id))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['neighborhood_id']);

        $this->actingAs($user)
            ->postJson('/api/orders', [
                'items' => [['product_id' => $product->id, 'quantity' => 1]],
                'delivery_type' => 'delivery',
                'delivery_date' => $this->validDeliveryDate(),
                'payment_method' => 'pix',
                'phone' => '51999999999',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['neighborhood_id', 'street', 'number']);
    }

    public function test_delivery_date_must_respect_the_minimum_lead_time(): void
    {
        $user = User::factory()->create();
        $product = $this->makeProduct();
        $neighborhood = $this->makeNeighborhood();

        // Antecedência padrão: 2 dias. Amanhã (1 dia) é cedo demais.
        $this->actingAs($user)
            ->postJson('/api/orders', $this->deliveryPayload($product->id, $neighborhood->id, [
                'delivery_date' => $this->validDeliveryDate(1),
            ]))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['delivery_date']);

        $this->actingAs($user)
            ->postJson('/api/orders', $this->deliveryPayload($product->id, $neighborhood->id, [
                'delivery_date' => $this->validDeliveryDate(2),
            ]))
            ->assertCreated();
    }

    public function test_quantity_limits_are_enforced(): void
    {
        $user = User::factory()->create();
        $product = $this->makeProduct();
        $neighborhood = $this->makeNeighborhood();

        foreach ([0, -1, 51] as $quantity) {
            $this->actingAs($user)
                ->postJson('/api/orders', $this->deliveryPayload($product->id, $neighborhood->id, [
                    'items' => [['product_id' => $product->id, 'quantity' => $quantity]],
                ]))
                ->assertStatus(422)
                ->assertJsonValidationErrors(['items.0.quantity']);
        }
    }

    public function test_change_for_must_cover_the_total(): void
    {
        $user = User::factory()->create();
        $product = $this->makeProduct(['price_cents' => 1400]);
        $neighborhood = $this->makeNeighborhood(['fee_cents' => 500]);

        $this->actingAs($user)
            ->postJson('/api/orders', $this->deliveryPayload($product->id, $neighborhood->id, [
                'payment_method' => 'cash',
                'change_for_cents' => 1000,
            ]))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['change_for_cents']);
    }

    public function test_orders_are_blocked_while_the_shop_is_closed(): void
    {
        $user = User::factory()->create();
        $product = $this->makeProduct();
        $neighborhood = $this->makeNeighborhood();

        app(ShopSettings::class)->update(['shop_open' => false]);

        $this->actingAs($user)
            ->postJson('/api/orders', $this->deliveryPayload($product->id, $neighborhood->id))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['shop']);
    }

    public function test_customer_only_sees_and_touches_their_own_orders(): void
    {
        $product = $this->makeProduct();
        $neighborhood = $this->makeNeighborhood();
        $alice = User::factory()->create();
        $bob = User::factory()->create();

        $code = $this->actingAs($alice)
            ->postJson('/api/orders', $this->deliveryPayload($product->id, $neighborhood->id))
            ->assertCreated()
            ->json('code');

        $this->actingAs($alice)->getJson('/api/orders')->assertOk()->assertJsonCount(1, 'data');
        $this->actingAs($alice)->getJson("/api/orders/{$code}")->assertOk();

        // Outro cliente recebe 404, como se o pedido não existisse.
        $this->actingAs($bob)->getJson('/api/orders')->assertOk()->assertJsonCount(0, 'data');
        $this->actingAs($bob)->getJson("/api/orders/{$code}")->assertNotFound();
        $this->actingAs($bob)->postJson("/api/orders/{$code}/cancel")->assertNotFound();
    }

    public function test_customer_can_cancel_only_while_pending(): void
    {
        $product = $this->makeProduct();
        $neighborhood = $this->makeNeighborhood();
        $user = User::factory()->create();

        $code = $this->actingAs($user)
            ->postJson('/api/orders', $this->deliveryPayload($product->id, $neighborhood->id))
            ->json('code');

        $this->actingAs($user)->postJson("/api/orders/{$code}/cancel")
            ->assertOk()
            ->assertJsonPath('status', 'cancelled');

        // Já cancelado: não dá para cancelar de novo.
        $this->actingAs($user)->postJson("/api/orders/{$code}/cancel")->assertStatus(422);

        // Pedido já confirmado pela confeitaria também não pode ser cancelado pelo cliente.
        $code2 = $this->actingAs($user)
            ->postJson('/api/orders', $this->deliveryPayload($product->id, $neighborhood->id))
            ->json('code');
        Order::query()->where('code', $code2)->update(['status' => 'confirmed']);

        $this->actingAs($user)->postJson("/api/orders/{$code2}/cancel")->assertStatus(422);
    }

    public function test_pix_key_is_only_shown_to_the_order_owner_while_unpaid(): void
    {
        $product = $this->makeProduct();
        $neighborhood = $this->makeNeighborhood();
        $user = User::factory()->create();

        app(ShopSettings::class)->update(['pix_key' => 'chave@dulcecake.com.br']);

        $this->getJson('/api/shop')->assertOk()->assertJsonMissingPath('pix_key');

        $this->actingAs($user)
            ->postJson('/api/orders', $this->deliveryPayload($product->id, $neighborhood->id))
            ->assertCreated()
            ->assertJsonPath('pix_key', 'chave@dulcecake.com.br');
    }

    public function test_user_cannot_hold_too_many_pending_orders(): void
    {
        $product = $this->makeProduct();
        $neighborhood = $this->makeNeighborhood();
        $user = User::factory()->create();

        config(['dulce.max_pending_orders_per_user' => 2]);

        for ($i = 0; $i < 2; $i++) {
            $this->actingAs($user)
                ->postJson('/api/orders', $this->deliveryPayload($product->id, $neighborhood->id))
                ->assertCreated();
        }

        $this->actingAs($user)
            ->postJson('/api/orders', $this->deliveryPayload($product->id, $neighborhood->id))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['shop']);
    }
}
