<?php

namespace App\Http\Controllers;

use App\Models\ContactSubmission;
use App\Models\Notification;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ContactController extends Controller
{
    public function show(): Response
    {
        return Inertia::render('contact');
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name'    => ['required', 'string', 'max:255'],
            'email'   => ['required', 'email', 'max:255'],
            'phone'   => ['nullable', 'string', 'max:50'],
            'company' => ['nullable', 'string', 'max:255'],
            'subject' => ['required', 'string', 'max:255'],
            'message' => ['required', 'string', 'min:10', 'max:5000'],
            'agree'   => ['accepted'],
        ], [
            'name.required'    => 'Please enter your name.',
            'email.required'   => 'Please enter your email address.',
            'email.email'      => 'Please enter a valid email address.',
            'subject.required' => 'Please enter a subject.',
            'message.required' => 'Please write your message.',
            'message.min'      => 'Your message is too short.',
            'agree.accepted'   => 'You must agree to the Terms of Service and Privacy Policy.',
        ]);

        $submission = ContactSubmission::create([
            'name'       => $data['name'],
            'email'      => $data['email'],
            'phone'      => $data['phone'] ?? null,
            'company'    => $data['company'] ?? null,
            'subject'    => $data['subject'],
            'message'    => $data['message'],
            'status'     => 'new',
            'is_read'    => false,
            'replied_at' => null,
        ]);

        // 👇 Use 'info' — the only type your ENUM currently allows
        Notification::send([
            'scope'       => 'role',
            'target_role' => 'Support',
            'title'       => 'New Contact Message',
            'message'     => "{$submission->name} sent: {$submission->subject}",
            'type'        => 'info',
            'href'        => "/contact-messages/{$submission->id}",
            'user_id'     => null,
        ]);

        return back()->with('success', 'Thank you! Your message has been sent. We\'ll be in touch soon.');
    }
}