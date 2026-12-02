<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            // Código público e não sequencial (ex.: DC-7K3M9Q) para não expor ids.
            $table->string('code', 16)->unique();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();

            // Cópias dos dados do cliente no momento do pedido.
            $table->string('customer_name', 100);
            $table->string('customer_phone', 20);

            $table->string('delivery_type', 10);
            $table->foreignId('neighborhood_id')->nullable()->constrained()->nullOnDelete();
            $table->string('neighborhood_name', 120)->nullable();
            $table->string('street', 160)->nullable();
            $table->string('number', 20)->nullable();
            $table->string('complement', 80)->nullable();
            $table->string('reference', 160)->nullable();

            $table->date('delivery_date');

            $table->string('payment_method', 10);
            $table->unsignedInteger('change_for_cents')->nullable();
            $table->string('payment_status', 10)->default('unpaid');

            $table->string('status', 15)->default('pending');

            $table->unsignedInteger('subtotal_cents');
            $table->unsignedInteger('delivery_fee_cents')->default(0);
            $table->unsignedInteger('total_cents');

            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['status', 'delivery_date']);
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
