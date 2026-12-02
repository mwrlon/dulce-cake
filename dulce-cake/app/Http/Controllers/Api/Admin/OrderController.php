<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateOrderStatusRequest;
use App\Http\Requests\Admin\UpdatePaymentRequest;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Order::query()->with('items')->latest('id');

        $status = (string) $request->query('status', '');
        if ($status === 'open') {
            $query->whereIn('status', OrderStatus::openValues());
        } elseif ($status !== '' && OrderStatus::tryFrom($status)) {
            $query->where('status', $status);
        }

        $date = (string) $request->query('delivery_date', '');
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            $query->where('delivery_date', $date);
        }

        $search = trim((string) $request->query('q', ''));
        if ($search !== '') {
            // Escapa % e _ para a busca ser literal (o valor já vai como parâmetro SQL).
            $like = '%'.addcslashes(mb_substr($search, 0, 60), '%_\\').'%';

            $query->where(function ($where) use ($like) {
                $where->where('code', 'like', $like)
                    ->orWhere('customer_name', 'like', $like)
                    ->orWhere('customer_phone', 'like', $like);
            });
        }

        $page = $query->paginate(15);

        return response()->json([
            'data' => OrderResource::collection($page->getCollection())->resolve($request),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        return response()->json(
            (new OrderResource($order->loadMissing('items')))->resolve($request),
        );
    }

    public function updateStatus(UpdateOrderStatusRequest $request, Order $order): JsonResponse
    {
        $next = OrderStatus::from($request->validated('status'));

        $updated = DB::transaction(function () use ($order, $next) {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);

            if (! $locked->status->canTransitionTo($next)) {
                throw ValidationException::withMessages([
                    'status' => "Não é possível mudar o pedido de \"{$locked->status->label()}\" para \"{$next->label()}\".",
                ]);
            }

            $locked->update(['status' => $next->value]);

            return $locked;
        });

        return response()->json(
            (new OrderResource($updated->load('items')))->resolve($request),
        );
    }

    public function updatePayment(UpdatePaymentRequest $request, Order $order): JsonResponse
    {
        $order->update([
            'payment_status' => PaymentStatus::from($request->validated('payment_status'))->value,
        ]);

        return response()->json(
            (new OrderResource($order->load('items')))->resolve($request),
        );
    }
}
