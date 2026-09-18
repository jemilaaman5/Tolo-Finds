<?php

namespace Database\Seeders;

use App\Models\Service;
use App\Models\ServiceCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ServiceSeeder extends Seeder
{
    public function run(): void
    {
        // Sample services keyed by category slug
        $servicesByCategory = [
            'beauty-wellness' => [
                ['title' => 'Home Salon & Hair Styling',    'price' => 800,  'price_type' => 'fixed',   'image' => 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800'],
                ['title' => 'Mobile Massage Therapy',       'price' => 1200, 'price_type' => 'hourly',  'image' => 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800'],
                ['title' => 'Manicure & Pedicure at Home',  'price' => 600,  'price_type' => 'fixed',   'image' => 'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=800'],
            ],
            'home-family-care' => [
                ['title' => 'Full-Time Nanny',              'price' => 8000, 'price_type' => 'monthly', 'image' => 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=800'],
                ['title' => 'Elderly Home Nursing',         'price' => 1200, 'price_type' => 'hourly',  'image' => 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800'],
                ['title' => 'Private Tutoring (Grades 1-8)', 'price' => 700,  'price_type' => 'hourly',  'image' => 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800'],
            ],
            'repair-maintenance' => [
                ['title' => 'Plumbing Repair',              'price' => 500,  'price_type' => 'hourly',  'image' => 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?w=800'],
                ['title' => 'Electrical Wiring & Fixes',    'price' => 600,  'price_type' => 'hourly',  'image' => 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=800'],
                ['title' => 'Appliance Repair',             'price' => null, 'price_type' => 'quote',   'image' => 'https://images.unsplash.com/photo-1556909212-d5b604d0c90d?w=800'],
            ],
            'errands-assistance' => [
                ['title' => 'Grocery Shopping & Delivery',  'price' => 300,  'price_type' => 'fixed',   'image' => 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800'],
                ['title' => 'Queue Standing / Line Waiting','price' => 250,  'price_type' => 'hourly',  'image' => 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=800'],
            ],
            'cleaning-services' => [
                ['title' => 'Deep Home Cleaning',           'price' => 1500, 'price_type' => 'fixed',   'image' => 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=800'],
                ['title' => 'Office Cleaning (Weekly)',     'price' => 3000, 'price_type' => 'monthly', 'image' => 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=800'],
                ['title' => 'Carpet & Sofa Shampoo',        'price' => 900,  'price_type' => 'fixed',   'image' => 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'],
            ],
            'brokerage-services' => [
                ['title' => 'Property Rental Brokerage',    'price' => null, 'price_type' => 'quote',   'image' => 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800'],
                ['title' => 'Vehicle Sale Brokerage',       'price' => null, 'price_type' => 'quote',   'image' => 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800'],
            ],
            'automotive-services' => [
                ['title' => 'Mobile Car Wash',              'price' => 400,  'price_type' => 'fixed',   'image' => 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=800'],
                ['title' => 'Roadside Assistance',          'price' => 800,  'price_type' => 'fixed',   'image' => 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800'],
                ['title' => 'Mechanic Home Visit',          'price' => 1000, 'price_type' => 'hourly',  'image' => 'https://images.unsplash.com/photo-1632823471565-1ecdf5c6da05?w=800'],
            ],
            'events-catering' => [
                ['title' => 'Event Photography',            'price' => 5000, 'price_type' => 'fixed',   'image' => 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=800'],
                ['title' => 'Catering (Per 50 Guests)',     'price' => null, 'price_type' => 'quote',   'image' => 'https://images.unsplash.com/photo-1555244162-803834f70033?w=800'],
                ['title' => 'Event Decoration',             'price' => 3500, 'price_type' => 'fixed',   'image' => 'https://images.unsplash.com/photo-1478146896981-b80fe463b330?w=800'],
            ],
            'movers-packers' => [
                ['title' => 'Residential Moving (Local)',   'price' => 2500, 'price_type' => 'fixed',   'image' => 'https://images.unsplash.com/photo-1600585152220-90363fe7e115?w=800'],
                ['title' => 'Office Relocation',            'price' => null, 'price_type' => 'quote',   'image' => 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=800'],
            ],
            'smart-home-security' => [
                ['title' => 'CCTV Installation',            'price' => 2000, 'price_type' => 'fixed',   'image' => 'https://images.unsplash.com/photo-1558002038-1055907df827?w=800'],
                ['title' => 'Smart Lock Setup',             'price' => 1500, 'price_type' => 'fixed',   'image' => 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=800'],
            ],
            'construction-renovation' => [
                ['title' => 'Bathroom Remodeling',          'price' => null, 'price_type' => 'quote',   'image' => 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800'],
                ['title' => 'Interior Painting',            'price' => 250,  'price_type' => 'hourly',  'image' => 'https://images.unsplash.com/photo-1581858726788-75bc0f6a952d?w=800'],
            ],
            'education-training' => [
                ['title' => 'Math Tutoring (Grades 9-12)',  'price' => 800,  'price_type' => 'hourly',  'image' => 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800'],
                ['title' => 'English Language Coaching',    'price' => 900,  'price_type' => 'hourly',  'image' => 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800'],
                ['title' => 'Coding Bootcamp',              'price' => null, 'price_type' => 'quote',   'image' => 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800'],
            ],
        ];

        foreach ($servicesByCategory as $categorySlug => $services) {
            $category = ServiceCategory::where('slug', $categorySlug)->first();
            if (! $category) {
                $this->command->warn("⚠️  Category not found: {$categorySlug}");
                continue;
            }

            foreach ($services as $index => $svc) {
                Service::updateOrCreate(
                    [
                        'service_category_id' => $category->id,
                        'slug'                => Str::slug($categorySlug . '-' . $svc['title']),
                    ],
                    [
                        'title'          => $svc['title'],
                        'slug'           => Str::slug($categorySlug . '-' . $svc['title']),
                        'description'    => 'Professional ' . strtolower($svc['title']) . ' service delivered by verified providers.',
                        'featured_image' => $svc['image'] ?? null,
                        'gallery'        => [],
                        'price'          => $svc['price'] ?? null,
                        'price_type'     => $svc['price_type'] ?? 'quote',
                        'features'       => ['Verified provider', 'Insured service', 'Money-back guarantee'],
                        'technologies'   => [],
                        'is_featured'    => $index === 0,
                        'sort_order'     => $index + 1,
                        'status'         => true,
                    ]
                );
            }
        }

        $total = Service::count();
        $this->command->info("✅ Services seeded: {$total}");
    }
}