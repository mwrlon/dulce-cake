<?php

namespace App\Support;

use App\Models\Setting;
use Carbon\Carbon;

/**
 * Configurações da confeitaria editáveis pelo painel (tabela settings).
 */
class ShopSettings
{
    /**
     * @return array{store_name: string, shop_open: bool, min_lead_days: int, pickup_address: string, pix_key: string, whatsapp: string}
     */
    public function all(): array
    {
        $defaults = config('dulce.settings_defaults');
        $stored = Setting::query()->pluck('value', 'key')->all();

        return [
            'store_name' => (string) ($stored['store_name'] ?? $defaults['store_name']),
            'shop_open' => array_key_exists('shop_open', $stored)
                ? $stored['shop_open'] === '1'
                : (bool) $defaults['shop_open'],
            'min_lead_days' => (int) ($stored['min_lead_days'] ?? $defaults['min_lead_days']),
            'pickup_address' => (string) ($stored['pickup_address'] ?? $defaults['pickup_address']),
            'pix_key' => (string) ($stored['pix_key'] ?? $defaults['pix_key']),
            'whatsapp' => (string) ($stored['whatsapp'] ?? $defaults['whatsapp']),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function update(array $data): array
    {
        $allowed = ['store_name', 'shop_open', 'min_lead_days', 'pickup_address', 'pix_key', 'whatsapp'];

        foreach (array_intersect_key($data, array_flip($allowed)) as $key => $value) {
            if (is_bool($value)) {
                $value = $value ? '1' : '0';
            }

            Setting::query()->updateOrCreate(
                ['key' => $key],
                ['value' => $value === null ? '' : (string) $value],
            );
        }

        return $this->all();
    }

    public function isOpen(): bool
    {
        return $this->all()['shop_open'];
    }

    public function minLeadDays(): int
    {
        return $this->all()['min_lead_days'];
    }

    public function pixKey(): ?string
    {
        $key = $this->all()['pix_key'];

        return $key !== '' ? $key : null;
    }

    /**
     * Primeira data em que o cliente pode agendar a entrega.
     */
    public function earliestDate(): Carbon
    {
        return Carbon::today()->addDays($this->minLeadDays());
    }

    public function latestDate(): Carbon
    {
        return Carbon::today()->addDays((int) config('dulce.max_advance_days'));
    }
}
