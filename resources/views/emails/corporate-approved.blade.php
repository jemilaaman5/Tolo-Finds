<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Approved</title></head>
<body style="margin:0;padding:0;background:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;line-height:1.55;">
    <div style="max-width:560px;margin:0 auto;padding:40px 24px;">
        <p style="margin:0 0 32px 0;font-size:16px;font-weight:700;color:#16a34a;">ToloFinds</p>

        <h1 style="margin:0 0 16px 0;font-size:20px;font-weight:600;">Your corporate account is approved 🎉</h1>

        <p style="margin:0 0 24px 0;font-size:15px;color:#374151;">
            Hi {{ $user->name }}, your corporate account for <strong>{{ $client->company_name }}</strong> has been reviewed and approved. You can now use corporate features on ToloFinds.
        </p>

        <p style="margin:0 0 32px 0;">
            <a href="{{ url('/dashboard') }}" style="display:inline-block;padding:10px 20px;background:#16a34a;color:#fff;font-size:14px;font-weight:600;text-decoration:none;border-radius:8px;">
                Go to Dashboard
            </a>
        </p>

        <p style="margin:0;padding-top:24px;border-top:1px solid #e5e7eb;font-size:12px;color:#9ca3af;">
            ToloFinds &middot; This is an automated message, please don't reply.
        </p>
    </div>
</body>
</html>