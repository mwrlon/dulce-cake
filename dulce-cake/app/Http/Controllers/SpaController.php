<?php

namespace App\Http\Controllers;

use Illuminate\Contracts\View\View;
use Illuminate\Http\Request;

/**
 * Devolve a página que carrega a aplicação React. Quem decide a tela é o
 * React Router. Caminhos /api/* inexistentes respondem 404 em JSON (via
 * handler de exceções) em vez de devolver essa página.
 *
 * É um controller (e não uma closure) para o `php artisan route:cache` funcionar.
 */
class SpaController extends Controller
{
    public function __invoke(Request $request): View
    {
        abort_if($request->is('api', 'api/*'), 404);

        return view('app');
    }
}
