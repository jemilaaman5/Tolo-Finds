<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #16a34a; color: white; padding: 24px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="margin:0;">Application Received</h1>
        </div>
        <div style="background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb;">
            <p>Hi {{ $user->name }},</p>
            <p>Thank you for applying to become a service provider on TOLO Finds. We've received your application and our HR team is now reviewing it.</p>
            <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px; margin: 20px 0;">
                <strong>Application ID:</strong> #{{ $provider->id }}<br>
                <strong>Submitted:</strong> {{ $provider->submitted_at?->format('M d, Y H:i') ?? now()->format('M d, Y H:i') }}<br>
                <strong>Status:</strong> Under Review
            </div>
            <p>Our team typically reviews applications within <strong>24–48 hours</strong>. You'll receive another email as soon as a decision is made.</p>
            <a href="{{ url('/new-applications/status') }}" style="display:inline-block; background:#16a34a; color:white; padding:12px 24px; border-radius:8px; text-decoration:none; font-weight:600; margin-top:10px;">View Application Status</a>
        </div>
        <div style="background: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px;">
            <p>&copy; {{ date('Y') }} TOLO Finds. All rights reserved.</p>
        </div>
    </div>
</body>
</html>