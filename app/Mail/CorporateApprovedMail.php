<?php

namespace App\Mail;

use App\Models\CorporateClient;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class CorporateApprovedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public CorporateClient $client,
        public User $user,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Your corporate account was approved 🎉');
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.corporate-approved',
            with: ['client' => $this->client, 'user' => $this->user],
        );
    }
}