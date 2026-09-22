<?php

namespace App\Mail;

use App\Models\Provider;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ApplicationSubmittedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Provider $provider,
        public User $user,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Your provider application has been received');
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.application-submitted',
            with: ['provider' => $this->provider, 'user' => $this->user],
        );
    }
}