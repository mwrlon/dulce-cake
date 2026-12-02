<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $days = (int) $request->query('days', 14);
        $days = in_array($days, [7, 14, 30], true) ? $days : 14;

        $today = Carbon::today();
        $from = $today->copy()->subDays($days - 1)->startOfDay();
        $to = $today->copy()->endOfDay();

        $orders = Order::query()
            ->whereBetween('created_at', [$from, $to])
            ->get(['id', 'status', 'total_cents', 'created_at']);

        // Uma linha por dia (inclusive dias sem pedidos), para o gráfico não "pular" datas.
        $series = [];
        for ($day = $from->copy(); $day->lte($today); $day->addDay()) {
            $key = $day->toDateString();
            $series[$key] = ['date' => $key, 'orders' => 0, 'revenue_cents' => 0, 'cancelled' => 0];
        }

        $statusCounts = [];

        foreach ($orders as $order) {
            $key = $order->created_at->toDateString();
            $statusKey = $order->status->value;
            $statusCounts[$statusKey] = ($statusCounts[$statusKey] ?? 0) + 1;

            if (! isset($series[$key])) {
                continue;
            }

            if ($order->status === OrderStatus::Cancelled) {
                $series[$key]['cancelled']++;

                continue;
            }

            $series[$key]['orders']++;
            $series[$key]['revenue_cents'] += $order->total_cents;
        }

        $ordersInRange = array_sum(array_column($series, 'orders'));
        $revenueInRange = array_sum(array_column($series, 'revenue_cents'));
        $todayStats = $series[$today->toDateString()];

        $statusBreakdown = [];
        foreach (OrderStatus::cases() as $status) {
            $statusBreakdown[] = [
                'status' => $status->value,
                'label' => $status->label(),
                'count' => $statusCounts[$status->value] ?? 0,
            ];
        }

        $topProducts = OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.status', '!=', OrderStatus::Cancelled->value)
            ->whereBetween('orders.created_at', [$from, $to])
            ->groupBy('order_items.product_name')
            ->selectRaw('order_items.product_name as name, SUM(order_items.quantity) as quantity')
            ->orderByDesc('quantity')
            ->limit(6)
            ->get()
            ->map(fn ($row) => ['name' => $row->name, 'quantity' => (int) $row->quantity])
            ->values()
            ->all();

        return response()->json([
            'range' => [
                'days' => $days,
                'from' => $from->toDateString(),
                'to' => $today->toDateString(),
            ],
            'kpis' => [
                'orders_today' => $todayStats['orders'],
                'revenue_today_cents' => $todayStats['revenue_cents'],
                'pending_count' => Order::query()->where('status', OrderStatus::Pending->value)->count(),
                'to_make_count' => Order::query()->whereIn('status', OrderStatus::toMakeValues())->count(),
                'orders_in_range' => $ordersInRange,
                'revenue_in_range_cents' => $revenueInRange,
                'average_ticket_cents' => $ordersInRange > 0 ? intdiv($revenueInRange, $ordersInRange) : 0,
            ],
            'orders_per_day' => array_values($series),
            'status_breakdown' => $statusBreakdown,
            'top_products' => $topProducts,
        ]);
    }
}
