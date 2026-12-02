<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    /**
     * Cardápio de EXEMPLO (só entra se a tabela estiver vazia).
     * A dona / o dono edita sabores, preços e fotos em Painel > Cardápio.
     */
    public function run(): void
    {
        if (Product::query()->exists()) {
            return;
        }

        $products = [
            [
                'name' => 'Ninho com Morango',
                'category' => 'Clássicos',
                'price_cents' => 1400,
                'description' => 'Massa branca fofinha, creme de leite Ninho e morangos frescos em camadas.',
                'ingredients' => 'Massa branca, creme de leite Ninho, morango, chantilly',
            ],
            [
                'name' => 'Brigadeiro Gourmet',
                'category' => 'Clássicos',
                'price_cents' => 1300,
                'description' => 'Massa de chocolate úmida com brigadeiro cremoso feito no fogão e granulado.',
                'ingredients' => 'Massa de chocolate, brigadeiro, chocolate granulado',
            ],
            [
                'name' => 'Red Velvet',
                'category' => 'Especiais',
                'price_cents' => 1600,
                'description' => 'Massa aveludada vermelha com creme de cream cheese suave.',
                'ingredients' => 'Massa red velvet, creme de cream cheese, farelo de massa',
            ],
            [
                'name' => 'Cenoura com Chocolate',
                'category' => 'Clássicos',
                'price_cents' => 1200,
                'description' => 'O bolo de cenoura da vovó, coberto com ganache de chocolate meio amargo.',
                'ingredients' => 'Massa de cenoura, ganache de chocolate meio amargo',
            ],
            [
                'name' => 'Limão Siciliano',
                'category' => 'Frutados',
                'price_cents' => 1400,
                'description' => 'Massa cítrica com mousse leve de limão siciliano e raspas de casca.',
                'ingredients' => 'Massa de limão, mousse de limão siciliano, raspas de limão',
            ],
            [
                'name' => 'Maracujá com Chocolate Branco',
                'category' => 'Frutados',
                'price_cents' => 1500,
                'description' => 'Equilíbrio entre o azedinho do maracujá e a doçura do chocolate branco.',
                'ingredients' => 'Massa branca, mousse de maracujá, ganache de chocolate branco',
            ],
            [
                'name' => 'Prestígio',
                'category' => 'Especiais',
                'price_cents' => 1500,
                'description' => 'Massa de chocolate, brigadeiro branco e muito coco ralado.',
                'ingredients' => 'Massa de chocolate, brigadeiro branco, coco ralado',
            ],
            [
                'name' => 'Doce de Leite com Nozes',
                'category' => 'Especiais',
                'price_cents' => 1600,
                'description' => 'Doce de leite cremoso, massa amanteigada e nozes crocantes por cima.',
                'ingredients' => 'Massa amanteigada, doce de leite, nozes',
            ],
            [
                'name' => 'Banoffee',
                'category' => 'Especiais',
                'price_cents' => 1500,
                'description' => 'Banana, doce de leite, chantilly e um toque de canela.',
                'ingredients' => 'Massa de baunilha, banana, doce de leite, chantilly, canela',
            ],
            [
                'name' => 'Churros com Doce de Leite',
                'category' => 'Especiais',
                'price_cents' => 1400,
                'description' => 'Massa com canela, recheio de doce de leite e açúcar com canela.',
                'ingredients' => 'Massa de canela, doce de leite, açúcar e canela',
            ],
        ];

        foreach ($products as $index => $product) {
            Product::query()->create($product + [
                'is_active' => true,
                'sort_order' => ($index + 1) * 10,
            ]);
        }
    }
}
