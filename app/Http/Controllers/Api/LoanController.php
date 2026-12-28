<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Loan;
use App\Models\LoanInstallment;
use App\Models\Payment;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class LoanController extends Controller
{
    /**
     * 1. Dashboard Summary Numbers
     * GET /api/dashboard/stats
     */
    public function dashboardStats()
    {
        $today = Carbon::today();

        // Automatically mark past-due pending installments as overdue
        LoanInstallment::where('status', 'pending')
            ->whereDate('due_date', '<', $today)
            ->update(['status' => 'overdue']);

        return response()->json([
            'daily_collection'     => (float) Payment::whereDate('payment_date', $today)->sum('amount'),
            'monthly_collection'   => (float) Payment::whereYear('payment_date', $today->year)
                                                ->whereMonth('payment_date', $today->month)
                                                ->sum('amount'),
            'total_collection'     => (float) Payment::sum('amount'),
            'total_loan_given'     => (float) Loan::sum('loan_amount'),
            'total_pending'        => (float) Loan::where('status', '!=', 'closed')->sum('pending_amount'),
            'pending_installments' => LoanInstallment::whereIn('status', ['pending', 'overdue', 'partial'])->count(),
            'overdue_count'        => Loan::whereHas('installments', fn ($q) => $q->where('status', 'overdue'))->count(),
        ]);
    }

    /**
     * 2. Get All Loans (with search & type filter)
     * GET /api/loans
     */
    public function index(Request $request)
    {
        $query = Loan::with(['installments', 'payments', 'cheques', 'documents'])->latest();

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('person_name', 'like', "%{$s}%")
                  ->orWhere('last_name', 'like', "%{$s}%")
                  ->orWhere('customer_id', 'like', "%{$s}%")
                  ->orWhere('file_number', 'like', "%{$s}%")
                  ->orWhere('mobile', 'like', "%{$s}%")
                  ->orWhere('alternate_mobile', 'like', "%{$s}%")
                  ->orWhere('city', 'like', "%{$s}%")
                  ->orWhereHas('cheques', fn ($cq) => $cq->where('cheque_number', 'like', "%{$s}%"));
            });
        }

        if ($request->filled('loan_type') && $request->loan_type !== 'All') {
            $query->where('loan_type', $request->loan_type);
        }

        return response()->json($query->get());
    }

    /**
     * 3. Create New Loan + Auto Installments + Cheques (supports blank cheques) + Multiple Photos
     * POST /api/loans
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'person_name'      => 'required|string|max:150',
            'mobile'           => 'required|string|max:15',
            'loan_type'        => 'required|string|max:50',
            'loan_amount'      => 'required|numeric|min:1',
            'interest_rate'    => 'required|numeric|min:0',
            'duration_months'  => 'required|integer|min:1',
            'loan_date'        => 'nullable|date',

            // Optional single photos
            'customer_photo'   => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'collateral_photo' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'aadhar_photo'     => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',

            // Optional multiple photos
            'cheque_images.*'  => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'other_images.*'   => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        return DB::transaction(function () use ($request, $validated) {
            // --- Loan Math (Flat monthly interest) ---
            $amount          = (float) $validated['loan_amount'];
            $rate            = (float) $validated['interest_rate'];
            $months          = (int) $validated['duration_months'];
            $monthlyInterest = $amount * ($rate / 100);
            $totalPayable    = $amount + ($monthlyInterest * $months);
            $monthlyKist     = round($totalPayable / $months, 2);

            // --- Dates ---
            $loanDate    = $request->filled('loan_date') ? Carbon::parse($request->loan_date) : Carbon::today();
            $nextDueDate = $loanDate->copy()->addMonth();
            $endDate     = $loanDate->copy()->addMonths($months);

            // --- Auto File No & Customer ID ---
            $nextId     = (Loan::max('id') ?? 0) + 1;
            $fileNo     = 'JF-' . str_pad($nextId, 4, '0', STR_PAD_LEFT);
            $customerId = $request->customer_id ?: ('CUST-' . str_pad($nextId, 4, '0', STR_PAD_LEFT));

            $data = [
                'file_number'                => $fileNo,
                'customer_id'                => $customerId,

                // Customer
                'person_name'                => $validated['person_name'],
                'last_name'                  => $request->last_name,
                'mobile'                     => $validated['mobile'],
                'alternate_mobile'           => $request->alternate_mobile,
                'address'                    => $request->address,
                'city'                       => $request->city,
                'gender'                     => $request->gender,
                'occupation'                 => $request->occupation,
                'aadhar_number'              => $request->aadhar_number,

                // Guarantor
                'guarantor_name'             => $request->guarantor_name ?: 'N/A',
                'guarantor_last_name'        => $request->guarantor_last_name,
                'guarantor_mobile'           => $request->guarantor_mobile,
                'guarantor_alternate_mobile' => $request->guarantor_alternate_mobile,
                'guarantor_address'          => $request->guarantor_address,
                'guarantor_city'             => $request->guarantor_city,
                'guarantor_aadhar'           => $request->guarantor_aadhar,
                'guarantor_occupation'       => $request->guarantor_occupation,

                // Collateral
                'loan_type'                  => $validated['loan_type'],
                'collateral_details'         => $request->collateral_details,
                'is_item_held'               => filter_var($request->input('is_item_held'), FILTER_VALIDATE_BOOLEAN),

                // Financials
                'loan_amount'                => $amount,
                'interest_rate'              => $rate,
                'duration_months'            => $months,
                'monthly_installment'        => $monthlyKist,
                'total_payable'              => $totalPayable,
                'total_paid'                 => 0,
                'pending_amount'             => $totalPayable,

                // Dates & Status
                'loan_date'                  => $loanDate,
                'next_due_date'              => $nextDueDate,
                'end_date'                   => $endDate,
                'status'                     => 'active',
                'notes'                      => $request->notes,
            ];

            // --- Save single optional photos ---
            foreach (['customer_photo', 'collateral_photo', 'aadhar_photo'] as $field) {
                if ($request->hasFile($field)) {
                    $data[$field] = $request->file($field)->store("loans/{$field}", 'public');
                }
            }

            $loan = Loan::create($data);

            // --- Auto-generate monthly installments ---
            for ($i = 1; $i <= $months; $i++) {
                LoanInstallment::create([
                    'loan_id'        => $loan->id,
                    'installment_no' => $i,
                    'due_date'       => $loanDate->copy()->addMonths($i),
                    'amount'         => $monthlyKist,
                    'status'         => 'pending',
                ]);
            }

            // --- Save multiple cheques (supports blank cheques) ---
            if ($request->filled('cheques')) {
                $cheques = is_array($request->cheques)
                    ? $request->cheques
                    : (json_decode($request->cheques, true) ?: []);

                foreach ($cheques as $ch) {
                    if (!empty(trim($ch['cheque_number'] ?? ''))) {
                        $loan->cheques()->create([
                            'cheque_number' => trim($ch['cheque_number']),
                            'bank_name'     => !empty($ch['bank_name']) ? $ch['bank_name'] : null,
                            'amount'        => (isset($ch['amount']) && $ch['amount'] !== '' && $ch['amount'] !== null)
                                                ? (float) $ch['amount']
                                                : null,
                            'cheque_date'   => !empty($ch['cheque_date']) ? $ch['cheque_date'] : null,
                            'status'        => 'held',
                        ]);
                    }
                }
            }

            // --- Save multiple cheque images ---
            if ($request->hasFile('cheque_images')) {
                foreach ($request->file('cheque_images') as $file) {
                    $loan->documents()->create([
                        'category'  => 'cheque',
                        'label'     => $file->getClientOriginalName(),
                        'file_path' => $file->store('loans/cheques', 'public'),
                    ]);
                }
            }

            // --- Save multiple other images ---
            if ($request->hasFile('other_images')) {
                foreach ($request->file('other_images') as $file) {
                    $loan->documents()->create([
                        'category'  => 'other',
                        'label'     => $file->getClientOriginalName(),
                        'file_path' => $file->store('loans/documents', 'public'),
                    ]);
                }
            }

            return response()->json([
                'message' => "File {$loan->file_number} created successfully!",
                'loan'    => $loan->load(['installments', 'cheques', 'documents']),
            ], 201);
        });
    }

    /**
     * 4. Receive Payment (Supports Partial, Full, Overpayment, Backdate & Settlement Close)
     * POST /api/loans/{loan}/pay
     */
    public function receivePayment(Request $request, Loan $loan)
    {
        $validated = $request->validate([
            'amount'        => 'required|numeric|min:1',
            'payment_date'  => 'nullable|date',
            'payment_mode'  => 'nullable|string|max:30',
            'upi_reference' => 'nullable|string|max:100',
            'received_by'   => 'nullable|string|max:100',
            'note'          => 'nullable|string|max:255',
            'settle_close'  => 'nullable|boolean',
        ]);

        return DB::transaction(function () use ($loan, $validated) {
            $payAmount = (float) $validated['amount'];
            $mode      = $validated['payment_mode'] ?? 'Cash';
            $payDate   = $validated['payment_date'] ?? Carbon::today();
            $ref       = $validated['upi_reference'] ?? null;
            $note      = $validated['note'] ?? null;

            Payment::create([
                'loan_id'       => $loan->id,
                'amount'        => $payAmount,
                'payment_date'  => $payDate,
                'payment_mode'  => $mode,
                'upi_reference' => $ref,
                'received_by'   => $validated['received_by'] ?? auth()->user()?->name,
                'note'          => $note,
            ]);

            $remaining = $payAmount;
            $unpaid = $loan->installments()
                ->whereIn('status', ['overdue', 'partial', 'pending'])
                ->orderBy('installment_no')
                ->get();

            foreach ($unpaid as $inst) {
                if ($remaining <= 0) {
                    break;
                }
                $due = max(0, (float) $inst->amount - (float) $inst->paid_amount);

                if ($remaining >= $due) {
                    $inst->update([
                        'paid_amount'       => $inst->amount,
                        'status'            => 'paid',
                        'payment_mode'      => $mode,
                        'payment_reference' => $ref,
                        'note'              => $note ?? $inst->note,
                    ]);
                    $remaining -= $due;
                } else {
                    $inst->update([
                        'paid_amount'       => (float) $inst->paid_amount + $remaining,
                        'status'            => 'partial',
                        'payment_mode'      => $mode,
                        'payment_reference' => $ref,
                        'note'              => $note ?? $inst->note,
                    ]);
                    $remaining = 0;
                }
            }

            // If user checked "Settle & Close Loan" (even if discount/waiver was given)
            if (!empty($validated['settle_close'])) {
                $loan->installments()
                    ->whereIn('status', ['overdue', 'partial', 'pending'])
                    ->update([
                        'status' => 'paid',
                        'note'   => $note ?: 'Closed via settlement',
                    ]);

                $loan->update([
                    'total_paid'     => (float) $loan->payments()->sum('amount'),
                    'pending_amount' => 0,
                    'next_due_date'  => null,
                    'status'         => 'closed',
                ]);

                return response()->json([
                    'message' => "Payment saved & loan {$loan->file_number} closed!",
                    'loan'    => $loan->fresh(['installments', 'payments', 'cheques', 'documents']),
                ]);
            }

            $this->refreshLoanTotals($loan);

            return response()->json([
                'message' => 'Payment recorded successfully!',
                'loan'    => $loan->fresh(['installments', 'payments', 'cheques', 'documents']),
            ]);
        });
    }

    /**
     * 5. Edit / Update / Rollback a Single Installment (Admin Only)
     * PUT /api/installments/{installment}
     */
    public function updateInstallment(Request $request, LoanInstallment $installment)
    {
        if (isset(auth()->user()->role) && auth()->user()->role !== 'admin') {
            return response()->json(['message' => 'Only admin can update installments.'], 403);
        }

        $validated = $request->validate([
            'amount'            => 'sometimes|numeric|min:0',
            'paid_amount'       => 'sometimes|numeric|min:0',
            'due_date'          => 'sometimes|date',
            'status'            => 'required|in:pending,partial,paid,overdue',
            'payment_mode'      => 'nullable|string|max:30',
            'payment_reference' => 'nullable|string|max:100',
            'note'              => 'nullable|string|max:255',
        ]);

        // Reset fields cleanly when rolling back to pending
        if ($validated['status'] === 'pending') {
            $validated['paid_amount']       = 0;
            $validated['payment_mode']      = null;
            $validated['payment_reference'] = null;
        }

        $installment->update($validated);

        $this->refreshLoanTotals($installment->loan);

        return response()->json([
            'message' => $validated['status'] === 'pending'
                ? "Installment #{$installment->installment_no} rolled back to Pending."
                : 'Installment updated successfully!',
            'loan'    => $installment->loan->fresh(['installments', 'payments', 'cheques', 'documents']),
        ]);
    }

    /**
     * 6. Calling List (all unpaid active/overdue loans)
     * GET /api/calling-list
     */
    public function callingList()
    {
        return response()->json(
            Loan::with('installments')
                ->where('status', '!=', 'closed')
                ->where('pending_amount', '>', 0)
                ->orderBy('next_due_date', 'asc')
                ->get()
        );
    }

    /**
     * 7. Renew Loan (closes old, opens new pre-filled file)
     * POST /api/loans/{loan}/renew
     */
    public function renew(Request $request, Loan $loan)
    {
        $request->validate([
            'loan_amount'     => 'nullable|numeric|min:1',
            'interest_rate'   => 'nullable|numeric|min:0',
            'duration_months' => 'nullable|integer|min:1',
        ]);

        $loan->update(['is_renewed' => true, 'status' => 'closed']);

        $newRequest = new Request([
            'customer_id'                => $loan->customer_id,
            'person_name'                => $loan->person_name,
            'last_name'                  => $loan->last_name,
            'mobile'                     => $loan->mobile,
            'alternate_mobile'           => $loan->alternate_mobile,
            'address'                    => $loan->address,
            'city'                       => $loan->city,
            'gender'                     => $loan->gender,
            'occupation'                 => $loan->occupation,
            'aadhar_number'              => $loan->aadhar_number,
            'guarantor_name'             => $loan->guarantor_name,
            'guarantor_last_name'        => $loan->guarantor_last_name,
            'guarantor_mobile'           => $loan->guarantor_mobile,
            'guarantor_alternate_mobile' => $loan->guarantor_alternate_mobile,
            'guarantor_address'          => $loan->guarantor_address,
            'guarantor_city'             => $loan->guarantor_city,
            'guarantor_aadhar'           => $loan->guarantor_aadhar,
            'guarantor_occupation'       => $loan->guarantor_occupation,
            'loan_type'                  => $loan->loan_type,
            'collateral_details'         => $loan->collateral_details,
            'is_item_held'               => $loan->is_item_held,
            'loan_amount'                => $request->loan_amount ?? $loan->loan_amount,
            'interest_rate'              => $request->interest_rate ?? $loan->interest_rate,
            'duration_months'            => $request->duration_months ?? $loan->duration_months,
            'notes'                      => "Renewed from {$loan->file_number}",
        ]);

        $response  = $this->store($newRequest);
        $newLoanId = $response->getData()->loan->id ?? null;

        if ($newLoanId) {
            Loan::where('id', $newLoanId)->update(['parent_loan_id' => $loan->id]);
        }

        return $response;
    }

    /**
     * 8. Manually Close / Settle Loan
     * POST /api/loans/{loan}/close
     */
    public function closeLoan(Request $request, Loan $loan)
    {
        $validated = $request->validate([
            'note' => 'nullable|string|max:255',
        ]);

        return DB::transaction(function () use ($loan, $validated) {
            $loan->installments()
                ->whereIn('status', ['overdue', 'partial', 'pending'])
                ->update([
                    'status' => 'paid',
                    'note'   => $validated['note'] ?? 'Manually closed',
                ]);

            $loan->update([
                'pending_amount' => 0,
                'next_due_date'  => null,
                'status'         => 'closed',
            ]);

            return response()->json([
                'message' => "Loan {$loan->file_number} closed successfully!",
                'loan'    => $loan->fresh(['installments', 'payments', 'cheques', 'documents']),
            ]);
        });
    }

    /**
     * 9. Edit / Update Customer, Guarantor, Loan Amount/Terms, Cheques & Images
     * POST / PUT /api/loans/{loan}
     */
    public function update(Request $request, Loan $loan)
    {
        $validated = $request->validate([
            'person_name'                => 'required|string|max:150',
            'last_name'                  => 'nullable|string|max:150',
            'mobile'                     => 'required|string|max:15',
            'alternate_mobile'           => 'nullable|string|max:15',
            'address'                    => 'nullable|string',
            'city'                       => 'nullable|string|max:100',
            'gender'                     => 'nullable|string|max:20',
            'occupation'                 => 'nullable|string|max:100',
            'aadhar_number'              => 'nullable|string|max:30',
            'guarantor_name'             => 'nullable|string|max:150',
            'guarantor_last_name'        => 'nullable|string|max:150',
            'guarantor_mobile'           => 'nullable|string|max:15',
            'guarantor_alternate_mobile' => 'nullable|string|max:15',
            'guarantor_address'          => 'nullable|string',
            'guarantor_city'             => 'nullable|string|max:100',
            'guarantor_aadhar'           => 'nullable|string|max:30',
            'guarantor_occupation'       => 'nullable|string|max:100',
            'loan_type'                  => 'nullable|string|max:50',
            'collateral_details'         => 'nullable|string',
            'notes'                      => 'nullable|string',

            // Live editable loan math fields
            'loan_amount'                => 'sometimes|numeric|min:1',
            'interest_rate'              => 'sometimes|numeric|min:0',
            'duration_months'            => 'sometimes|integer|min:1',

            // Optional updated single photos
            'customer_photo'             => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'collateral_photo'           => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'aadhar_photo'               => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',

            // Optional new multiple photos
            'cheque_images.*'            => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            'other_images.*'             => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        return DB::transaction(function () use ($request, $loan, $validated) {
            $data = $validated;

            // Replace single photos only if a new file was uploaded
            foreach (['customer_photo', 'collateral_photo', 'aadhar_photo'] as $field) {
                if ($request->hasFile($field)) {
                    if ($loan->{$field}) {
                        Storage::disk('public')->delete($loan->{$field});
                    }
                    $data[$field] = $request->file($field)->store("loans/{$field}", 'public');
                } else {
                    unset($data[$field]);
                }
            }

            if ($request->has('is_item_held')) {
                $data['is_item_held'] = filter_var($request->input('is_item_held'), FILTER_VALIDATE_BOOLEAN);
            }

            $loan->update($data);

            // Recalculate loan amount, EMI, total payable & pending when edited
            if (
                $request->filled('loan_amount') ||
                $request->filled('interest_rate') ||
                $request->filled('duration_months')
            ) {
                $amount          = (float) ($validated['loan_amount'] ?? $loan->loan_amount);
                $rate            = (float) ($validated['interest_rate'] ?? $loan->interest_rate);
                $months          = (int) ($validated['duration_months'] ?? $loan->duration_months);
                $monthlyInterest = $amount * ($rate / 100);
                $totalPayable    = $amount + ($monthlyInterest * $months);
                $monthlyKist     = round($totalPayable / $months, 2);

                $loanDate  = $loan->loan_date ? Carbon::parse($loan->loan_date) : Carbon::today();
                $endDate   = $loanDate->copy()->addMonths($months);
                $totalPaid = (float) $loan->installments()->sum('paid_amount');

                $loan->update([
                    'loan_amount'         => $amount,
                    'interest_rate'       => $rate,
                    'duration_months'     => $months,
                    'monthly_installment' => $monthlyKist,
                    'total_payable'       => $totalPayable,
                    'end_date'            => $endDate,
                ]);

                // If no installment is paid yet, regenerate fresh installments
                if ($totalPaid <= 0) {
                    $loan->installments()->delete();
                    for ($i = 1; $i <= $months; $i++) {
                        LoanInstallment::create([
                            'loan_id'        => $loan->id,
                            'installment_no' => $i,
                            'due_date'       => $loanDate->copy()->addMonths($i),
                            'amount'         => $monthlyKist,
                            'status'         => 'pending',
                        ]);
                    }
                }

                $this->refreshLoanTotals($loan->fresh());
            }

            // Sync cheques (update existing, add new, remove deleted, supports blank amount)
            if ($request->has('cheques')) {
                $chequesList = is_array($request->cheques)
                    ? $request->cheques
                    : (json_decode($request->cheques, true) ?: []);

                $keptIds = [];
                foreach ($chequesList as $ch) {
                    $number = trim($ch['cheque_number'] ?? '');
                    if ($number === '') {
                        continue;
                    }
                    $payload = [
                        'cheque_number' => $number,
                        'bank_name'     => !empty($ch['bank_name']) ? $ch['bank_name'] : null,
                        'amount'        => (isset($ch['amount']) && $ch['amount'] !== '' && $ch['amount'] !== null)
                                            ? (float) $ch['amount']
                                            : null,
                        'cheque_date'   => !empty($ch['cheque_date']) ? $ch['cheque_date'] : null,
                        'status'        => !empty($ch['status']) ? $ch['status'] : 'held',
                    ];

                    if (!empty($ch['id'])) {
                        $existing = $loan->cheques()->where('id', $ch['id'])->first();
                        if ($existing) {
                            $existing->update($payload);
                            $keptIds[] = $existing->id;
                            continue;
                        }
                    }

                    $created = $loan->cheques()->create($payload);
                    $keptIds[] = $created->id;
                }

                $loan->cheques()->whereNotIn('id', $keptIds)->delete();
            }

            // Append newly uploaded cheque images
            if ($request->hasFile('cheque_images')) {
                foreach ($request->file('cheque_images') as $file) {
                    $loan->documents()->create([
                        'category'  => 'cheque',
                        'label'     => $file->getClientOriginalName(),
                        'file_path' => $file->store('loans/cheques', 'public'),
                    ]);
                }
            }

            // Append newly uploaded other images
            if ($request->hasFile('other_images')) {
                foreach ($request->file('other_images') as $file) {
                    $loan->documents()->create([
                        'category'  => 'other',
                        'label'     => $file->getClientOriginalName(),
                        'file_path' => $file->store('loans/documents', 'public'),
                    ]);
                }
            }

            return response()->json([
                'message' => "Loan {$loan->file_number} updated successfully!",
                'loan'    => $loan->fresh(['installments', 'payments', 'cheques', 'documents']),
            ]);
        });
    }

    /**
     * 10. Delete a Single Uploaded Document / Image from a Loan
     * DELETE /api/loans/{loan}/documents/{document}
     */
    public function deleteDocument(Loan $loan, $documentId)
    {
        $doc = $loan->documents()->where('id', $documentId)->firstOrFail();

        if ($doc->file_path) {
            Storage::disk('public')->delete($doc->file_path);
        }

        $doc->delete();

        return response()->json([
            'message' => 'Image deleted successfully!',
            'loan'    => $loan->fresh(['installments', 'payments', 'cheques', 'documents']),
        ]);
    }

    /**
     * 11. Permanently Delete Closed Loan & Related Data
     * DELETE /api/loans/{loan}
     */
    public function destroy(Loan $loan)
    {
        if ($loan->status !== 'closed') {
            return response()->json([
                'message' => 'Only closed loans can be permanently deleted. Please close the loan first.',
            ], 422);
        }

        return DB::transaction(function () use ($loan) {
            $fileNo = $loan->file_number;

            foreach ($loan->documents as $doc) {
                if ($doc->file_path) {
                    Storage::disk('public')->delete($doc->file_path);
                }
            }
            foreach (['customer_photo', 'collateral_photo', 'aadhar_photo'] as $field) {
                if ($loan->{$field}) {
                    Storage::disk('public')->delete($loan->{$field});
                }
            }

            $loan->documents()->delete();
            $loan->cheques()->delete();
            $loan->installments()->delete();
            $loan->payments()->delete();
            $loan->delete();

            return response()->json([
                'message' => "Loan file {$fileNo} permanently deleted.",
            ]);
        });
    }

    /**
     * Helper: Recalculate loan totals & status from its installments
     */
    private function refreshLoanTotals(Loan $loan): void
    {
        $totalPaid = (float) $loan->installments()->sum('paid_amount');
        $pending   = max(0, (float) $loan->total_payable - $totalPaid);
        $nextInst  = $loan->installments()
            ->whereIn('status', ['overdue', 'partial', 'pending'])
            ->orderBy('installment_no', 'asc')
            ->first();

        $status = 'active';
        if ($pending <= 0) {
            $status = 'closed';
        } elseif ($nextInst && $nextInst->due_date && Carbon::parse($nextInst->due_date)->isPast()) {
            $status = 'overdue';
        }

        $loan->update([
            'total_paid'     => $totalPaid,
            'pending_amount' => $pending,
            'next_due_date'  => $nextInst?->due_date,
            'status'         => $status,
        ]);
    }
}
