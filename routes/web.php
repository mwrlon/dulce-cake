<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\Admin\NeighborhoodController as AdminNeighborhoodController;
use App\Http\Controllers\Api\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Api\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Api\Admin\ProductionController as AdminProductionController;
use App\Http\Controllers\Api\Admin\SettingsController as AdminSettingsController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ShopController;
use App\Http\Controllers\SpaController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API (JSON)
|--------------------------------------------------------------------------
| Estas rotas ficam no grupo "web" de propósito: a autenticação é por
| SESSÃO (cookie HttpOnly + SameSite) com proteção CSRF, e o React é servido
| pelo mesmo domínio. Nenhum token fica guardado no JavaScript do navegador.
*/
Route::prefix('api')->middleware('throttle:api')->group(function () {

    // Público
    Route::get('shop', [ShopController::class, 'show']);
    Route::get('products', [ProductController::class, 'index']);

    Route::prefix('auth')->group(function () {
        Route::post('register', [AuthController::class, 'register'])->middleware('throttle:register');
        Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');
        Route::post('logout', [AuthController::class, 'logout'])->middleware('auth');
        Route::get('me', [AuthController::class, 'me']);
    });

    // Cliente logado
    Route::middleware('auth')->group(function () {
        Route::put('account', [AccountController::class, 'update']);
        Route::put('account/password', [AccountController::class, 'password'])->middleware('throttle:login');

        Route::get('orders', [OrderController::class, 'index']);
        Route::post('orders', [OrderController::class, 'store'])->middleware('throttle:orders');
        Route::get('orders/{order}', [OrderController::class, 'show']);
        Route::post('orders/{order}/cancel', [OrderController::class, 'cancel']);

        // Painel da dona / do dono
        Route::prefix('admin')->middleware('owner')->group(function () {
            Route::get('dashboard', [AdminDashboardController::class, 'index']);
            Route::get('production', [AdminProductionController::class, 'index']);

            Route::get('orders', [AdminOrderController::class, 'index']);
            Route::get('orders/{order}', [AdminOrderController::class, 'show']);
            Route::patch('orders/{order}/status', [AdminOrderController::class, 'updateStatus']);
            Route::patch('orders/{order}/payment', [AdminOrderController::class, 'updatePayment']);

            Route::get('products', [AdminProductController::class, 'index']);
            Route::post('products', [AdminProductController::class, 'store']);
            // POST (e não PUT) porque o formulário envia arquivo (multipart).
            Route::post('products/{product}', [AdminProductController::class, 'update']);
            Route::delete('products/{product}', [AdminProductController::class, 'destroy']);

            Route::get('neighborhoods', [AdminNeighborhoodController::class, 'index']);
            Route::post('neighborhoods', [AdminNeighborhoodController::class, 'store']);
            Route::put('neighborhoods/{neighborhood}', [AdminNeighborhoodController::class, 'update']);
            Route::delete('neighborhoods/{neighborhood}', [AdminNeighborhoodController::class, 'destroy']);

            Route::get('settings', [AdminSettingsController::class, 'show']);
            Route::put('settings', [AdminSettingsController::class, 'update']);
        });
    });
});

/*
|--------------------------------------------------------------------------
| Aplicação React (SPA)
|--------------------------------------------------------------------------
| Qualquer outra URL devolve a página que carrega o React; quem decide a
| tela é o React Router. Caminhos /api/* inexistentes dão 404 em JSON.
*/
Route::get('/', SpaController::class);

Route::fallback(SpaController::class);
