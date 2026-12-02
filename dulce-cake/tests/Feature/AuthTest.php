<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private function registerPayload(array $overrides = []): array
    {
        return $overrides + [
            'name' => 'Maria da Silva',
            'email' => 'Maria@Example.com',
            'phone' => '(51) 99999-9999',
            'password' => 'Senha1234',
            'password_confirmation' => 'Senha1234',
        ];
    }

    public function test_guest_gets_null_user_from_me_endpoint(): void
    {
        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJson(['user' => null]);
    }

    public function test_customer_can_register_and_is_logged_in(): void
    {
        $response = $this->postJson('/api/auth/register', $this->registerPayload());

        $response->assertCreated()
            ->assertJsonPath('user.email', 'maria@example.com')
            ->assertJsonPath('user.role', 'customer')
            ->assertJsonPath('user.phone', '51999999999');

        $this->assertAuthenticated();
        $this->assertDatabaseHas('users', ['email' => 'maria@example.com', 'role' => 'customer']);
    }

    public function test_registration_can_never_create_an_owner(): void
    {
        $this->postJson('/api/auth/register', $this->registerPayload(['role' => 'owner']))
            ->assertCreated()
            ->assertJsonPath('user.role', 'customer');

        $this->assertSame(0, User::query()->where('role', 'owner')->count());
    }

    public function test_registration_validates_input(): void
    {
        $this->postJson('/api/auth/register', $this->registerPayload([
            'email' => 'nao-e-email',
            'phone' => '123',
            'password' => 'curta',
            'password_confirmation' => 'diferente',
        ]))->assertStatus(422)->assertJsonValidationErrors(['email', 'phone', 'password']);
    }

    public function test_registration_rejects_duplicate_email(): void
    {
        User::factory()->create(['email' => 'maria@example.com']);

        $this->postJson('/api/auth/register', $this->registerPayload())
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_user_can_login(): void
    {
        User::factory()->create(['email' => 'ana@example.com']);

        $this->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'Senha1234'])
            ->assertOk()
            ->assertJsonPath('user.email', 'ana@example.com');

        $this->assertAuthenticated();
    }

    public function test_user_can_logout(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->postJson('/api/auth/logout')->assertOk();

        $this->assertGuest();
    }

    public function test_login_fails_with_wrong_password_and_hides_which_part_is_wrong(): void
    {
        User::factory()->create(['email' => 'ana@example.com']);

        $wrongPassword = $this->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'errada123']);
        $unknownEmail = $this->postJson('/api/auth/login', ['email' => 'ninguem@example.com', 'password' => 'errada123']);

        $wrongPassword->assertStatus(422)->assertJsonPath('errors.email.0', 'E-mail ou senha incorretos.');
        $unknownEmail->assertStatus(422)->assertJsonPath('errors.email.0', 'E-mail ou senha incorretos.');
        $this->assertGuest();
    }

    public function test_login_is_rate_limited(): void
    {
        User::factory()->create(['email' => 'ana@example.com']);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'errada123'])
                ->assertStatus(422);
        }

        $this->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'errada123'])
            ->assertStatus(429);
    }

    public function test_customer_can_update_profile_and_password(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->putJson('/api/account', ['name' => 'Novo Nome', 'phone' => '(11) 98888-7777'])
            ->assertOk()
            ->assertJsonPath('user.name', 'Novo Nome')
            ->assertJsonPath('user.phone', '11988887777');

        $this->actingAs($user)
            ->putJson('/api/account/password', [
                'current_password' => 'senha-errada1',
                'password' => 'NovaSenha123',
                'password_confirmation' => 'NovaSenha123',
            ])->assertStatus(422)->assertJsonValidationErrors(['current_password']);

        $this->actingAs($user)
            ->putJson('/api/account/password', [
                'current_password' => 'Senha1234',
                'password' => 'NovaSenha123',
                'password_confirmation' => 'NovaSenha123',
            ])->assertOk();
    }
}
