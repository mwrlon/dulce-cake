<?php

namespace Database\Seeders;

use App\Models\Neighborhood;
use Illuminate\Database\Seeder;

class NeighborhoodSeeder extends Seeder
{
    /**
     * Bairros de EXEMPLO (só entram se a tabela estiver vazia).
     * A dona / o dono ajusta nomes e taxas em Painel > Entregas.
     */
    public function run(): void
    {
        if (Neighborhood::query()->exists()) {
            return;
        }

        $examples = [
            ['name' => 'Centro', 'fee_cents' => 500],
            ['name' => 'Jardim das Flores', 'fee_cents' => 700],
            ['name' => 'Vila Nova', 'fee_cents' => 800],
            ['name' => 'Bairro Alto', 'fee_cents' => 1000],
            ['name' => 'Zona Rural', 'fee_cents' => 1500],
        ];

        foreach ($examples as $neighborhood) {
            Neighborhood::query()->create($neighborhood + ['is_active' => true]);
        }
    }
}
