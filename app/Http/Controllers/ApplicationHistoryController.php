<?php

namespace App\Http\Controllers;

use Inertia\Inertia;

class ApplicationHistoryController extends Controller
{
    public function index()
    {
        return Inertia::render('ApplicationHistory/Index', [
            'message' => 'Connected to ApplicationHistoryController@index',
            'time' => now()->toIso8601String(),
        ]);
    }
}