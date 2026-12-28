<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class DeliveryFlushSeeder extends Seeder
{
    public function run(): void
    {
        $driver = DB::getDriverName();

        if ($driver === 'mysql') {
            DB::statement('SET FOREIGN_KEY_CHECKS=0;');
        } elseif ($driver === 'sqlite') {
            DB::statement('PRAGMA foreign_keys = OFF;');
        }

        // Keep users table completely untouched (and migrations/auth tokens if present)
        $skipTables = [
            'migrations',
            'users',
            'password_reset_tokens',
            'password_resets',
            'personal_access_tokens',
        ];

        if ($driver === 'mysql') {
            $dbName = DB::getDatabaseName();
            $rows = DB::select(
                'SELECT table_name FROM information_schema.tables WHERE table_schema = ?',
                [$dbName]
            );

            foreach ($rows as $row) {
                $table = $row->table_name ?? $row->TABLE_NAME ?? null;
                if ($table && !in_array($table, $skipTables, true)) {
                    DB::table($table)->truncate();
                }
            }
        } else {
            $tablesToFlush = [
                'loan_documents',
                'loan_cheques',
                'loan_payments',
                'payments',
                'loan_installments',
                'installments',
                'loans',
                'customers',
                'sessions',
                'cache',
                'cache_locks',
                'jobs',
                'job_batches',
                'failed_jobs',
            ];

            foreach ($tablesToFlush as $table) {
                if (Schema::hasTable($table)) {
                    DB::table($table)->truncate();
                }
            }
        }

        if ($driver === 'mysql') {
            DB::statement('SET FOREIGN_KEY_CHECKS=1;');
        } elseif ($driver === 'sqlite') {
            DB::statement('PRAGMA foreign_keys = ON;');
        }

        // Remove old uploaded loan documents from public disk
        if (Storage::disk('public')->exists('loan_documents')) {
            Storage::disk('public')->deleteDirectory('loan_documents');
        }
    }
}
