<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Support\CreatesShopData;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use CreatesShopData;
    use RefreshDatabase;

    private function owner(): User
    {
        return User::factory()->owner()->create();
    }

    private function placeOrder(User $customer, int $quantity = 2, ?string $date = null): string
    {
        $product = $this->makeProduct(['name' => 'Brigadeiro '.uniqid()]);
        $neighborhood = $this->makeNeighborhood(['name' => 'Bairro '.uniqid()]);

        return $this->actingAs($customer)
            ->postJson('/api/orders', $this->deliveryPayload($product->id, $neighborhood->id, [
                'items' => [['product_id' => $product->id, 'quantity' => $quantity]],
                'delivery_date' => $date ?? $this->validDeliveryDate(),
            ]))
            ->assertCreated()
            ->json('code');
    }

    public function test_admin_routes_require_login_and_owner_role(): void
    {
        $customer = User::factory()->create();

        foreach (['dashboard', 'production', 'orders', 'products', 'neighborhoods', 'settings'] as $path) {
            $this->getJson("/api/admin/{$path}")->assertStatus(401);
            $this->actingAs($customer)->getJson("/api/admin/{$path}")->assertStatus(403);
        }
    }

    public function test_owner_can_list_and_filter_orders(): void
    {
        $customer = User::factory()->create(['name' => 'Cliente Teste']);
        $code = $this->placeOrder($customer);
        $this->placeOrder($customer);

        $owner = $this->owner();

        $this->actingAs($owner)->getJson('/api/admin/orders')
            ->assertOk()
            ->assertJsonPath('meta.total', 2);

        $this->actingAs($owner)->getJson('/api/admin/orders?q='.$code)
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.code', $code);

        $this->actingAs($owner)->getJson('/api/admin/orders?status=cancelled')
            ->assertOk()
            ->assertJsonPath('meta.total', 0);
    }

    public function test_order_status_only_moves_forward_or_to_cancelled(): void
    {
        $code = $this->placeOrder(User::factory()->create());
        $owner = $this->owner();

        $this->actingAs($owner)->patchJson("/api/admin/orders/{$code}/status", ['status' => 'confirmed'])
            ->assertOk()->assertJsonPath('status', 'confirmed');

        $this->actingAs($owner)->patchJson("/api/admin/orders/{$code}/status", ['status' => 'preparing'])
            ->assertOk()->assertJsonPath('status', 'preparing');

        // Voltar para trás não pode.
        $this->actingAs($owner)->patchJson("/api/admin/orders/{$code}/status", ['status' => 'pending'])
            ->assertStatus(422)->assertJsonValidationErrors(['status']);

        $this->actingAs($owner)->patchJson("/api/admin/orders/{$code}/status", ['status' => 'delivered'])
            ->assertOk();

        // Pedido entregue é final.
        $this->actingAs($owner)->patchJson("/api/admin/orders/{$code}/status", ['status' => 'cancelled'])
            ->assertStatus(422);

        // Status inventado é recusado.
        $this->actingAs($owner)->patchJson("/api/admin/orders/{$code}/status", ['status' => 'voando'])
            ->assertStatus(422);
    }

    public function test_owner_can_mark_an_order_as_paid(): void
    {
        $code = $this->placeOrder(User::factory()->create());

        $this->actingAs($this->owner())
            ->patchJson("/api/admin/orders/{$code}/payment", ['payment_status' => 'paid'])
            ->assertOk()
            ->assertJsonPath('payment_status', 'paid');
    }

    public function test_dashboard_counts_orders_per_day_and_ignores_cancelled_in_totals(): void
    {
        $customer = User::factory()->create();
        $keep = $this->placeOrder($customer, 2);
        $cancel = $this->placeOrder($customer, 5);
        Order::query()->where('code', $cancel)->update(['status' => 'cancelled']);

        $owner = $this->owner();
        $today = Carbon::today()->toDateString();

        $response = $this->actingAs($owner)->getJson('/api/admin/dashboard?days=7')->assertOk();

        $response->assertJsonPath('range.days', 7)
            ->assertJsonCount(7, 'orders_per_day')
            ->assertJsonPath('kpis.orders_today', 1)
            ->assertJsonPath('kpis.orders_in_range', 1)
            ->assertJsonPath('kpis.pending_count', 1);

        $todayRow = collect($response->json('orders_per_day'))->firstWhere('date', $today);
        $this->assertSame(1, $todayRow['orders']);
        $this->assertSame(1, $todayRow['cancelled']);

        $this->assertNotEmpty($keep);
    }

    public function test_production_groups_open_orders_by_delivery_date_and_sums_flavors(): void
    {
        $customer = User::factory()->create();
        $product = $this->makeProduct(['name' => 'Red Velvet']);
        $neighborhood = $this->makeNeighborhood();
        $date = $this->validDeliveryDate(4);

        foreach ([2, 3] as $quantity) {
            $this->actingAs($customer)->postJson('/api/orders', $this->deliveryPayload($product->id, $neighborhood->id, [
                'items' => [['product_id' => $product->id, 'quantity' => $quantity]],
                'delivery_date' => $date,
            ]))->assertCreated();
        }

        $response = $this->actingAs($this->owner())->getJson('/api/admin/production?days=14')->assertOk();

        $response->assertJsonCount(1, 'groups')
            ->assertJsonPath('groups.0.date', $date)
            ->assertJsonPath('groups.0.orders_count', 2)
            ->assertJsonPath('groups.0.units', 5)
            ->assertJsonPath('groups.0.totals.0.name', 'Red Velvet')
            ->assertJsonPath('groups.0.totals.0.quantity', 5)
            ->assertJsonPath('summary.units', 5);
    }

    public function test_owner_manages_products_neighborhoods_and_settings(): void
    {
        Storage::fake('public');
        $owner = $this->owner();

        $created = $this->actingAs($owner)->postJson('/api/admin/products', [
            'name' => 'Prestígio',
            'category' => 'Especiais',
            'price_cents' => 1500,
            'is_active' => true,
        ])->assertCreated()->assertJsonPath('price_cents', 1500);

        $id = $created->json('id');

        $this->actingAs($owner)->post("/api/admin/products/{$id}", [
            'name' => 'Prestígio Gourmet',
            'category' => 'Especiais',
            'price_cents' => 1700,
            'is_active' => '1',
            'image' => UploadedFile::fake()->image('bolo.jpg', 600, 600),
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('name', 'Prestígio Gourmet');

        $this->assertCount(1, Storage::disk('public')->allFiles('products'));

        // Arquivo que não é imagem é recusado.
        $this->actingAs($owner)->post("/api/admin/products/{$id}", [
            'name' => 'X',
            'category' => 'Y',
            'price_cents' => 1000,
            'image' => UploadedFile::fake()->create('malware.php', 10, 'text/x-php'),
        ], ['Accept' => 'application/json'])->assertStatus(422)->assertJsonValidationErrors(['image']);

        $this->actingAs($owner)->postJson('/api/admin/neighborhoods', [
            'name' => 'Centro', 'fee_cents' => 600, 'is_active' => true,
        ])->assertCreated();

        $this->actingAs($owner)->postJson('/api/admin/neighborhoods', [
            'name' => 'Centro', 'fee_cents' => 600, 'is_active' => true,
        ])->assertStatus(422)->assertJsonValidationErrors(['name']);

        $this->actingAs($owner)->putJson('/api/admin/settings', [
            'store_name' => 'Dulce Cake',
            'shop_open' => true,
            'min_lead_days' => 3,
            'pickup_address' => 'Rua Doce, 10',
            'pix_key' => 'pix@dulcecake.com.br',
            'whatsapp' => '(51) 99999-0000',
        ])->assertOk()
            ->assertJsonPath('min_lead_days', 3)
            ->assertJsonPath('whatsapp', '51999990000');

        $this->getJson('/api/shop')->assertOk()->assertJsonPath('min_lead_days', 3);

        $this->actingAs($owner)->deleteJson("/api/admin/products/{$id}")->assertOk();
        $this->getJson('/api/products')->assertOk()->assertJsonCount(0, 'data');
    }
}
