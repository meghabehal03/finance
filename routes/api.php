<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ExcelController;
use App\Http\Controllers\Api\LoanController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/dashboard/stats', [LoanController::class, 'dashboardStats']);
    Route::get('/loans', [LoanController::class, 'index']);
    Route::post('/loans', [LoanController::class, 'store']);
    Route::post('/loans/{loan}/pay', [LoanController::class, 'receivePayment']);
    Route::post('/loans/{loan}/renew', [LoanController::class, 'renew']);
    Route::put('/installments/{installment}', [LoanController::class, 'updateInstallment']);
    Route::get('/calling-list', [LoanController::class, 'callingList']);

    Route::get('/export/{type}', [ExcelController::class, 'export']);
    Route::post('/import/loans', [ExcelController::class, 'importLoans']);
    Route::post('/loans/{loan}/close', [LoanController::class, 'closeLoan']);
Route::match(['put', 'post'], '/loans/{loan}', [LoanController::class, 'update']);

    Route::delete('/loans/{loan}', [LoanController::class, 'destroy']);
Route::delete('/loans/{loan}/documents/{document}', [LoanController::class, 'deleteDocument']);



});
