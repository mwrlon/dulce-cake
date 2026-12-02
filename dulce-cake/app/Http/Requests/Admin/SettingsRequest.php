<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class SettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('whatsapp')) {
            $digits = preg_replace('/\D+/', '', (string) $this->input('whatsapp'));

            $this->merge(['whatsapp' => $digits === '' ? null : $digits]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'store_name' => ['required', 'string', 'max:60'],
            'shop_open' => ['required', 'boolean'],
            'min_lead_days' => ['required', 'integer', 'min:0', 'max:14'],
            'pickup_address' => ['nullable', 'string', 'max:255'],
            'pix_key' => ['nullable', 'string', 'max:140'],
            'whatsapp' => ['nullable', 'regex:/^\d{10,13}$/'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'whatsapp.regex' => 'Informe o WhatsApp com DDD, por exemplo (51) 99999-9999.',
        ];
    }
}
