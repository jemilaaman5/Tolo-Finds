import React, { useState, useEffect } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import { 
    Search, Eye, Ban, Wrench, MapPin, Plus, 
    Clock, CheckCircle2, AlertCircle, PlayCircle, Lock, ShieldAlert 
} from 'lucide-react';

interface ServiceOrderRow {
    id: string;
    service_name: string;
    category_title: string | null;
    status: string;
    address: string;
    price_etb: number;
    created_at: string;
    provider_name: string | null;
}

interface Props {
    requests: {
        data: ServiceOrderRow[];
        links: { url: string | null; label: string; active: boolean }[];
        total: number;
    };
    statuses: string[];
    filters: { search?: string; status?: string };
    isApproved?: boolean;
}

export default function ServiceRequestIndex({ requests, statuses, filters = {}, isApproved = false }: Props) {
    const [search, setSearch] = useState(filters.search || '');

    const statusStyles: Record<string, string> = {
        pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200',
        accepted: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200',
        in_progress: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200',
        completed: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
        cancelled: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
    };

    const handleNewRequestClick = () => {
        if (!isApproved) {
            Swal.fire({
                title: 'Verification Required',
                text: 'Your account must be verified before you can create new requests. Please complete the corporate onboarding.',
                icon: 'warning',
                confirmButtonText: 'Go to Onboarding',
                confirmButtonColor: '#10b981',
            }).then((result) => {
                if (result.isConfirmed) {
                    router.get('/client-onboarding');
                }
            });
            return;
        }
        router.get('/service-request/create');
    };

    const stats = {
        total: requests.total || requests.data.length,
        pending: requests.data.filter(r => r.status === 'pending').length,
        in_progress: requests.data.filter(r => r.status === 'in_progress' || r.status === 'accepted').length,
        completed: requests.data.filter(r => r.status === 'completed').length,
    };

    return (
        <AppLayout>
            <Head title="My Service Requests" />
            <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
                
                {/* 🚨 ALERT BANNER: Shows if not approved */}
                {!isApproved && (
                    <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-md shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <ShieldAlert className="h-6 w-6 text-yellow-600 mt-0.5 flex-shrink-0" />
                            <div>
                                <h3 className="text-sm font-bold text-yellow-800">Account Verification Required</h3>
                                <p className="text-sm text-yellow-700 mt-1">
                                    You can view this page, but you must verify your corporate account to make new requests.
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => router.get('/client-onboarding')}
                            className="whitespace-nowrap bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-md text-sm font-semibold transition"
                        >
                            Verify Now
                        </button>
                    </div>
                )}

                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Wrench size={28} className="text-blue-600" />
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">My Service Requests</h1>
                    </div>
                    
                    <button
                        onClick={handleNewRequestClick}
                        className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-md transition shadow-sm w-full sm:w-auto justify-center font-medium ${
                            isApproved 
                                ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                                : 'bg-gray-200 hover:bg-gray-300 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                        }`}
                    >
                        {isApproved ? <Plus size={18} /> : <Lock size={18} />} 
                        New Request
                    </button>
                </div>

                {/* Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard title="Total Requests" value={stats.total} icon={<Wrench size={20} />} color="blue" />
                    <StatCard title="Pending" value={stats.pending} icon={<Clock size={20} />} color="yellow" />
                    <StatCard title="In Progress" value={stats.in_progress} icon={<PlayCircle size={20} />} color="indigo" />
                    <StatCard title="Completed" value={stats.completed} icon={<CheckCircle2 size={20} />} color="green" />
                </div>

                {/* Filters */}
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 flex flex-col md:flex-row gap-3 border border-gray-200 dark:border-gray-700">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-3 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search by ID, service name, or address..."
                            className="w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && router.get('/service-request', { search })}
                        />
                    </div>
                    <select
                        className="w-full md:w-56 px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500"
                        value={filters.status || ''}
                        onChange={(e) => router.get('/service-request', { ...filters, status: e.target.value || undefined })}
                    >
                        <option value="">All Statuses</option>
                        {statuses.map((s) => <option key={s} value={s}>{s.replace('_', ' ').toUpperCase()}</option>)}
                    </select>
                </div>

                {/* Table */}
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-900/50">
                                <tr>
                                    {['ID / Date', 'Service', 'Location', 'Provider', 'Status', 'Actions'].map(h => (
                                        <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                                {requests.data.map((req) => (
                                    <tr key={req.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">{req.id}</div>
                                            <div className="text-xs text-gray-500">{new Date(req.created_at).toLocaleDateString()}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-sm text-gray-900 dark:text-gray-100">{req.service_name}</div>
                                            {req.category_title && <div className="text-xs text-gray-500">{req.category_title}</div>}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-1 max-w-[200px] truncate">
                                                <MapPin size={14} className="text-gray-400 shrink-0 mt-0.5"/> 
                                                {req.address}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                                            {req.provider_name || <span className="text-gray-400 italic">Unassigned</span>}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusStyles[req.status] || 'bg-gray-100 text-gray-800'}`}>
                                                {req.status.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => router.get(`/service-request/${req.id}`)}
                                                    className="p-1.5 bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 rounded transition"
                                                    title="View Details"
                                                >
                                                    <Eye size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {requests.data.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                                            <div className="flex flex-col items-center justify-center">
                                                <AlertCircle size={32} className="text-gray-300 mb-2" />
                                                <p>No service requests found.</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        </AppLayout>
    );
}

function StatCard({ title, value, icon, color }: { title: string; value: number; icon: React.ReactNode; color: string }) {
    const colorMap: Record<string, string> = {
        blue: 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
        yellow: 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400',
        indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400',
        green: 'bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-5 flex items-center gap-4">
            <div className={`p-3 rounded-lg ${colorMap[color]}`}>
                {icon}
            </div>
            <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{value}</h3>
            </div>
        </div>
    );
}