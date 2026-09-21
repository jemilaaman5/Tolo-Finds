<?php

namespace App\Http\Controllers;

use Inertia\Inertia;

class AdvertisementController extends Controller
{
    public function index()
    {
        return Inertia::render('Advertisement/Index', [
            'message' => 'Connected to AdvertisementController@index',
            'time' => now()->toIso8601String(),
        ]);
    }
}