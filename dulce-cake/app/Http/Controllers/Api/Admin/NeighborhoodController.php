<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\NeighborhoodRequest;
use App\Http\Resources\NeighborhoodResource;
use App\Models\Neighborhood;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NeighborhoodController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $neighborhoods = Neighborhood::query()->orderBy('name')->get();

        return response()->json([
            'data' => NeighborhoodResource::collection($neighborhoods)->resolve($request),
        ]);
    }

    public function store(NeighborhoodRequest $request): JsonResponse
    {
        $neighborhood = Neighborhood::query()->create($request->validated());

        return response()->json((new NeighborhoodResource($neighborhood))->resolve($request), 201);
    }

    public function update(NeighborhoodRequest $request, Neighborhood $neighborhood): JsonResponse
    {
        $neighborhood->update($request->validated());

        return response()->json((new NeighborhoodResource($neighborhood))->resolve($request));
    }

    public function destroy(Neighborhood $neighborhood): JsonResponse
    {
        // Pedidos antigos guardam o nome do bairro; a chave estrangeira vira null.
        $neighborhood->delete();

        return response()->json(['message' => 'Bairro removido.']);
    }
}
