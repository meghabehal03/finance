<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LoanCheque extends Model
{
    protected $fillable = ['loan_id', 'cheque_number', 'bank_name', 'amount', 'cheque_date', 'status'];
    protected $casts = ['cheque_date' => 'date'];
}
