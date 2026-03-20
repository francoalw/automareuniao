<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\DB;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/people', function () {
    return DB::table('people')->select('id', 'name')->get();
});

Route::post('/meetings/save-pdf', [MeetingController::class, 'savePdf']);
