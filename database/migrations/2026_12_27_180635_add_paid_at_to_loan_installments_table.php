<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
{
    Schema::table('loan_installments', function (Blueprint $table) {
        if (!Schema::hasColumn('loan_installments', 'paid_at')) {
            $table->timestamp('paid_at')->nullable()->after('status');
        }
    });
     Schema::table('loans', function (Blueprint $table) {
        if (!Schema::hasColumn('loans', 'is_renewed')) {
            $table->timestamp('is_renewed')->nullable()->after('status');
        }
    });
}

public function down(): void
{
    Schema::table('loan_installments', function (Blueprint $table) {
        if (Schema::hasColumn('loan_installments', 'paid_at')) {
            $table->dropColumn('paid_at');
        }
    });
     Schema::table('loans', function (Blueprint $table) {
        if (Schema::hasColumn('loans', 'is_renewed')) {
            $table->dropColumn('is_renewed');
        }
    });
}

   
};
