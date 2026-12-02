<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Upload de imagem: só jpg/png/webp (nunca SVG), até 2 MB e no máximo
     * 4000x4000 px. O tipo é detectado pelo conteúdo do arquivo, não pela extensão.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'ingredients' => ['nullable', 'string', 'max:500'],
            'category' => ['required', 'string', 'max:60'],
            'price_cents' => ['required', 'integer', 'min:50', 'max:200000'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'is_active' => ['sometimes', 'boolean'],
            'image' => [
                'nullable',
                'file',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:2048',
                'dimensions:max_width=4000,max_height=4000',
            ],
            'remove_image' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'price_cents.min' => 'O preço mínimo é R$ 0,50.',
            'price_cents.max' => 'O preço máximo é R$ 2.000,00.',
            'image.max' => 'A imagem pode ter no máximo 2 MB.',
            'image.mimes' => 'Envie uma imagem JPG, PNG ou WEBP.',
            'image.image' => 'Envie uma imagem JPG, PNG ou WEBP.',
            'image.dimensions' => 'A imagem pode ter no máximo 4000 x 4000 pixels.',
        ];
    }
}
