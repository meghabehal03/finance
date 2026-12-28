<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Complete loans table columns
        Schema::table('loans', function (Blueprint $table) {
            if (!Schema::hasColumn('loans', 'file_number')) {
                $table->string('file_number')->nullable()->unique();
            }
            if (!Schema::hasColumn('loans', 'customer_id')) {
                $table->string('customer_id')->nullable();
            }
            if (!Schema::hasColumn('loans', 'person_name')) {
                $table->string('person_name');
            }
          if (!Schema::hasColumn('loans', 'last_name')) {
    $table->string('last_name')->nullable()->after('person_name');
}

            if (!Schema::hasColumn('loans', 'mobile')) {
                $table->string('mobile', 20);
            }
            if (!Schema::hasColumn('loans', 'alternate_mobile')) {
                $table->string('alternate_mobile', 20)->nullable();
            }
            if (!Schema::hasColumn('loans', 'city')) {
                $table->string('city')->nullable();
            }
            if (!Schema::hasColumn('loans', 'address')) {
                $table->text('address')->nullable();
            }
            if (!Schema::hasColumn('loans', 'gender')) {
                $table->string('gender', 20)->nullable();
            }
            if (!Schema::hasColumn('loans', 'occupation')) {
                $table->string('occupation')->nullable();
            }
            if (!Schema::hasColumn('loans', 'aadhar_number')) {
                $table->string('aadhar_number', 20)->nullable();
            }

            // Guarantor details
            if (!Schema::hasColumn('loans', 'guarantor_name')) {
                $table->string('guarantor_name')->nullable();
            }
            if (!Schema::hasColumn('loans', 'guarantor_last_name')) {
                $table->string('guarantor_last_name')->nullable();
            }
            if (!Schema::hasColumn('loans', 'guarantor_mobile')) {
                $table->string('guarantor_mobile', 20)->nullable();
            }
            if (!Schema::hasColumn('loans', 'guarantor_alternate_mobile')) {
                $table->string('guarantor_alternate_mobile', 20)->nullable();
            }
            if (!Schema::hasColumn('loans', 'guarantor_city')) {
                $table->string('guarantor_city')->nullable();
            }
            if (!Schema::hasColumn('loans', 'guarantor_address')) {
                $table->text('guarantor_address')->nullable();
            }
            if (!Schema::hasColumn('loans', 'guarantor_aadhar')) {
                $table->string('guarantor_aadhar', 20)->nullable();
            }
            if (!Schema::hasColumn('loans', 'guarantor_occupation')) {
                $table->string('guarantor_occupation')->nullable();
            }

            // Loan details
            if (!Schema::hasColumn('loans', 'loan_type')) {
                $table->string('loan_type')->default('Personal Loan');
            }
            if (!Schema::hasColumn('loans', 'collateral_details')) {
                $table->text('collateral_details')->nullable();
            }
            if (!Schema::hasColumn('loans', 'is_item_held')) {
                $table->boolean('is_item_held')->default(false);
            }
            if (!Schema::hasColumn('loans', 'loan_amount')) {
                $table->decimal('loan_amount', 12, 2)->default(0);
            }
            if (!Schema::hasColumn('loans', 'interest_rate')) {
                $table->decimal('interest_rate', 5, 2)->default(0);
            }
            if (!Schema::hasColumn('loans', 'duration_months')) {
                $table->integer('duration_months')->default(1);
            }
            if (!Schema::hasColumn('loans', 'monthly_installment')) {
                $table->decimal('monthly_installment', 12, 2)->default(0);
            }
            if (!Schema::hasColumn('loans', 'total_payable')) {
                $table->decimal('total_payable', 12, 2)->default(0);
            }
            if (!Schema::hasColumn('loans', 'total_paid')) {
                $table->decimal('total_paid', 12, 2)->default(0);
            }
            if (!Schema::hasColumn('loans', 'pending_amount')) {
                $table->decimal('pending_amount', 12, 2)->default(0);
            }
            if (!Schema::hasColumn('loans', 'loan_date')) {
                $table->date('loan_date')->nullable();
            }
            if (!Schema::hasColumn('loans', 'next_due_date')) {
                $table->date('next_due_date')->nullable();
            }
            if (!Schema::hasColumn('loans', 'end_date')) {
                $table->date('end_date')->nullable();
            }
            if (!Schema::hasColumn('loans', 'status')) {
                $table->string('status')->default('active');
            }
        });

        // 2. Multiple Cheques per loan
        if (!Schema::hasTable('loan_cheques')) {
            Schema::create('loan_cheques', function (Blueprint $table) {
                $table->id();
                $table->foreignId('loan_id')->constrained('loans')->onDelete('cascade');
                $table->string('cheque_number');
                $table->string('bank_name')->nullable();
                $table->decimal('amount', 12, 2)->nullable();
                $table->date('cheque_date')->nullable();
                $table->string('status')->default('held');
                $table->timestamps();
            });
        }

        // 3. Multiple Images/Documents per loan
        if (!Schema::hasTable('loan_documents')) {
            Schema::create('loan_documents', function (Blueprint $table) {
                $table->id();
                $table->foreignId('loan_id')->constrained('loans')->onDelete('cascade');
                $table->string('category')->default('other');
                $table->string('label')->nullable();
                $table->string('file_path');
                $table->timestamps();
            });
        }

        // 4. Complete payments table columns
        if (Schema::hasTable('payments')) {
            Schema::table('payments', function (Blueprint $table) {
                if (!Schema::hasColumn('payments', 'loan_id')) {
                    $table->foreignId('loan_id')->constrained('loans')->onDelete('cascade');
                }
                if (!Schema::hasColumn('payments', 'amount')) {
                    $table->decimal('amount', 12, 2)->default(0);
                }
                if (!Schema::hasColumn('payments', 'payment_date')) {
                    $table->date('payment_date')->nullable();
                }
                if (!Schema::hasColumn('payments', 'payment_mode')) {
                    $table->string('payment_mode')->default('Cash');
                }
                if (!Schema::hasColumn('payments', 'upi_reference')) {
                    $table->string('upi_reference')->nullable();
                }
                if (!Schema::hasColumn('payments', 'received_by')) {
                    $table->string('received_by')->nullable();
                }
                if (!Schema::hasColumn('payments', 'note')) {
                    $table->string('note')->nullable();
                }
            });
        }

        // 5. Complete loan_installments table columns
        if (Schema::hasTable('loan_installments')) {
            Schema::table('loan_installments', function (Blueprint $table) {
                if (!Schema::hasColumn('loan_installments', 'loan_id')) {
                    $table->foreignId('loan_id')->constrained('loans')->onDelete('cascade');
                }
                if (!Schema::hasColumn('loan_installments', 'installment_no')) {
                    $table->integer('installment_no')->default(1);
                }
                if (!Schema::hasColumn('loan_installments', 'due_date')) {
                    $table->date('due_date')->nullable();
                }
                if (!Schema::hasColumn('loan_installments', 'amount')) {
                    $table->decimal('amount', 12, 2)->default(0);
                }
                if (!Schema::hasColumn('loan_installments', 'paid_amount')) {
                    $table->decimal('paid_amount', 12, 2)->default(0);
                }
                if (!Schema::hasColumn('loan_installments', 'status')) {
                    $table->string('status')->default('pending');
                }
                if (!Schema::hasColumn('loan_installments', 'payment_mode')) {
                    $table->string('payment_mode')->nullable();
                }
                if (!Schema::hasColumn('loan_installments', 'payment_reference')) {
                    $table->string('payment_reference')->nullable();
                }
                if (!Schema::hasColumn('loan_installments', 'note')) {
                    $table->string('note')->nullable();
                }
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('loan_documents');
        Schema::dropIfExists('loan_cheques');
    }
};
