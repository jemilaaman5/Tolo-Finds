<?php

namespace App\Mail;

use App\Models\CorporateClient;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class CorporateRejectedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public CorporateClient $client,
        public User $user,
        public string $reason,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Update on your corporate application');
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.corporate-rejected',
            with: [
                'client' => $this->client,
                'user'   => $this->user,
                'reason' => $this->reason,
            ],
        );
    }
}