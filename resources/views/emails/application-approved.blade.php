<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #16a34a; color: white; padding: 24px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="margin:0;">🎉 You're Approved!</h1>
        </div>
        <div style="background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb;">
            <p>Hi {{ $user->name }},</p>
            <p>Congratulations! Your provider application has been approved. You can now start receiving bookings on TOLO Finds.</p>
            <a href="{{ url('/dashboard') }}" style="display:inline-block; background:#16a34a; color:white; padding:12px 24px; border-radius:8px; text-decoration:none; font-weight:600; margin-top:10px;">Go to Dashboard</a>
        </div>
        <div style="background: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px;">
            <p>&copy; {{ date('Y') }} TOLO Finds. All rights reserved.</p>
        </div>
    </div>
</body>
</html>