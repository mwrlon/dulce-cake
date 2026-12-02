<?php

use App\Http\Middleware\EnsureOwner;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Session\TokenMismatchException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->trustProxies(at: '*');
        $middleware->alias([
            'owner' => EnsureOwner::class,
        ]);

        $middleware->web(append: [
            SecurityHeaders::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api', 'api/*') || $request->expectsJson(),
        );

        // Não logado: 401 em JSON (o React leva a pessoa para a tela de login).
        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if ($request->is('api', 'api/*')) {
                return response()->json(['message' => 'Faça login para continuar.'], 401);
            }
        });

        // Registro não encontrado (ex.: pedido que não existe) e sessão/CSRF expirados.
        $exceptions->render(function (ModelNotFoundException $e, Request $request) {
            if ($request->is('api', 'api/*')) {
                return response()->json(['message' => 'Não encontramos o que você procurava.'], 404);
            }
        });

        $exceptions->render(function (TokenMismatchException $e, Request $request) {
            if ($request->is('api', 'api/*')) {
                return response()->json(['message' => 'Sua sessão expirou. Recarregue a página e tente de novo.'], 419);
            }
        });

        // Erros HTTP da API com mensagens em português e sem vazar detalhes internos.
        $exceptions->render(function (HttpExceptionInterface $e, Request $request) {
            if (! $request->is('api', 'api/*')) {
                return null;
            }

            $status = $e->getStatusCode();

            $message = match ($status) {
                403 => 'Você não tem permissão para fazer isso.',
                404 => 'Não encontramos o que você procurava.',
                405 => 'Ação não permitida.',
                419 => 'Sua sessão expirou. Recarregue a página e tente de novo.',
                429 => 'Muitas tentativas em pouco tempo. Aguarde um instante e tente de novo.',
                503 => 'Estamos em manutenção rápida. Volte em instantes.',
                default => 'Não foi possível concluir. Tente novamente.',
            };

            return response()->json(['message' => $message], $status, $e->getHeaders());
        });
    })->create();
