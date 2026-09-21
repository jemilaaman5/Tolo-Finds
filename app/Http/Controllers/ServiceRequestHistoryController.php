<?php

namespace App\Http\Controllers;

use Inertia\Inertia;

class ServiceRequestHistoryController extends Controller
{
    public function index()
    {
        return Inertia::render('ServiceRequestHistory/Index', [
            'message' => 'Connected to ServiceRequestHistoryController@index',
            'time' => now()->toIso8601String(),
        ]);
    }
}