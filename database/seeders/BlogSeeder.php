<?php

namespace Database\Seeders;

use App\Models\Blog;
use App\Models\BlogCategory;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class BlogSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Author (fallback to first user)
        $authorId = User::query()->value('id');

        if (! $authorId) {
            $this->command->warn('⚠️  No users found. Create a user first, then re-run.');
            return;
        }

        // 2. Categories
        $categories = [
            ['name' => 'Guides',  'description' => 'How-to guides and step-by-step tutorials.'],
            ['name' => 'Reviews', 'description' => 'Honest reviews of services and providers.'],
            ['name' => 'Tips',    'description' => 'Practical tips for everyday life.'],
            ['name' => 'News',    'description' => 'Updates and announcements.'],
        ];

        foreach ($categories as $index => $c) {
            BlogCategory::updateOrCreate(
                ['slug' => Str::slug($c['name'])],
                [
                    'name'        => $c['name'],
                    'slug'        => Str::slug($c['name']),
                    'description' => $c['description'],
                    'image'       => null,
                    'sort_order'  => $index + 1,
                    'status'      => true,
                ]
            );
        }

        // 3. Sample blogs
        $blogs = [
            [
                'title'     => 'How to Hire a Trusted Plumber in Addis Ababa',
                'category'  => 'guides',
                'excerpt'   => 'A practical guide to spotting red flags, checking credentials, and getting fair quotes for plumbing work.',
                'image'     => 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?w=800',
                'read_time' => 6,
            ],
            [
                'title'     => 'Top 5 Cleaning Services Trending in Ethiopia',
                'category'  => 'reviews',
                'excerpt'   => 'We compared ratings, pricing, and reliability across the biggest cleaning providers this quarter.',
                'image'     => 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=800',
                'read_time' => 5,
            ],
            [
                'title'     => 'The Ultimate Moving Checklist for 2026',
                'category'  => 'tips',
                'excerpt'   => 'Everything you need to plan a smooth relocation — from packing tips to choosing the right movers.',
                'image'     => 'https://images.unsplash.com/photo-1600585152220-90363fe7e115?w=800',
                'read_time' => 8,
            ],
            [
                'title'     => 'Why Smart Home Security Is Booming in Addis',
                'category'  => 'news',
                'excerpt'   => 'CCTV, smart locks, and access control systems are becoming standard in new homes.',
                'image'     => 'https://images.unsplash.com/photo-1558002038-1055907df827?w=800',
                'read_time' => 4,
            ],
            [
                'title'     => 'A Beginner\'s Guide to Home Beauty Services',
                'category'  => 'guides',
                'excerpt'   => 'Salon-quality treatments at home — what to expect and how to choose a provider.',
                'image'     => 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800',
                'read_time' => 5,
            ],
            [
                'title'     => '5 Signs Your Car Needs Immediate Service',
                'category'  => 'tips',
                'excerpt'   => 'Don\'t ignore these early warning signs — they can save you thousands in repairs.',
                'image'     => 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800',
                'read_time' => 6,
            ],
        ];

        foreach ($blogs as $index => $b) {
            $categoryId = BlogCategory::where('slug', $b['category'])->value('id');

            Blog::updateOrCreate(
                ['slug' => Str::slug($b['title'])],
                [
                    'blog_category_id' => $categoryId,
                    'author_id'        => $authorId,
                    'title'            => $b['title'],
                    'slug'             => Str::slug($b['title']),
                    'excerpt'          => $b['excerpt'],
                    'content'          => '<p>' . $b['excerpt'] . '</p>',
                    'featured_image'   => $b['image'],
                    'tags'             => ['tips', 'guide'],
                    'read_time'        => $b['read_time'],
                    'views'            => 0,
                    'is_featured'      => $index < 3,
                    'allow_comments'   => true,
                    'published_at'     => now()->subDays(($index + 1) * 2),
                    'status'           => 'published',
                ]
            );
        }

        $this->command->info('✅ Blog categories seeded: ' . count($categories));
        $this->command->info('✅ Blogs seeded: ' . count($blogs));
    }
}