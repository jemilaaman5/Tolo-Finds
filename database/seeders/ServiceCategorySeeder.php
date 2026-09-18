<?php

namespace Database\Seeders;

use App\Models\ServiceCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ServiceCategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $categories = [
            [
                'name'        => 'Beauty & Wellness',
                'description' => 'Beauty, grooming, salon, spa, and wellness services.',
            ],
            [
                'name'        => 'Home & Family Care',
                'description' => 'Home support, family assistance, childcare, and related services.',
            ],
            [
                'name'        => 'Repair & Maintenance',
                'description' => 'Plumbing, electrical work, appliance repair, carpentry, painting, and general maintenance.',
            ],
            [
                'name'        => 'Errands & Assistance',
                'description' => 'Personal assistance, delivery, errands, and other everyday support services.',
            ],
            [
                'name'        => 'Cleaning Services',
                'description' => 'Home, office, residential, and commercial cleaning services.',
            ],
            [
                'name'        => 'Brokerage Services',
                'description' => 'Property, vehicle, business, and other brokerage or intermediary services.',
            ],
            [
                'name'        => 'Automotive Services',
                'description' => 'Vehicle repair, maintenance, roadside assistance, washing, and related services.',
            ],
            [
                'name'        => 'Events & Catering',
                'description' => 'Event planning, decoration, photography, catering, entertainment, and related services.',
            ],
            [
                'name'        => 'Movers & Packers',
                'description' => 'Moving, packing, loading, transportation, and relocation services.',
            ],
            [
                'name'        => 'Smart Home & Security',
                'description' => 'CCTV installation, security systems, smart home solutions, access control, and related services.',
            ],
            [
                'name'        => 'Construction & Renovation',
                'description' => 'Construction, renovation, remodeling, masonry, painting, and other building services.',
            ],
            [
                'name'        => 'Education & Training',
                'description' => 'Tutoring, professional training, technical skills, coaching, and other educational services.',
            ],
        ];

        foreach ($categories as $index => $category) {
            ServiceCategory::updateOrCreate(
                ['slug' => Str::slug($category['name'])],
                [
                    'name'        => $category['name'],
                    'description' => $category['description'],
                    'slug'        => Str::slug($category['name']),
                    'image'       => null,
                    'sort_order'  => $index + 1,
                    'status'      => true,
                ]
            );
        }

        $this->command->info('✅ Service categories seeded: ' . count($categories));
    }
}