import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Mail, Phone, Building2, Calendar, Send, AlertTriangle } from 'lucide-react';
import { FormEventHandler, useEffect, useRef, useState } from 'react';
import Swal from 'sweetalert2';

interface AdminMessage {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    company: string | null;
    subject: string | null;
    message: string;
    status: 'new' | 'read' | 'replied' | 'closed' | 'spam';
    is_read: boolean;
    replied_at: string | null;
    created_at: string;
}

interface Props {
    message: AdminMessage;
}

const textareaClass =
    'flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

export default function ContactMessageShow({ message }: Props) {
    const [status, setStatus] = useState(message.status);

    const [replySubject, setReplySubject] = useState(`Re: ${message.subject ?? 'Your inquiry'}`);
    const [replyBody, setReplyBody] = useState('');
    const [sendingReply, setSendingReply] = useState(false);
    const replyRef = useRef<HTMLTextAreaElement>(null);

    // Auto-focus reply box if ?reply=1
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('reply') === '1') {
            replyRef.current?.focus();
            replyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, []);

    const sendReply: FormEventHandler = (e) => {
        e.preventDefault();
        if (!replyBody.trim()) return;

        setSendingReply(true);
        router.post(
            `/contact-messages/${message.id}/reply`,
            { subject: replySubject, body: replyBody },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReplyBody('');
                    setStatus('replied'); // 👈 auto status change
                    Swal.fire({
                        icon: 'success',
                        title: 'Reply Sent',
                        text: 'Your email has been sent successfully.',
                        confirmButtonColor: '#16a34a',
                        timer: 2000,
                        timerProgressBar: true,
                    });
                },
                onError: () =>
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: 'Failed to send the email.',
                    }),
                onFinish: () => setSendingReply(false),
            },
        );
    };

    const markSpam = async () => {
        const result = await Swal.fire({
            title: 'Mark as spam?',
            text: 'This message will be marked as spam.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, mark as spam',
            confirmButtonColor: '#ea580c',
            reverseButtons: true,
        });
        if (!result.isConfirmed) return;

        router.post(
            `/contact-messages/${message.id}/mark-spam`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => setStatus('spam'), // 👈 auto status change
            },
        );
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Contact Messages', href: '/contact-messages' },
                { title: `#${message.id}`, href: `/contact-messages/${message.id}` },
            ]}
        >
            <Head title={`Message from ${message.name}`} />

            <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
                {/* Top bar */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <Link href="/contact-messages">
                            <Button variant="ghost" size="sm">
                                <ArrowLeft className="h-4 w-4" />
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-2xl font-semibold">{message.subject || '(no subject)'}</h1>
                            <p className="text-sm text-muted-foreground">
                                From {message.name} • {formatDate(message.created_at)}
                            </p>
                        </div>
                    </div>

                    {/* Current Status Badge */}
                    <StatusBadge status={status} />
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                    {/* Message body */}
                    <div className="space-y-4 md:col-span-2">
                        <div className="rounded-lg border p-6">
                            <div className="mb-4 flex flex-wrap gap-2 text-sm text-muted-foreground">
                                <span className="inline-flex items-center gap-1">
                                    <Mail className="h-4 w-4" />
                                    {message.email}
                                </span>
                                {message.phone && (
                                    <span className="inline-flex items-center gap-1">
                                        <Phone className="h-4 w-4" />
                                        {message.phone}
                                    </span>
                                )}
                                {message.company && (
                                    <span className="inline-flex items-center gap-1">
                                        <Building2 className="h-4 w-4" />
                                        {message.company}
                                    </span>
                                )}
                                <span className="inline-flex items-center gap-1">
                                    <Calendar className="h-4 w-4" />
                                    {formatDate(message.created_at)}
                                </span>
                            </div>

                            <div className="whitespace-pre-wrap text-sm leading-relaxed">{message.message}</div>
                        </div>

                        {message.replied_at && (
                            <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
                                ✓ Replied on {formatDate(message.replied_at)}
                            </div>
                        )}
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-4">
                        {/* Reply Form */}
                        <form onSubmit={sendReply} className="space-y-4 rounded-lg border p-6">
                            <h3 className="font-semibold">Reply via Email</h3>

                            <div>
                                <Label htmlFor="reply-subject">Subject</Label>
                                <input
                                    id="reply-subject"
                                    type="text"
                                    value={replySubject}
                                    onChange={(e) => setReplySubject(e.target.value)}
                                    className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
                                />
                            </div>

                            <div>
                                <Label htmlFor="reply-body">Message</Label>
                                <textarea
                                    id="reply-body"
                                    ref={replyRef}
                                    value={replyBody}
                                    onChange={(e) => setReplyBody(e.target.value)}
                                    placeholder="Type your reply here…"
                                    className={`mt-1 ${textareaClass}`}
                                    required
                                />
                            </div>

                            <Button type="submit" disabled={sendingReply || !replyBody.trim()} className="w-full">
                                {sendingReply ? (
                                    'Sending…'
                                ) : (
                                    <>
                                        <Send className="mr-2 h-4 w-4" />
                                        Send Reply
                                    </>
                                )}
                            </Button>
                        </form>

                        {/* Spam Action */}
                        {status !== 'spam' && (
                            <div className="rounded-lg border p-6">
                                <h3 className="font-semibold mb-3">Actions</h3>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full text-orange-600 hover:text-orange-700"
                                    onClick={markSpam}
                                >
                                    <AlertTriangle className="mr-2 h-4 w-4" />
                                    Mark as Spam
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

function formatDate(iso: string) {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function StatusBadge({ status }: { status: 'new' | 'read' | 'replied' | 'closed' | 'spam' }) {
    const map: Record<string, string> = {
        new: 'bg-blue-100 text-blue-800',
        read: 'bg-gray-100 text-gray-700',
        replied: 'bg-green-100 text-green-800',
        closed: 'bg-yellow-100 text-yellow-800',
        spam: 'bg-red-100 text-red-800',
    };
    return (
        <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-medium uppercase tracking-wide ${
                map[status] ?? 'bg-muted'
            }`}
        >
            {status}
        </span>
    );
}