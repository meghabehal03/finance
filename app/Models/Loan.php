<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Loan extends Model
{
    protected $fillable = [
        // Identifiers
        'file_number',
        'customer_id',
        // Customer Details
        'person_name',
        'last_name',
        'mobile',
        'alternate_mobile',
        'address',
        'city',
        'gender',
        'occupation',
        'aadhar_number',

        // Guarantor Details
        'guarantor_name',
        'guarantor_last_name',
        'guarantor_mobile',
        'guarantor_alternate_mobile',
        'guarantor_address',
        'guarantor_city',
        'guarantor_aadhar',
        'guarantor_occupation',

        // Loan Type & Collateral
        'loan_type',
        'collateral_details',
        'is_item_held',

        // Photos (Optional)
        'customer_photo',
        'collateral_photo',
        'aadhar_photo',

        // Amounts & Terms
        'loan_amount',
        'interest_rate',
        'duration_months',
        'monthly_installment',
        'total_payable',
        'total_paid',
        'pending_amount',

        // Dates, Status & Renewal
        'loan_date',
        'next_due_date',
        'end_date',
        'status',
        'notes',
        'parent_loan_id',
        'is_renewed',
    ];

    protected $casts = [
        'is_item_held'        => 'boolean',
        'is_renewed'          => 'boolean',
        'loan_amount'         => 'decimal:2',
        'interest_rate'       => 'decimal:2',
        'monthly_installment' => 'decimal:2',
        'total_payable'       => 'decimal:2',
        'total_paid'          => 'decimal:2',
        'pending_amount'      => 'decimal:2',
        'loan_date'           => 'date',
        'next_due_date'       => 'date',
        'end_date'            => 'date',
    ];

    public function installments()
    {
        return $this->hasMany(LoanInstallment::class)->orderBy('installment_no');
    }

    public function payments()
    {
        return $this->hasMany(Payment::class)->latest();
    }

    public function cheques()
    {
        return $this->hasMany(LoanCheque::class);
    }

    public function documents()
    {
        return $this->hasMany(LoanDocument::class);
    }

    public function parentLoan()
    {
        return $this->belongsTo(Loan::class, 'parent_loan_id');
    }

    public function renewedLoans()
    {
        return $this->hasMany(Loan::class, 'parent_loan_id');
    }
}
