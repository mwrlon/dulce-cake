<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class OwnerSeeder extends Seeder
{
    /**
     * Cria a conta da dona / do dono (OWNER_EMAIL / OWNER_PASSWORD no .env).
     * Se a conta já existir, a senha dela NÃO é alterada.
     */
    public function run(): void
    {
        $email = strtolower(trim((string) config('dulce.owner.email')));

        if ($email === '') {
            $this->command?->warn('OWNER_EMAIL não definido no .env: conta do(a) dono(a) não foi criada.');

            return;
        }

        $existing = User::query()->where('email', $email)->first();

        if ($existing) {
            if (! $existing->isOwner()) {
                $existing->role = User::ROLE_OWNER;
                $existing->save();
            }

            $this->command?->info("Conta do(a) dono(a) já existe: {$email}");

            return;
        }

        $password = (string) config('dulce.owner.password');
        $generated = false;

        if ($password === '') {
            $password = Str::password(16, symbols: false);
            $generated = true;
        }

        $owner = new User([
            'name' => (string) config('dulce.owner.name'),
            'email' => $email,
            'password' => $password,
        ]);
        $owner->role = User::ROLE_OWNER;
        $owner->email_verified_at = now();
        $owner->save();

        $this->command?->info("Conta do(a) dono(a) criada: {$email}");

        if ($generated) {
            $this->command?->warn("Senha gerada (anote agora, ela não será exibida de novo): {$password}");
        }
    }
}
