<?php

namespace App\Http\Controllers;

use Inertia\Inertia;

class ReportsController extends Controller
{
    public function index()
    {
        return Inertia::render('Reports/Index', [
            'message' => 'Connected to ReportsController@index',
            'time' => now()->toIso8601String(),
        ]);
    }
}