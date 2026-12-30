<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class SendOtpNotification extends Notification
{
    use Queueable;

    public function __construct(public string $code) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Your login code — ' . config('app.name'))
            ->greeting('Hi,')
            ->line('Your one-time login code is:')
            ->line("**{$this->code}**")
            ->line('It expires in 10 minutes.')
            ->line("If you didn't request this, you can safely ignore it.");
    }
}