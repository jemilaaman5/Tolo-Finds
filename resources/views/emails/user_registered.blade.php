<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Your ToloFinds Account</title>
</head>
<body style="margin:0; padding:0; background:#ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#111827; line-height:1.55;">

    <div style="max-width:560px; margin:0 auto; padding:40px 24px;">

        <!-- Brand -->
        <p style="margin:0 0 32px 0; font-size:16px; font-weight:700; color:#16a34a; letter-spacing:-0.3px;">
            ToloFinds
        </p>

        <!-- Heading -->
        <h1 style="margin:0 0 16px 0; font-size:20px; font-weight:600; color:#111827;">
            Your account is ready
        </h1>

        <p style="margin:0 0 24px 0; font-size:15px; color:#374151;">
            Your ToloFinds account has been created. Use the details below to sign in.
        </p>

        <!-- Credentials -->
        <table cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; margin-bottom:28px;">
            <tr>
                <td style="padding:12px 0; border-bottom:1px solid #e5e7eb; font-size:13px; color:#6b7280; width:110px; vertical-align:top;">
                    Email
                </td>
                <td style="padding:12px 0; border-bottom:1px solid #e5e7eb; font-size:14px; color:#111827; word-break:break-all;">
                    {{ $email }}
                </td>
            </tr>
            <tr>
                <td style="padding:12px 0; border-bottom:1px solid #e5e7eb; font-size:13px; color:#6b7280; vertical-align:top;">
                    Password
                </td>
                <td style="padding:12px 0; border-bottom:1px solid #e5e7eb; font-size:14px; color:#111827; font-family:'SFMono-Regular', Consolas, monospace; word-break:break-all;">
                    {{ $password }}
                </td>
            </tr>
        </table>

        <!-- CTA -->
        <p style="margin:0 0 32px 0;">
            <a href="{{ url('/login') }}" style="display:inline-block; padding:10px 20px; background:#16a34a; color:#ffffff; font-size:14px; font-weight:600; text-decoration:none; border-radius:8px;">
                Sign in
            </a>
        </p>

        <!-- Notice -->
        <p style="margin:0 0 32px 0; font-size:13px; color:#6b7280;">
            For your security, please change your password after your first sign-in. If you didn't create this account, you can ignore this email.
        </p>

        <!-- Footer -->
        <p style="margin:0; padding-top:24px; border-top:1px solid #e5e7eb; font-size:12px; color:#9ca3af;">
            ToloFinds &middot; This is an automated message, please don't reply.
        </p>

    </div>

</body>
</html>