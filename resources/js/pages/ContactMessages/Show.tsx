import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Mail, Phone, Building2, Calendar, Reply, Trash2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import Swal from 'sweetalert2';

interface AdminMessage {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    company: string | null;
    subject: string | null;
    message: string;
    status: 'new' | 'read' | 'replied' | 'archived' | 'spam';
    is_read: boolean;
    priority: 'low' | 'normal' | 'high' | 'urgent';
    notes: string | null;
    assigned_to: number | null;
    assigned_user: { id: number; name: string } | null;
    replied_at: string | null;
    created_at: string;
}

interface Props {
    message: AdminMessage;
    users: { id: number; name: string }[];
}

const textareaClass =
    'flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

export default function ContactMessageShow({ message, users }: Props) {
    const [status, setStatus] = useState(message.status);
    const [priority, setPriority] = useState(message.priority);
    const [assignedTo, setAssignedTo] = useState<number | ''>(
        message.assigned_to ?? '',
    );
    const [notes, setNotes] = useState(message.notes ?? '');
    const [processing, setProcessing] = useState(false);

    const save: FormEventHandler = (e) => {
        e.preventDefault();
        setProcessing(true);

        router.put(
            `/contact-messages/${message.id}`,
            {
                status,
                priority,
                assigned_to: assignedTo === '' ? null : assignedTo,
                notes,
            },
            {
                preserveScroll: true,
                onSuccess: () =>
                    Swal.fire({
                        icon: 'success',
                        title: 'Saved',
                        text: 'Message updated successfully.',
                        confirmButtonColor: '#16a34a',
                        timer: 1800,
                        timerProgressBar: true,
                    }),
                onError: () =>
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: 'Could not save the message.',
                    }),
                onFinish: () => setProcessing(false),
            },
        );
    };

    const markReplied = () => {
        router.post(
            `/contact-messages/${message.id}/mark-replied`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => setStatus('replied'),
            },
        );
    };

    const destroy = async () => {
        const result = await Swal.fire({
            title: 'Delete this message?',
            text: 'This cannot be undone.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, delete it',
            confirmButtonColor: '#dc2626',
            reverseButtons: true,
        });
        if (!result.isConfirmed) return;

        router.delete(`/contact-messages/${message.id}`, {
            onSuccess: () =>
                Swal.fire({
                    icon: 'success',
                    title: 'Deleted',
                    timer: 1500,
                    showConfirmButton: false,
                }),
        });
    };

    const mailtoLink = `mailto:${message.email}?subject=${encodeURIComponent(
        'Re: ' + (message.subject ?? 'Your inquiry'),
    )}`;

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
                            <h1 className="text-2xl font-semibold">
                                {message.subject || '(no subject)'}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                From {message.name} • {formatDate(message.created_at)}
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <a href={mailtoLink}>
                            <Button variant="outline">
                                <Reply className="mr-2 h-4 w-4" />
                                Reply by email
                            </Button>
                        </a>
                        <Button
                            variant="ghost"
                            className="text-red-500 hover:text-red-700"
                            onClick={destroy}
                        >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                        </Button>
                    </div>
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

                            <div className="whitespace-pre-wrap text-sm leading-relaxed">
                                {message.message}
                            </div>
                        </div>

                        {message.replied_at && (
                            <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
                                ✓ Replied on {formatDate(message.replied_at)}
                            </div>
                        )}

                        {/* Notes */}
                        <div className="rounded-lg border p-6">
                            <Label htmlFor="notes">Internal notes</Label>
                            <textarea
                                id="notes"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Notes visible only to your team…"
                                className={`mt-2 ${textareaClass}`}
                            />
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-4">
                        <form
                            onSubmit={save}
                            className="space-y-4 rounded-lg border p-6"
                        >
                            <div>
                                <Label htmlFor="status">Status</Label>
                                <select
                                    id="status"
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value as any)}
                                    className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
                                >
                                    <option value="new">New</option>
                                    <option value="read">Read</option>
                                    <option value="replied">Replied</option>
                                    <option value="archived">Archived</option>
                                    <option value="spam">Spam</option>
                                </select>
                            </div>

                            <div>
                                <Label htmlFor="priority">Priority</Label>
                                <select
                                    id="priority"
                                    value={priority}
                                    onChange={(e) => setPriority(e.target.value as any)}
                                    className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
                                >
                                    <option value="low">Low</option>
                                    <option value="normal">Normal</option>
                                    <option value="high">High</option>
                                    <option value="urgent">Urgent</option>
                                </select>
                            </div>

                            <div>
                                <Label htmlFor="assigned_to">Assigned to</Label>
                                <select
                                    id="assigned_to"
                                    value={assignedTo}
                                    onChange={(e) =>
                                        setAssignedTo(
                                            e.target.value ? Number(e.target.value) : '',
                                        )
                                    }
                                    className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
                                >
                                    <option value="">— Unassigned —</option>
                                    {users.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <Button type="submit" disabled={processing} className="w-full">
                                {processing ? 'Saving…' : 'Save changes'}
                            </Button>

                            {status !== 'replied' && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full"
                                    onClick={markReplied}
                                >
                                    <Reply className="mr-2 h-4 w-4" />
                                    Mark as replied
                                </Button>
                            )}
                        </form>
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