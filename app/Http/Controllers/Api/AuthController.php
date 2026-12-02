<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        // "role" não é preenchível em massa: todo cadastro novo vira cliente.
        $user = User::query()->create($request->safe()->only(['name', 'email', 'phone', 'password']));

        Auth::login($user);
        $request->session()->regenerate();

        return response()->json([
            'user' => (new UserResource($user))->resolve($request),
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        if (! Auth::attempt($request->only('email', 'password'), $request->boolean('remember'))) {
            // Mesma mensagem para e-mail inexistente e senha errada (não revela qual existe).
            throw ValidationException::withMessages([
                'email' => 'E-mail ou senha incorretos.',
            ]);
        }

        // Novo id de sessão a cada login (protege contra session fixation).
        $request->session()->regenerate();

        return response()->json([
            'user' => (new UserResource($request->user()))->resolve($request),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Você saiu da sua conta.']);
    }

    /**
     * Devolve o usuário logado ou null (sem erro 401), para o front saber o estado inicial.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'user' => $user ? (new UserResource($user))->resolve($request) : null,
        ]);
    }
}
