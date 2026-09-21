import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import Swal from 'sweetalert2';
import { Building2, Send } from 'lucide-react';

interface Props {
    services: { id: number; title: string }[];
}

const textareaClass =
    'flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

export default function ServiceRequestCreate({ services }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        company_name: '',
        contact_name: '',
        contact_email: '',
        contact_phone: '',
        service_id: '' as number | '',
        service_title: '',
        description: '',
        site_address: '',
        city: '',
        sub_city: '',
        preferred_date: '',
        preferred_time: '',
        urgency: 'normal' as 'low' | 'normal' | 'high' | 'urgent',
        headcount: '' as number | '',
        estimated_hours: '' as number | '',
        budget_min: '' as number | '',
        budget_max: '' as number | '',
        billing_cycle: 'one-time' as 'one-time' | 'weekly' | 'monthly' | 'quarterly' | 'annual',
        special_requirements: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post('/service-request', {
            onError: (errs: Record<string, string>) => {
                const first = Object.values(errs)[0];
                Swal.fire({
                    icon: 'error',
                    title: 'Please check the form',
                    text: first ?? 'Some fields need attention.',
                });
            },
        });
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Service Requests', href: '/service-request' },
                { title: 'New Request', href: '/service-request/new' },
            ]}
        >
            <Head title="Corporate Service Request" />

            <div className="mx-auto max-w-3xl p-4 md:p-6">
                <div className="mb-6 flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                        <Building2 className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-semibold">Corporate Service Request</h1>
                        <p className="text-sm text-muted-foreground">
                            Tell us what your organization needs. Our team will review and
                            assign a verified provider.
                        </p>
                    </div>
                </div>

                <form
                    onSubmit={submit}
                    className="space-y-6 rounded-2xl border border-border bg-card p-6"
                >
                    {/* Company Info */}
                    <section>
                        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                            Company Information
                        </h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Company name *</Label>
                                <Input
                                    value={data.company_name}
                                    onChange={(e) => setData('company_name', e.target.value)}
                                />
                                {errors.company_name && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {errors.company_name}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Contact person *</Label>
                                <Input
                                    value={data.contact_name}
                                    onChange={(e) => setData('contact_name', e.target.value)}
                                />
                                {errors.contact_name && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {errors.contact_name}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Email *</Label>
                                <Input
                                    type="email"
                                    value={data.contact_email}
                                    onChange={(e) =>
                                        setData('contact_email', e.target.value)
                                    }
                                />
                                {errors.contact_email && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {errors.contact_email}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Phone *</Label>
                                <Input
                                    value={data.contact_phone}
                                    onChange={(e) =>
                                        setData('contact_phone', e.target.value)
                                    }
                                />
                                {errors.contact_phone && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {errors.contact_phone}
                                    </p>
                                )}
                            </div>
                        </div>
                    </section>

                    {/* Service */}
                    <section>
                        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                            What do you need?
                        </h2>
                        <div className="space-y-4">
                            <div>
                                <Label>Pick a service (or describe below)</Label>
                                <select
                                    value={data.service_id}
                                    onChange={(e) =>
                                        setData(
                                            'service_id',
                                            e.target.value ? Number(e.target.value) : '',
                                        )
                                    }
                                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                                >
                                    <option value="">— None / Other —</option>
                                    {services.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.title}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {!data.service_id && (
                                <div>
                                    <Label>Service title</Label>
                                    <Input
                                        value={data.service_title}
                                        onChange={(e) =>
                                            setData('service_title', e.target.value)
                                        }
                                        placeholder="e.g. Office deep cleaning"
                                    />
                                </div>
                            )}

                            <div>
                                <Label>Describe the job *</Label>
                                <textarea
                                    rows={6}
                                    value={data.description}
                                    onChange={(e) =>
                                        setData('description', e.target.value)
                                    }
                                    className={textareaClass}
                                />
                                {errors.description && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {errors.description}
                                    </p>
                                )}
                            </div>

                            <div>
                                <Label>Site address</Label>
                                <Input
                                    value={data.site_address}
                                    onChange={(e) =>
                                        setData('site_address', e.target.value)
                                    }
                                />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <Label>City</Label>
                                    <Input
                                        value={data.city}
                                        onChange={(e) => setData('city', e.target.value)}
                                    />
                                </div>
                                <div>
                                    <Label>Sub-city</Label>
                                    <Input
                                        value={data.sub_city}
                                        onChange={(e) =>
                                            setData('sub_city', e.target.value)
                                        }
                                    />
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Scheduling */}
                    <section>
                        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                            When & how urgent
                        </h2>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div>
                                <Label>Preferred date</Label>
                                <Input
                                    type="date"
                                    value={data.preferred_date}
                                    onChange={(e) =>
                                        setData('preferred_date', e.target.value)
                                    }
                                />
                                {errors.preferred_date && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {errors.preferred_date}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Preferred time</Label>
                                <Input
                                    type="time"
                                    value={data.preferred_time}
                                    onChange={(e) =>
                                        setData('preferred_time', e.target.value)
                                    }
                                />
                            </div>
                            <div>
                                <Label>Urgency *</Label>
                                <select
                                    value={data.urgency}
                                    onChange={(e) =>
                                        setData('urgency', e.target.value as any)
                                    }
                                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                                >
                                    <option value="low">Low</option>
                                    <option value="normal">Normal</option>
                                    <option value="high">High</option>
                                    <option value="urgent">Urgent</option>
                                </select>
                            </div>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Headcount needed</Label>
                                <Input
                                    type="number"
                                    min={1}
                                    value={data.headcount}
                                    onChange={(e) =>
                                        setData(
                                            'headcount',
                                            e.target.value ? Number(e.target.value) : '',
                                        )
                                    }
                                />
                            </div>
                            <div>
                                <Label>Estimated hours</Label>
                                <Input
                                    type="number"
                                    min={1}
                                    value={data.estimated_hours}
                                    onChange={(e) =>
                                        setData(
                                            'estimated_hours',
                                            e.target.value
                                                ? Number(e.target.value)
                                                : '',
                                        )
                                    }
                                />
                            </div>
                        </div>
                    </section>

                    {/* Budget */}
                    <section>
                        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                            Budget
                        </h2>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div>
                                <Label>Budget min (ETB)</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    value={data.budget_min}
                                    onChange={(e) =>
                                        setData(
                                            'budget_min',
                                            e.target.value ? Number(e.target.value) : '',
                                        )
                                    }
                                />
                            </div>
                            <div>
                                <Label>Budget max (ETB)</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    value={data.budget_max}
                                    onChange={(e) =>
                                        setData(
                                            'budget_max',
                                            e.target.value ? Number(e.target.value) : '',
                                        )
                                    }
                                />
                                {errors.budget_max && (
                                    <p className="mt-1 text-xs text-red-500">
                                        {errors.budget_max}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Billing cycle</Label>
                                <select
                                    value={data.billing_cycle}
                                    onChange={(e) =>
                                        setData('billing_cycle', e.target.value as any)
                                    }
                                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                                >
                                    <option value="one-time">One-time</option>
                                    <option value="weekly">Weekly</option>
                                    <option value="monthly">Monthly</option>
                                    <option value="quarterly">Quarterly</option>
                                    <option value="annual">Annual</option>
                                </select>
                            </div>
                        </div>

                        <div className="mt-4">
                            <Label>Special requirements</Label>
                            <textarea
                                rows={3}
                                value={data.special_requirements}
                                onChange={(e) =>
                                    setData('special_requirements', e.target.value)
                                }
                                className={textareaClass}
                            />
                        </div>
                    </section>

                    <div className="flex justify-end border-t border-border pt-4">
                        <Button type="submit" disabled={processing}>
                            <Send className="mr-2 h-4 w-4" />
                            {processing ? 'Submitting…' : 'Submit request'}
                        </Button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}