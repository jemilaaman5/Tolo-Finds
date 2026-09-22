<?php

namespace App\Mail;

use App\Models\Provider;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ApplicationRejectedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Provider $provider,
        public User $user,
        public string $reason,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Update on your provider application');
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.application-rejected',
            with: ['provider' => $this->provider, 'user' => $this->user, 'reason' => $this->reason],
        );
    }
}