<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Loan;
use App\Models\LoanCheque;
use App\Models\LoanInstallment;
use App\Models\Payment;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ExcelController extends Controller
{
    /**
     * 1. Datewise Export to Excel-compatible CSV
     * GET /api/export/{type}?from=2026-12-01&to=2026-12-31
     */
    public function export(Request $request, string $type)
    {
        $allowed = ['loans', 'installments', 'payments', 'calling', 'cheques', 'template'];
        if (!in_array($type, $allowed, true)) {
            return response()->json(['message' => 'Invalid export type.'], 400);
        }

        $from = $request->query('from'); // YYYY-MM-DD (optional)
        $to   = $request->query('to');   // YYYY-MM-DD (optional)

        $dateSuffix = ($from || $to)
            ? '-' . ($from ?: 'start') . '-to-' . ($to ?: 'today')
            : '-' . date('Y-m-d');

        $filename = "jaspreet-finance-{$type}{$dateSuffix}.csv";
        $headers  = [
            'Content-Type'        => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ];

        $callback = function () use ($type, $from, $to) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");

            if ($type === 'template') {
                fputcsv($out, [
                    'Customer ID', 'First Name', 'Last Name', 'Mobile', 'Alt Mobile',
                    'City', 'Address', 'Gender', 'Occupation',
                    'Guarantor First Name', 'Guarantor Last Name', 'Guarantor Mobile', 'Guarantor City',
                    'Loan Type', 'Collateral Details', 'Loan Amount', 'Interest %', 'Duration Months', 'Loan Date (YYYY-MM-DD)'
                ]);
                fputcsv($out, [
                    'CUST-0001', 'Rajinder', 'Singh', '9876543210', '',
                    'Goraya', 'Main Bazaar', 'Male', 'Shopkeeper',
                    'Harpreet', 'Kaur', '9812345678', 'Goraya',
                    'Personal Loan', '', '50000', '4', '10', date('Y-m-d')
                ]);
            } elseif ($type === 'loans') {
                fputcsv($out, [
                    'File No', 'Customer ID', 'First Name', 'Last Name', 'Mobile', 'Alt Mobile',
                    'City', 'Address', 'Gender', 'Occupation',
                    'Guarantor First Name', 'Guarantor Last Name', 'Guarantor Mobile', 'Guarantor City',
                    'Loan Type', 'Collateral Details', 'Loan Amount', 'Interest %', 'Months',
                    'Monthly Installment', 'Total Payable', 'Total Paid', 'Pending Amount', 'Loan Date', 'Status'
                ]);

                $query = Loan::query()->latest();
                if ($from) $query->whereDate('loan_date', '>=', $from);
                if ($to)   $query->whereDate('loan_date', '<=', $to);

                foreach ($query->get() as $l) {
                    fputcsv($out, [
                        $l->file_number, $l->customer_id, $l->person_name, $l->last_name,
                        $l->mobile, $l->alternate_mobile, $l->city, $l->address,
                        $l->gender, $l->occupation,
                        $l->guarantor_name, $l->guarantor_last_name, $l->guarantor_mobile, $l->guarantor_city,
                        $l->loan_type, $l->collateral_details, $l->loan_amount, $l->interest_rate,
                        $l->duration_months, $l->monthly_installment, $l->total_payable,
                        $l->total_paid, $l->pending_amount, $l->loan_date?->format('Y-m-d'), $l->status,
                    ]);
                }
            } elseif ($type === 'installments') {
                fputcsv($out, [
                    'File No', 'Customer', 'Mobile', 'City',
                    'Installment No', 'Due Date', 'Amount', 'Paid Amount',
                    'Status', 'Payment Mode', 'Reference / UTR', 'Note'
                ]);

                $query = LoanInstallment::with('loan')->orderBy('due_date')->orderBy('installment_no');
                if ($from) $query->whereDate('due_date', '>=', $from);
                if ($to)   $query->whereDate('due_date', '<=', $to);

                foreach ($query->get() as $i) {
                    fputcsv($out, [
                        $i->loan?->file_number,
                        trim(($i->loan?->person_name ?? '') . ' ' . ($i->loan?->last_name ?? '')),
                        $i->loan?->mobile,
                        $i->loan?->city,
                        $i->installment_no,
                        $i->due_date?->format('Y-m-d'),
                        $i->amount,
                        $i->paid_amount,
                        $i->status,
                        $i->payment_mode,
                        $i->payment_reference,
                        $i->note,
                    ]);
                }
            } elseif ($type === 'payments') {
                fputcsv($out, [
                    'File No', 'Customer', 'Amount', 'Payment Date',
                    'Mode', 'UPI / UTR Reference', 'Received By', 'Note'
                ]);

                $query = Payment::with('loan')->latest('payment_date');
                if ($from) $query->whereDate('payment_date', '>=', $from);
                if ($to)   $query->whereDate('payment_date', '<=', $to);

                foreach ($query->get() as $p) {
                    fputcsv($out, [
                        $p->loan?->file_number,
                        trim(($p->loan?->person_name ?? '') . ' ' . ($p->loan?->last_name ?? '')),
                        $p->amount,
                        $p->payment_date?->format('Y-m-d'),
                        $p->payment_mode,
                        $p->upi_reference,
                        $p->received_by,
                        $p->note,
                    ]);
                }
            } elseif ($type === 'calling') {
                fputcsv($out, [
                    'File No', 'Customer', 'Mobile', 'Alt Mobile', 'City',
                    'Guarantor', 'Guarantor Mobile', 'Next Due Date', 'Pending Amount', 'Status'
                ]);

                $query = Loan::where('status', '!=', 'closed')
                    ->where('pending_amount', '>', 0)
                    ->orderBy('next_due_date', 'asc');
                if ($from) $query->whereDate('next_due_date', '>=', $from);
                if ($to)   $query->whereDate('next_due_date', '<=', $to);

                foreach ($query->get() as $l) {
                    fputcsv($out, [
                        $l->file_number,
                        trim($l->person_name . ' ' . $l->last_name),
                        $l->mobile,
                        $l->alternate_mobile,
                        $l->city,
                        trim($l->guarantor_name . ' ' . $l->guarantor_last_name),
                        $l->guarantor_mobile,
                        $l->next_due_date?->format('Y-m-d'),
                        $l->pending_amount,
                        $l->status,
                    ]);
                }
            } elseif ($type === 'cheques') {
                fputcsv($out, [
                    'File No', 'Customer', 'Cheque Number', 'Bank Name',
                    'Amount', 'Cheque Date', 'Status'
                ]);

                $query = LoanCheque::with('loan')->latest('cheque_date');
                if ($from) $query->whereDate('cheque_date', '>=', $from);
                if ($to)   $query->whereDate('cheque_date', '<=', $to);

                foreach ($query->get() as $c) {
                    fputcsv($out, [
                        $c->loan?->file_number,
                        trim(($c->loan?->person_name ?? '') . ' ' . ($c->loan?->last_name ?? '')),
                        $c->cheque_number,
                        $c->bank_name,
                        $c->amount,
                        $c->cheque_date?->format('Y-m-d'),
                        $c->status,
                    ]);
                }
            }

            fclose($out);
        };

        return response()->stream($callback, 200, $headers);
    }

    /**
     * 2. Datewise Loan Import from CSV
     * POST /api/import/loans
     * Optional field: default_date (used if a row's Loan Date column is empty)
     */
    public function importLoans(Request $request)
    {
        $request->validate([
            'file'         => 'required|file|mimes:csv,txt|max:5120',
            'default_date' => 'nullable|date',
        ]);

        $fallbackDate = $request->filled('default_date')
            ? Carbon::parse($request->default_date)
            : Carbon::today();

        $handle = fopen($request->file('file')->getRealPath(), 'r');
        fgetcsv($handle); // Skip header row

        $imported = 0;

        DB::transaction(function () use ($handle, $fallbackDate, &$imported) {
            while (($row = fgetcsv($handle)) !== false) {
                $firstName = trim($row[1] ?? '');
                $mobile    = trim($row[3] ?? '');

                if ($firstName === '' || $mobile === '') {
                    continue;
                }

                $nextId     = (Loan::max('id') ?? 0) + 1;
                $fileNo     = 'JF-' . str_pad($nextId, 4, '0', STR_PAD_LEFT);
                $customerId = trim($row[0] ?? '') ?: ('CUST-' . str_pad($nextId, 4, '0', STR_PAD_LEFT));

                $amount       = max(0, (float) ($row[15] ?? 0));
                $rate         = max(0, (float) ($row[16] ?? 4));
                $months       = max(1, (int) ($row[17] ?? 10));
                $totalPayable = $amount + ($amount * ($rate / 100) * $months);
                $monthlyKist  = round($totalPayable / $months, 2);

                $rawDate  = trim($row[18] ?? '');
                $loanDate = $rawDate !== '' ? Carbon::parse($rawDate) : $fallbackDate->copy();

                $loan = Loan::create([
                    'file_number'         => $fileNo,
                    'customer_id'         => $customerId,
                    'person_name'         => $firstName,
                    'last_name'           => $row[2] ?? null,
                    'mobile'              => $mobile,
                    'alternate_mobile'    => $row[4] ?? null,
                    'city'                => $row[5] ?? null,
                    'address'             => $row[6] ?? null,
                    'gender'              => $row[7] ?? null,
                    'occupation'          => $row[8] ?? null,
                    'guarantor_name'      => $row[9] ?: 'N/A',
                    'guarantor_last_name' => $row[10] ?? null,
                    'guarantor_mobile'    => $row[11] ?? null,
                    'guarantor_city'      => $row[12] ?? null,
                    'loan_type'           => $row[13] ?: 'Personal Loan',
                    'collateral_details'  => $row[14] ?? null,
                    'loan_amount'         => $amount,
                    'interest_rate'       => $rate,
                    'duration_months'     => $months,
                    'monthly_installment' => $monthlyKist,
                    'total_payable'       => $totalPayable,
                    'total_paid'          => 0,
                    'pending_amount'      => $totalPayable,
                    'loan_date'           => $loanDate,
                    'next_due_date'       => $loanDate->copy()->addMonth(),
                    'end_date'            => $loanDate->copy()->addMonths($months),
                    'status'              => 'active',
                ]);

                for ($i = 1; $i <= $months; $i++) {
                    LoanInstallment::create([
                        'loan_id'        => $loan->id,
                        'installment_no' => $i,
                        'due_date'       => $loanDate->copy()->addMonths($i),
                        'amount'         => $monthlyKist,
                        'status'         => 'pending',
                    ]);
                }

                $imported++;
            }
        });

        fclose($handle);

        return response()->json([
            'message' => "{$imported} loans imported successfully!",
            'count'   => $imported,
        ]);
    }
}
