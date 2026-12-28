<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LoanInstallment extends Model
{
    protected $fillable = [
        'loan_id',
        'installment_no',
        'due_date',
        'amount',
        'paid_amount',
        'status', // pending, partial, paid, overdue
        'payment_mode', // Cash, UPI, Bank, Cheque
        'payment_reference', // UTR / Ref No
        'note',
        'paid_at',
    ];

    protected $casts = [
        'due_date'    => 'date',
        'amount'      => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'paid_at'     => 'datetime',
    ];

    public function loan()
    {
        return $this->belongsTo(Loan::class);
    }
}
