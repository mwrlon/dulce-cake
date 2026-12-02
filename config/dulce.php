<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Conta da dona / do dono da confeitaria
    |--------------------------------------------------------------------------
    | Usada apenas pelo OwnerSeeder (php artisan db:seed). Se OWNER_PASSWORD
    | estiver vazio, uma senha forte é gerada e exibida uma única vez.
    */
    'owner' => [
        'name' => env('OWNER_NAME', 'Dulce Cake'),
        'email' => env('OWNER_EMAIL'),
        'password' => env('OWNER_PASSWORD'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Limites de segurança e de negócio
    |--------------------------------------------------------------------------
    */
    'order_code_prefix' => 'DC',
    'max_distinct_items' => 30,
    'max_quantity_per_item' => 50,
    'max_pending_orders_per_user' => 5,
    'max_advance_days' => 90,

    /*
    |--------------------------------------------------------------------------
    | Content-Security-Policy
    |--------------------------------------------------------------------------
    | Ativada por padrão fora do ambiente "local" (no modo local o Vite dev
    | server precisa carregar scripts de outra porta).
    */
    'csp_enabled' => env('DULCE_CSP', env('APP_ENV', 'production') !== 'local'),

    /*
    |--------------------------------------------------------------------------
    | Valores padrão das configurações editáveis no painel
    |--------------------------------------------------------------------------
    */
    'settings_defaults' => [
        'store_name' => 'Dulce Cake',
        'shop_open' => true,
        'min_lead_days' => 2,
        'pickup_address' => '',
        'pix_key' => '',
        'whatsapp' => '',
    ],
];
