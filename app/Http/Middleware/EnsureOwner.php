<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Garante que só a dona / o dono da confeitaria acesse o painel.
 * Deve rodar depois do middleware "auth".
 */
class EnsureOwner
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ! $user->isOwner()) {
            abort(403);
        }

        return $next($request);
    }
}
