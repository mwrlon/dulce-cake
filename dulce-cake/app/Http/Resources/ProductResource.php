<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\Product
 */
class ProductResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'ingredients' => $this->ingredients,
            'category' => $this->category,
            'price_cents' => $this->price_cents,
            'image_url' => $this->imageUrl(),
            'is_active' => $this->is_active,
            'sort_order' => $this->sort_order,
        ];
    }
}
