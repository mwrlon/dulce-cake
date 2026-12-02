<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $products = Product::query()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return response()->json([
            'data' => ProductResource::collection($products)->resolve($request),
        ]);
    }

    public function store(ProductRequest $request): JsonResponse
    {
        $data = $this->attributes($request);

        if ($request->hasFile('image')) {
            $data['image_path'] = $request->file('image')->store('products', 'public');
        }

        $product = Product::query()->create($data);

        return response()->json((new ProductResource($product))->resolve($request), 201);
    }

    public function update(ProductRequest $request, Product $product): JsonResponse
    {
        $data = $this->attributes($request);

        if ($request->hasFile('image')) {
            $this->deleteImage($product);
            $data['image_path'] = $request->file('image')->store('products', 'public');
        } elseif ($request->boolean('remove_image')) {
            $this->deleteImage($product);
            $data['image_path'] = null;
        }

        $product->update($data);

        return response()->json((new ProductResource($product))->resolve($request));
    }

    public function destroy(Product $product): JsonResponse
    {
        // Exclusão "suave": pedidos antigos mantêm nome e preço copiados.
        $this->deleteImage($product);
        $product->update(['image_path' => null, 'is_active' => false]);
        $product->delete();

        return response()->json(['message' => 'Produto removido.']);
    }

    /**
     * @return array<string, mixed>
     */
    private function attributes(ProductRequest $request): array
    {
        $validated = $request->validated();

        return [
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'ingredients' => $validated['ingredients'] ?? null,
            'category' => $validated['category'],
            'price_cents' => (int) $validated['price_cents'],
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
            'is_active' => $request->has('is_active') ? $request->boolean('is_active') : true,
        ];
    }

    private function deleteImage(Product $product): void
    {
        if ($product->image_path) {
            Storage::disk('public')->delete($product->image_path);
        }
    }
}
