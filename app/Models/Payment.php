<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    protected $fillable = [
        'loan_id',
        'amount',
        'payment_date',
        'payment_mode', // Cash, UPI, Bank, Cheque
        'upi_reference', // UTR / Ref No
        'received_by',
        'note',
    ];

    protected $casts = [
        'amount'       => 'decimal:2',
        'payment_date' => 'date',
    ];

    public function loan()
    {
        return $this->belongsTo(Loan::class);
    }
}
