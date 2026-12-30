<?php

namespace App\Services;

use App\Models\EmailOtp;
use App\Models\User;
use App\Notifications\SendOtpNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;

class OtpService
{
    public const TTL_MINUTES = 10;

    public function generate(string $email, string $purpose = 'login'): string
    {
        EmailOtp::where('email', $email)
            ->where('purpose', $purpose)
            ->whereNull('used_at')
            ->delete();

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        EmailOtp::create([
            'email'      => $email,
            'code_hash'  => Hash::make($code),
            'purpose'    => $purpose,
            'expires_at' => now()->addMinutes(self::TTL_MINUTES),
            'attempts'   => 0,
        ]);

        Notification::route('mail', $email)
            ->notify(new SendOtpNotification($code));

        return $code;
    }

    public function verify(
        string $email,
        string $code,
        string $purpose = 'login',
        ?string $referralCode = null
    ): ?User {
        $otp = EmailOtp::where('email', $email)
            ->where('purpose', $purpose)
            ->whereNull('used_at')
            ->orderByDesc('id')
            ->first();

        if (! $otp || ! $otp->isValid()) {
            return null;
        }

        if (! $otp->matches($code)) {
            $otp->increment('attempts');
            return null;
        }

        return DB::transaction(function () use ($otp, $email, $referralCode) {
            $otp->used_at = now();
            $otp->save();

            $user = User::firstOrCreateFromEmail($email, $referralCode);

            if (! $user->is_active) {
                return null;
            }

            if (! $user->email_verified_at) {
                $user->email_verified_at = now();
            }
            $user->last_seen_at = now();
            $user->save();

            return $user;
        });
    }
}