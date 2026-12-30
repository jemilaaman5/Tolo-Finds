import React from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import Swal from 'sweetalert2';
import { ArrowLeft, MapPin, Phone, User, Ban, Calendar, Wrench, ShieldCheck } from 'lucide-react';

interface ServiceOrderPayload {
    id: string;
    service_name: string;
    category_title: string | null;
    status: string;
    address: string;
    notes: string | null;
    before_photo_url: string | null;
    provider_completion_photo_url: string | null;
    location_label: string | null;
    price_etb: number;
    provider_name: string | null;
    provider_phone: string | null;
    created_at: string;
}

interface Props {
    request: ServiceOrderPayload;
    customer: { name: string; phone: string | null } | null;
    provider_service?: { name: string; price_etb: number; provider_name: string | null; provider_phone: string | null; } | null;
}

export default function ServiceRequestShow({ request, customer, provider_service }: Props) {
    const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    const swalDark = { background: isDark ? '#1f2937' : '#fff', color: isDark ? '#f3f4f6' : '#111827' };

    const handleCancel = () => {
        Swal.fire({
            title: 'Cancel Request?',
            text: "Are you sure you want to cancel this service request?",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc2626',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Yes, cancel it',
            cancelButtonText: 'Keep it',
            ...swalDark
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(`/service-request/${request.id}/cancel`);
            }
        });
    };

    return (
        <AppLayout>
            <Head title={`Request ${request.id}`} />
            <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6">
                <button onClick={() => router.get('/service-request')} className="text-sm flex items-center gap-1 text-gray-500 hover:text-gray-800 transition-colors">
                    <ArrowLeft size={16} /> Back to Requests
                </button>

                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                    
                    {/* Header */}
                    <div className="flex justify-between items-start mb-6 border-b border-gray-200 dark:border-gray-700 pb-4">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                <Wrench size={24} className="text-blue-600"/> {request.service_name}
                            </h1>
                            <div className="text-sm text-gray-500 font-mono mt-1">ID: {request.id}</div>
                        </div>
                        <div className="text-right">
                            <span className={`inline-flex px-3 py-1 rounded-full text-sm font-bold uppercase ${
                                request.status === 'completed' ? 'bg-green-100 text-green-800' :
                                request.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                                'bg-yellow-100 text-yellow-800'
                            }`}>
                                {request.status.replace('_', ' ')}
                            </span>
                            <div className="text-sm text-gray-500 mt-2 flex items-center justify-end gap-1">
                                <Calendar size={14} /> {new Date(request.created_at).toLocaleString()}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        
                        {/* Left Column */}
                        <div className="space-y-5">
                            <div>
                                <h3 className="text-xs font-semibold text-gray-500 uppercase">Category</h3>
                                <p className="text-sm mt-1 font-medium">{request.category_title}</p>
                            </div>

                            <div>
                                <h3 className="text-xs font-semibold text-gray-500 uppercase">Location</h3>
                                <p className="flex items-start gap-2 text-sm mt-1">
                                    <MapPin size={16} className="text-gray-400 mt-0.5"/> {request.address}
                                </p>
                            </div>
                            
                            <div>
                                <h3 className="text-xs font-semibold text-gray-500 uppercase">Notes / Description</h3>
                                <p className="text-sm mt-1 text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-gray-900 p-3 rounded border border-gray-100 dark:border-gray-700">
                                    {request.notes || 'No notes provided.'}
                                </p>
                            </div>
                        </div>

                        {/* Right Column */}
                        <div className="space-y-5">
                            {provider_service && (
                                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-100 dark:border-blue-800">
                                    <h3 className="text-xs font-bold text-blue-800 dark:text-blue-300 uppercase flex items-center gap-1 mb-2">
                                        <ShieldCheck size={14} /> Assigned Provider
                                    </h3>
                                    <div className="font-medium text-gray-900 dark:text-gray-100">{provider_service.provider_name}</div>
                                    <div className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1 mt-1">
                                        <Phone size={14} /> {provider_service.provider_phone || 'Phone not provided'}
                                    </div>
                                </div>
                            )}

                            <div>
                                <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">Photos</h3>
                                <div className="grid grid-cols-2 gap-2">
                                    {request.before_photo_url ? (
                                        <div>
                                            <div className="text-xs text-gray-400 mb-1">Before</div>
                                            <a href={request.before_photo_url} target="_blank" rel="noreferrer">
                                                <img src={request.before_photo_url} className="w-full h-32 object-cover rounded border border-gray-200 dark:border-gray-700" alt="Before" />
                                            </a>
                                        </div>
                                    ) : (
                                        <div className="text-sm text-gray-400 italic">No photos yet</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="mt-8 pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
                        <div>
                            <p className="text-xs text-gray-500 uppercase font-semibold">Total Price</p>
                            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                ETB {(provider_service?.price_etb || request.price_etb || 0).toLocaleString()}
                            </div>
                        </div>
                        <div className="flex gap-2">
                            {['pending', 'accepted'].includes(request.status) && (
                                <button 
                                    onClick={handleCancel}
                                    className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center gap-2 transition-colors font-medium text-sm"
                                >
                                    <Ban size={16}/> Cancel Request
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}