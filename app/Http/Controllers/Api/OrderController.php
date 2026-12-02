<?php

namespace App\Http\Controllers\Api;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrderRequest;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use App\Support\ShopSettings;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Pedidos do CLIENTE logado. Toda busca é restrita ao próprio usuário.
 */
class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $orders = $request->user()
            ->orders()
            ->with('items')
            ->latest('id')
            ->limit(100)
            ->get();

        return response()->json([
            'data' => OrderResource::collection($orders)->resolve($request),
        ]);
    }

    public function store(StoreOrderRequest $request, OrderService $service): JsonResponse
    {
        $order = $service->place($request->user(), $request->validated());

        return response()->json($this->payload($request, $order), 201);
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        $this->ensureOwnedByUser($request, $order);

        return response()->json($this->payload($request, $order->loadMissing('items')));
    }

    public function cancel(Request $request, Order $order): JsonResponse
    {
        $this->ensureOwnedByUser($request, $order);

        $updated = DB::transaction(function () use ($order) {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($locked->status !== OrderStatus::Pending) {
                throw ValidationException::withMessages([
                    'status' => 'Este pedido já foi confirmado e não pode mais ser cancelado por aqui. Fale com a confeitaria.',
                ]);
            }

            $locked->update(['status' => OrderStatus::Cancelled->value]);

            return $locked;
        });

        return response()->json($this->payload($request, $updated->load('items')));
    }

    /**
     * Pedido de outra pessoa responde 404 (e não 403) para não revelar que o código existe.
     */
    private function ensureOwnedByUser(Request $request, Order $order): void
    {
        abort_unless($order->user_id === $request->user()->id, 404);
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Request $request, Order $order): array
    {
        $data = (new OrderResource($order))->resolve($request);

        // A chave Pix só aparece para o dono do pedido, enquanto falta pagar.
        $needsPix = $order->payment_method === PaymentMethod::Pix
            && $order->payment_status === PaymentStatus::Unpaid
            && $order->status !== OrderStatus::Cancelled;

        $data['pix_key'] = $needsPix ? app(ShopSettings::class)->pixKey() : null;

        return $data;
    }
}
