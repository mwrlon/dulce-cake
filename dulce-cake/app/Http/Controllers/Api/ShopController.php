<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\NeighborhoodResource;
use App\Models\Neighborhood;
use App\Support\ShopSettings;
use Illuminate\Http\JsonResponse;

class ShopController extends Controller
{
    /**
     * Informações públicas da loja: horário de pedidos, prazos e bairros atendidos.
     * (A chave Pix NÃO é exposta aqui; ela só aparece no pedido do cliente.)
     */
    public function show(ShopSettings $settings): JsonResponse
    {
        $shop = $settings->all();

        $neighborhoods = Neighborhood::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        return response()->json([
            'store_name' => $shop['store_name'],
            'is_open' => $shop['shop_open'],
            'min_lead_days' => $shop['min_lead_days'],
            'earliest_date' => $settings->earliestDate()->toDateString(),
            'latest_date' => $settings->latestDate()->toDateString(),
            'pickup_address' => $shop['pickup_address'] !== '' ? $shop['pickup_address'] : null,
            'whatsapp' => $shop['whatsapp'] !== '' ? $shop['whatsapp'] : null,
            'max_quantity_per_item' => (int) config('dulce.max_quantity_per_item'),
            'neighborhoods' => NeighborhoodResource::collection($neighborhoods)->resolve(),
        ]);
    }
}
