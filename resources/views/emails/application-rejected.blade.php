<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #dc2626; color: white; padding: 24px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="margin:0;">Application Needs Revision</h1>
        </div>
        <div style="background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb;">
            <p>Hi {{ $user->name }},</p>
            <p>After reviewing your application, our HR team was unable to approve it in its current state.</p>
            <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin: 20px 0; color: #7f1d1d;">
                <p style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #b91c1c; margin:0;">Reviewer's note</p>
                <p style="white-space: pre-wrap; margin-top: 8px;">{{ $reason }}</p>
            </div>
            <p>You can edit your application and resubmit once you've addressed the points above.</p>
            <a href="{{ url('/new-applications') }}" style="display:inline-block; background:#16a34a; color:white; padding:12px 24px; border-radius:8px; text-decoration:none; font-weight:600; margin-top:10px;">Update &amp; Resubmit</a>
        </div>
        <div style="background: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px;">
            <p>&copy; {{ date('Y') }} TOLO Finds. All rights reserved.</p>
        </div>
    </div>
</body>
</html>