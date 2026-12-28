<?php

namespace Database\Seeders;

use App\Models\Loan;
use App\Models\LoanCheque;
use App\Models\LoanInstallment;
use App\Models\Payment;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class FinanceDemoSeeder extends Seeder
{
    public function run(): void
    {
        $today = Carbon::today();

        // 1. 5 LOANS
        $loansData = [
            [
                'file_number'         => 'JF-0001',
                'customer_id'         => 'CUST-0001',
                'person_name'         => 'Rajinder',
                'last_name'           => 'Singh',
                'mobile'              => '9876543210',
                'alternate_mobile'    => '9812345601',
                'city'                => 'Goraya',
                'address'             => 'Main Bazaar, Near Bus Stand',
                'gender'              => 'Male',
                'occupation'          => 'Shopkeeper',
                'aadhar_number'       => null,
                'guarantor_name'      => 'Harpreet',
                'guarantor_last_name' => 'Kaur',
                'guarantor_mobile'    => '9812345678',
                'guarantor_city'      => 'Goraya',
                'guarantor_aadhar'    => null,
                'loan_type'           => 'Personal Loan',
                'collateral_details'  => 'Security cheque submitted',
                'loan_amount'         => 50000,
                'interest_rate'       => 4,
                'duration_months'     => 10,
                'monthly_installment' => 7000,
                'total_payable'       => 70000,
                'total_paid'          => 7000,
                'pending_amount'      => 63000,
                'loan_date'           => $today->copy()->subMonths(2),
                'next_due_date'       => $today->copy()->addDays(5),
                'end_date'            => $today->copy()->addMonths(8),
                'status'              => 'active',
            ],
            [
                'file_number'         => 'JF-0002',
                'customer_id'         => 'CUST-0002',
                'person_name'         => 'Simranjit',
                'last_name'           => 'Kaur',
                'mobile'              => '9876543211',
                'alternate_mobile'    => null,
                'city'                => 'Phagwara',
                'address'             => 'Model Town, Gali No 4',
                'gender'              => 'Female',
                'occupation'          => 'Boutique Owner',
                'aadhar_number'       => null,
                'guarantor_name'      => 'Gurdeep',
                'guarantor_last_name' => 'Singh',
                'guarantor_mobile'    => '9812345679',
                'guarantor_city'      => 'Phagwara',
                'guarantor_aadhar'    => null,
                'loan_type'           => 'Gold Loan',
                'collateral_details'  => 'Gold chain 15g',
                'loan_amount'         => 30000,
                'interest_rate'       => 3,
                'duration_months'     => 10,
                'monthly_installment' => 3900,
                'total_payable'       => 39000,
                'total_paid'          => 3900,
                'pending_amount'      => 35100,
                'loan_date'           => $today->copy()->subMonths(3),
                'next_due_date'       => $today->copy()->subDays(10),
                'end_date'            => $today->copy()->addMonths(7),
                'status'              => 'overdue',
            ],
            [
                'file_number'         => 'JF-0003',
                'customer_id'         => 'CUST-0003',
                'person_name'         => 'Manpreet',
                'last_name'           => 'Gill',
                'mobile'              => '9876543212',
                'alternate_mobile'    => '9812345603',
                'city'                => 'Jalandhar',
                'address'             => 'Urban Estate Phase 2',
                'gender'              => 'Male',
                'occupation'          => 'Transporter',
                'aadhar_number'       => null,
                'guarantor_name'      => 'Baljit',
                'guarantor_last_name' => 'Singh',
                'guarantor_mobile'    => '9812345680',
                'guarantor_city'      => 'Jalandhar',
                'guarantor_aadhar'    => null,
                'loan_type'           => 'Vehicle Loan',
                'collateral_details'  => 'RC copy held',
                'loan_amount'         => 100000,
                'interest_rate'       => 2.5,
                'duration_months'     => 10,
                'monthly_installment' => 12500,
                'total_payable'       => 125000,
                'total_paid'          => 12500,
                'pending_amount'      => 112500,
                'loan_date'           => $today->copy()->subMonth(),
                'next_due_date'       => $today->copy()->addDays(2),
                'end_date'            => $today->copy()->addMonths(9),
                'status'              => 'active',
            ],
            [
                'file_number'         => 'JF-0004',
                'customer_id'         => 'CUST-0004',
                'person_name'         => 'Sunita',
                'last_name'           => 'Sharma',
                'mobile'              => '9876543213',
                'alternate_mobile'    => null,
                'city'                => 'Phillaur',
                'address'             => 'GT Road, Ward 6',
                'gender'              => 'Female',
                'occupation'          => 'Tailoring',
                'aadhar_number'       => null,
                'guarantor_name'      => 'Ramesh',
                'guarantor_last_name' => 'Sharma',
                'guarantor_mobile'    => '9812345681',
                'guarantor_city'      => 'Phillaur',
                'guarantor_aadhar'    => null,
                'loan_type'           => 'Property Loan',
                'collateral_details'  => 'Agreement signed',
                'loan_amount'         => 40000,
                'interest_rate'       => 4,
                'duration_months'     => 5,
                'monthly_installment' => 9600,
                'total_payable'       => 48000,
                'total_paid'          => 9600,
                'pending_amount'      => 38400,
                'loan_date'           => $today->copy()->subMonths(2),
                'next_due_date'       => $today->copy()->subDays(5),
                'end_date'            => $today->copy()->addMonths(3),
                'status'              => 'overdue',
            ],
            [
                'file_number'         => 'JF-0005',
                'customer_id'         => 'CUST-0005',
                'person_name'         => 'Vikram',
                'last_name'           => 'Verma',
                'mobile'              => '9876543214',
                'alternate_mobile'    => '9812345605',
                'city'                => 'Goraya',
                'address'             => 'Railway Road',
                'gender'              => 'Male',
                'occupation'          => 'Electrician',
                'aadhar_number'       => null,
                'guarantor_name'      => 'Sandeep',
                'guarantor_last_name' => 'Kumar',
                'guarantor_mobile'    => '9812345682',
                'guarantor_city'      => 'Goraya',
                'guarantor_aadhar'    => null,
                'loan_type'           => 'Personal Loan',
                'collateral_details'  => 'Closed & returned',
                'loan_amount'         => 20000,
                'interest_rate'       => 5,
                'duration_months'     => 5,
                'monthly_installment' => 5000,
                'total_payable'       => 25000,
                'total_paid'          => 25000,
                'pending_amount'      => 0,
                'loan_date'           => $today->copy()->subMonths(6),
                'next_due_date'       => null,
                'end_date'            => $today->copy()->subMonth(),
                'status'              => 'closed',
            ],
        ];

        $loans = [];
        foreach ($loansData as $data) {
            $loans[] = Loan::updateOrCreate(
                ['file_number' => $data['file_number']],
                $data
            );
        }

        // 2. 5 INSTALLMENTS (1 per loan covering pending, overdue, paid)
        $installmentsData = [
            [
                'loan_id'           => $loans[0]->id,
                'installment_no'    => 1,
                'due_date'          => $today->copy()->addDays(5),
                'amount'            => 7000,
                'paid_amount'       => 0,
                'status'            => 'pending',
                'payment_mode'      => null,
                'payment_reference' => null,
                'note'              => 'Due this month',
            ],
            [
                'loan_id'           => $loans[1]->id,
                'installment_no'    => 2,
                'due_date'          => $today->copy()->subDays(10),
                'amount'            => 3900,
                'paid_amount'       => 0,
                'status'            => 'overdue',
                'payment_mode'      => null,
                'payment_reference' => null,
                'note'              => 'Follow-up call needed',
            ],
            [
                'loan_id'           => $loans[2]->id,
                'installment_no'    => 1,
                'due_date'          => $today->copy(),
                'amount'            => 12500,
                'paid_amount'       => 12500,
                'status'            => 'paid',
                'payment_mode'      => 'UPI',
                'payment_reference' => 'UTR436200112233',
                'note'              => 'Paid via GPay',
            ],
            [
                'loan_id'           => $loans[3]->id,
                'installment_no'    => 2,
                'due_date'          => $today->copy()->subDays(5),
                'amount'            => 9600,
                'paid_amount'       => 0,
                'status'            => 'overdue',
                'payment_mode'      => null,
                'payment_reference' => null,
                'note'              => 'Promised payment tomorrow',
            ],
            [
                'loan_id'           => $loans[4]->id,
                'installment_no'    => 5,
                'due_date'          => $today->copy()->subDays(20),
                'amount'            => 5000,
                'paid_amount'       => 5000,
                'status'            => 'paid',
                'payment_mode'      => 'Cash',
                'payment_reference' => null,
                'note'              => 'Final closing kist',
            ],
        ];

        foreach ($installmentsData as $inst) {
            LoanInstallment::updateOrCreate(
                [
                    'loan_id'        => $inst['loan_id'],
                    'installment_no' => $inst['installment_no'],
                ],
                $inst
            );
        }

        // 3. 5 PAYMENTS (includes today + this month for dashboard cards)
        $paymentsData = [
            [
                'loan_id'       => $loans[0]->id,
                'amount'        => 7000,
                'payment_date'  => $today->copy(),
                'payment_mode'  => 'Cash',
                'upi_reference' => null,
                'received_by'   => 'Admin',
                'note'          => 'First kist cash received',
            ],
            [
                'loan_id'       => $loans[1]->id,
                'amount'        => 3900,
                'payment_date'  => $today->copy()->subDays(40),
                'payment_mode'  => 'UPI',
                'upi_reference' => 'UTR432100998877',
                'received_by'   => 'Admin',
                'note'          => 'Paid online',
            ],
            [
                'loan_id'       => $loans[2]->id,
                'amount'        => 12500,
                'payment_date'  => $today->copy(),
                'payment_mode'  => 'UPI',
                'upi_reference' => 'UTR436200112233',
                'received_by'   => 'Admin',
                'note'          => 'Today collection',
            ],
            [
                'loan_id'       => $loans[3]->id,
                'amount'        => 9600,
                'payment_date'  => $today->copy()->subDays(12),
                'payment_mode'  => 'Bank Transfer',
                'upi_reference' => 'NEFT88776655',
                'received_by'   => 'Admin',
                'note'          => 'Monthly transfer',
            ],
            [
                'loan_id'       => $loans[4]->id,
                'amount'        => 25000,
                'payment_date'  => $today->copy()->subDays(20),
                'payment_mode'  => 'Cash',
                'upi_reference' => null,
                'received_by'   => 'Admin',
                'note'          => 'Full loan settled',
            ],
        ];

        foreach ($paymentsData as $pay) {
            Payment::firstOrCreate(
                [
                    'loan_id'      => $pay['loan_id'],
                    'amount'       => $pay['amount'],
                    'payment_date' => $pay['payment_date'],
                ],
                $pay
            );
        }

        // 4. 5 SECURITY CHEQUES
        $chequesData = [
            [
                'loan_id'       => $loans[0]->id,
                'cheque_number' => '458901',
                'bank_name'     => 'HDFC Bank',
                'amount'        => 70000,
                'cheque_date'   => $today->copy()->addDays(15),
                'status'        => 'pending',
            ],
            [
                'loan_id'       => $loans[1]->id,
                'cheque_number' => '774120',
                'bank_name'     => 'State Bank of India',
                'amount'        => 39000,
                'cheque_date'   => $today->copy()->addDays(20),
                'status'        => 'pending',
            ],
            [
                'loan_id'       => $loans[2]->id,
                'cheque_number' => '331209',
                'bank_name'     => 'Punjab National Bank',
                'amount'        => 125000,
                'cheque_date'   => $today->copy()->addMonth(),
                'status'        => 'pending',
            ],
            [
                'loan_id'       => $loans[3]->id,
                'cheque_number' => '998144',
                'bank_name'     => 'ICICI Bank',
                'amount'        => 48000,
                'cheque_date'   => $today->copy()->addDays(10),
                'status'        => 'pending',
            ],
            [
                'loan_id'       => $loans[4]->id,
                'cheque_number' => '552019',
                'bank_name'     => 'Axis Bank',
                'amount'        => 25000,
                'cheque_date'   => $today->copy()->subDays(20),
                'status'        => 'returned',
            ],
        ];

        foreach ($chequesData as $chq) {
            LoanCheque::updateOrCreate(
                ['cheque_number' => $chq['cheque_number']],
                $chq
            );
        }
    }
}
