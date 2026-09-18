<?php

namespace Database\Seeders;

use App\Models\Partner;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class PartnerSeeder extends Seeder
{
    public function run(): void
    {
        $partners = [
            ['name' => 'Addis Business Group',  'type' => 'client',     'logo' => 'https://placehold.co/200x80/16a34a/fff?text=Addis+Group'],
            ['name' => 'Habesha Tech',          'type' => 'technology', 'logo' => 'https://placehold.co/200x80/0f766e/fff?text=Habesha+Tech'],
            ['name' => 'Blue Nile Logistics',   'type' => 'client',     'logo' => 'https://placehold.co/200x80/0369a1/fff?text=Blue+Nile'],
            ['name' => 'Sheba Homes',           'type' => 'client',     'logo' => 'https://placehold.co/200x80/b45309/fff?text=Sheba+Homes'],
            ['name' => 'Rift Valley Motors',    'type' => 'client',     'logo' => 'https://placehold.co/200x80/7c3aed/fff?text=Rift+Motors'],
            ['name' => 'Lalibela Event Co.',    'type' => 'client',     'logo' => 'https://placehold.co/200x80/be185d/fff?text=Lalibela+Events'],
            ['name' => 'Entoto Cleaning',       'type' => 'client',     'logo' => 'https://placehold.co/200x80/0891b2/fff?text=Entoto+Clean'],
            ['name' => 'Meskel Construction',   'type' => 'client',     'logo' => 'https://placehold.co/200x80/4b5563/fff?text=Meskel+Build'],
        ];

        foreach ($partners as $index => $p) {
            Partner::updateOrCreate(
                ['slug' => Str::slug($p['name'])],
                [
                    'name'             => $p['name'],
                    'slug'             => Str::slug($p['name']),
                    'logo'             => $p['logo'],
                    'website_url'      => null,
                    'description'      => null,
                    'partnership_type' => $p['type'],
                    'since_date'       => null,
                    'is_featured'      => true,
                    'sort_order'       => $index + 1,
                    'status'           => true,
                ]
            );
        }

        $this->command->info('✅ Partners seeded: ' . count($partners));
    }
}