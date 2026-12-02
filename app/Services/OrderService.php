<?php

namespace App\Services;

use App\Enums\DeliveryType;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Neighborhood;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Support\ShopSettings;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderService
{
    public function __construct(private readonly ShopSettings $settings) {}

    /**
     * Cria o pedido. Preços, taxa de entrega e total são SEMPRE calculados aqui,
     * a partir do banco de dados: nenhum valor monetário vindo do navegador é usado.
     *
     * @param  array<string, mixed>  $data  Dados já validados pelo StoreOrderRequest.
     *
     * @throws ValidationException
     */
    public function place(User $user, array $data): Order
    {
        if (! $this->settings->isOpen()) {
            throw ValidationException::withMessages([
                'shop' => 'No momento não estamos recebendo encomendas. Volte em breve!',
            ]);
        }

        $pending = Order::query()
            ->where('user_id', $user->id)
            ->where('status', OrderStatus::Pending->value)
            ->count();

        if ($pending >= (int) config('dulce.max_pending_orders_per_user')) {
            throw ValidationException::withMessages([
                'shop' => 'Você já tem vários pedidos aguardando confirmação. Aguarde a confirmação antes de fazer um novo.',
            ]);
        }

        return DB::transaction(function () use ($user, $data) {
            $requested = collect($data['items'])
                ->mapWithKeys(fn (array $item) => [(int) $item['product_id'] => (int) $item['quantity']]);

            $products = Product::query()
                ->where('is_active', true)
                ->whereIn('id', $requested->keys()->all())
                ->get()
                ->keyBy('id');

            if ($products->count() !== $requested->count()) {
                throw ValidationException::withMessages([
                    'items' => 'Algum item do seu pedido não está mais disponível. Atualize o carrinho e tente novamente.',
                ]);
            }

            $subtotal = 0;
            $lines = [];

            foreach ($requested as $productId => $quantity) {
                /** @var Product $product */
                $product = $products[$productId];
                $lineTotal = $product->price_cents * $quantity;
                $subtotal += $lineTotal;

                $lines[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'unit_price_cents' => $product->price_cents,
                    'quantity' => $quantity,
                    'line_total_cents' => $lineTotal,
                ];
            }

            $deliveryType = DeliveryType::from($data['delivery_type']);
            $neighborhood = null;
            $fee = 0;

            if ($deliveryType === DeliveryType::Delivery) {
                $neighborhood = Neighborhood::query()
                    ->where('is_active', true)
                    ->find($data['neighborhood_id'] ?? null);

                if (! $neighborhood) {
                    throw ValidationException::withMessages([
                        'neighborhood_id' => 'Este bairro não está disponível para entrega.',
                    ]);
                }

                $fee = $neighborhood->fee_cents;
            }

            $total = $subtotal + $fee;
            $method = PaymentMethod::from($data['payment_method']);
            $changeFor = null;

            if ($method === PaymentMethod::Cash && isset($data['change_for_cents'])) {
                $changeFor = (int) $data['change_for_cents'];

                if ($changeFor > 0 && $changeFor < $total) {
                    throw ValidationException::withMessages([
                        'change_for_cents' => 'O valor para troco precisa ser maior ou igual ao total do pedido.',
                    ]);
                }

                $changeFor = $changeFor > 0 ? $changeFor : null;
            }

            $isDelivery = $deliveryType === DeliveryType::Delivery;

            $order = Order::query()->create([
                'code' => $this->generateCode(),
                'user_id' => $user->id,
                'customer_name' => $user->name,
                'customer_phone' => $data['phone'],
                'delivery_type' => $deliveryType->value,
                'neighborhood_id' => $neighborhood?->id,
                'neighborhood_name' => $neighborhood?->name,
                'street' => $isDelivery ? $data['street'] : null,
                'number' => $isDelivery ? $data['number'] : null,
                'complement' => $isDelivery ? ($data['complement'] ?? null) : null,
                'reference' => $isDelivery ? ($data['reference'] ?? null) : null,
                'delivery_date' => $data['delivery_date'],
                'payment_method' => $method->value,
                'change_for_cents' => $changeFor,
                'payment_status' => PaymentStatus::Unpaid->value,
                'status' => OrderStatus::Pending->value,
                'subtotal_cents' => $subtotal,
                'delivery_fee_cents' => $fee,
                'total_cents' => $total,
                'notes' => $data['notes'] ?? null,
            ]);

            $order->items()->createMany($lines);

            return $order->load('items');
        });
    }

    /**
     * Código curto, aleatório e sem caracteres ambíguos (sem I, O, 0 e 1).
     */
    private function generateCode(): string
    {
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $max = strlen($alphabet) - 1;

        do {
            $suffix = '';

            for ($i = 0; $i < 6; $i++) {
                $suffix .= $alphabet[random_int(0, $max)];
            }

            $code = config('dulce.order_code_prefix').'-'.$suffix;
        } while (Order::query()->where('code', $code)->exists());

        return $code;
    }
}
