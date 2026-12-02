<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * "Encomendas para fazer": pedidos ainda não produzidos, agrupados por data de entrega,
 * com o total de cada sabor para o dia (a lista de produção da cozinha).
 */
class ProductionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $days = (int) $request->query('days', 14);
        $days = in_array($days, [7, 14, 30, 60], true) ? $days : 14;

        $today = Carbon::today()->toDateString();
        $until = Carbon::today()->addDays($days)->toDateString();

        // Inclui atrasados (data de entrega já passou, mas o pedido ainda não ficou pronto).
        $orders = Order::query()
            ->with('items')
            ->whereIn('status', OrderStatus::toMakeValues())
            ->where('delivery_date', '<=', $until)
            ->orderBy('delivery_date')
            ->orderBy('id')
            ->get();

        $groups = $orders
            ->groupBy(fn (Order $order) => (string) $order->delivery_date)
            ->map(function ($dayOrders, $date) use ($today, $request) {
                $totals = [];

                foreach ($dayOrders as $order) {
                    foreach ($order->items as $item) {
                        $totals[$item->product_name] = ($totals[$item->product_name] ?? 0) + $item->quantity;
                    }
                }

                arsort($totals);

                $flavors = [];
                foreach ($totals as $name => $quantity) {
                    $flavors[] = ['name' => (string) $name, 'quantity' => $quantity];
                }

                return [
                    'date' => (string) $date,
                    'overdue' => (string) $date < $today,
                    'orders_count' => $dayOrders->count(),
                    'units' => array_sum($totals),
                    'totals' => $flavors,
                    'orders' => OrderResource::collection($dayOrders->values())->resolve($request),
                ];
            })
            ->values()
            ->all();

        return response()->json([
            'days' => $days,
            'summary' => [
                'orders' => $orders->count(),
                'units' => (int) $orders->sum(fn (Order $order) => $order->items->sum('quantity')),
            ],
            'groups' => $groups,
        ]);
    }
}
