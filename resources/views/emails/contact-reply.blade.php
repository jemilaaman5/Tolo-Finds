<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #16a34a; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; }
        .footer { background: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px; }
        .quote { border-left: 3px solid #16a34a; padding-left: 15px; margin: 20px 0; color: #6b7280; font-style: italic; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Reply from ToloFinds</h1>
        </div>
        <div class="content">
            <p>Hello {{ $submission->name }},</p>
            
            <div style="white-space: pre-wrap;">{!! nl2br(e($body)) !!}</div>

            <div class="quote">
                <strong>Your original message:</strong><br>
                {{ $submission->message }}
            </div>
        </div>
        <div class="footer">
            <p>This email was sent in response to your inquiry on ToloFinds.</p>
            <p>&copy; {{ date('Y') }} ToloFinds. All rights reserved.</p>
        </div>
    </div>
</body>
</html>