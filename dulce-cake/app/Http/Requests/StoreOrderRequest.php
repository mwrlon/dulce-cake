<?php

namespace App\Http\Requests;

use App\Enums\DeliveryType;
use App\Enums\PaymentMethod;
use App\Support\ShopSettings;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'phone' => preg_replace('/\D+/', '', (string) $this->input('phone')),
        ]);
    }

    /**
     * Repare que NÃO existe nenhum campo de preço, taxa ou total aqui:
     * tudo isso é calculado no servidor (OrderService).
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $settings = app(ShopSettings::class);
        $min = $settings->earliestDate()->toDateString();
        $max = $settings->latestDate()->toDateString();

        return [
            'items' => ['required', 'array', 'min:1', 'max:'.(int) config('dulce.max_distinct_items')],
            'items.*.product_id' => ['required', 'integer', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:'.(int) config('dulce.max_quantity_per_item')],

            'delivery_type' => ['required', Rule::enum(DeliveryType::class)],
            'neighborhood_id' => ['required_if:delivery_type,delivery', 'nullable', 'integer'],
            'street' => ['required_if:delivery_type,delivery', 'nullable', 'string', 'max:160'],
            'number' => ['required_if:delivery_type,delivery', 'nullable', 'string', 'max:20'],
            'complement' => ['nullable', 'string', 'max:80'],
            'reference' => ['nullable', 'string', 'max:160'],

            'delivery_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:'.$min, 'before_or_equal:'.$max],

            'payment_method' => ['required', Rule::enum(PaymentMethod::class)],
            'change_for_cents' => ['nullable', 'integer', 'min:0', 'max:10000000'],

            'phone' => ['required', 'regex:/^\d{10,11}$/'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        $days = app(ShopSettings::class)->minLeadDays();
        $advance = (int) config('dulce.max_advance_days');

        return [
            'items.required' => 'Adicione pelo menos um bolo de pote ao pedido.',
            'items.min' => 'Adicione pelo menos um bolo de pote ao pedido.',
            'delivery_date.after_or_equal' => $days > 0
                ? "As encomendas precisam de pelo menos {$days} dia(s) de antecedência."
                : 'A data da encomenda não pode estar no passado.',
            'delivery_date.before_or_equal' => "Só aceitamos encomendas para os próximos {$advance} dias.",
            'delivery_date.date_format' => 'Escolha uma data válida.',
            'neighborhood_id.required_if' => 'Escolha o bairro da entrega.',
            'street.required_if' => 'Informe a rua para a entrega.',
            'number.required_if' => 'Informe o número (ou S/N).',
            'phone.regex' => 'Informe um celular válido com DDD, por exemplo (51) 99999-9999.',
        ];
    }
}
