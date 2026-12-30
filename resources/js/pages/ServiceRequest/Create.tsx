import React, { useState, useEffect, useRef } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import { ArrowLeft, Wrench, Save, X, MapPin, Loader2, Navigation, CheckCircle2 } from 'lucide-react';

declare global {
    interface Window {
        L: any;
    }
}

interface ProviderService {
    id: number;
    name: string;
    price_etb: number | null;
    provider_user_id: number | null;
}

interface Category {
    id: number;
    name: string;
    emoji: string | null;
    provider_services: ProviderService[];
}

interface Props {
    client: { company_name: string; address_line: string | null; city: string | null };
    categories: Category[];
}

export default function ServiceRequestCreate({ client, categories = [] }: Props) {
    const [form, setForm] = useState({
        category_id: '',
        service_id: '' as number | string,
        address: '',
        notes: '',
        preferred_at: '',
    });
    
    const [processing, setProcessing] = useState(false);
    const [selectedServicePrice, setSelectedServicePrice] = useState<number | null>(null);

    // Map Modal State
    const [showMap, setShowMap] = useState(false);
    const [locating, setLocating] = useState(false);
    const [mapLoading, setMapLoading] = useState(false);
    
    const mapRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<any>(null);
    const markerRef = useRef<any>(null);

    // Derived state
    const selectedCategory = categories.find(c => c.id === Number(form.category_id));
    const availableServices = selectedCategory?.provider_services || [];

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.address) {
            alert("Please select a location on the map first.");
            return;
        }
        setProcessing(true);
        router.post('/service-request', form, {
            onFinish: () => setProcessing(false),
        });
    };

    // When a service is selected, we just update the UI (price display)
    // The backend will securely fetch the actual price and provider.
    const handleServiceChange = (serviceId: number) => {
        setForm({ ...form, service_id: serviceId });
        const service = availableServices.find(s => s.id === serviceId);
        setSelectedServicePrice(service?.price_etb || null);
    };

    // --- Map Logic ---
    useEffect(() => {
        if (!showMap) return;
        if (!document.getElementById('leaflet-css')) {
            const link = document.createElement('link');
            link.id = 'leaflet-css';
            link.rel = 'stylesheet';
            link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
            document.head.appendChild(link);
        }
        if (!window.L) {
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
            script.async = true;
            script.onload = startLocationFlow;
            document.body.appendChild(script);
        } else {
            startLocationFlow();
        }
    }, [showMap]);

    const startLocationFlow = () => {
        setMapLoading(true);
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser');
            initMap(9.0300, 38.7400);
            setMapLoading(false);
            return;
        }
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                initMap(latitude, longitude);
                await fetchAddress(latitude, longitude);
                setMapLoading(false);
            },
            (error) => {
                initMap(9.0300, 38.7400); // Fallback to Addis Ababa
                setMapLoading(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const initMap = (lat: number, lng: number) => {
        if (!mapRef.current || !window.L) return;
        
        if (mapInstanceRef.current) {
            mapInstanceRef.current.remove();
        }

        const map = window.L.map(mapRef.current).setView([lat, lng], 15);
        mapInstanceRef.current = map;

        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(map);

        const customIcon = window.L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
            iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
        });

        markerRef.current = window.L.marker([lat, lng], { icon: customIcon }).addTo(map);

        map.on('click', async (e: any) => {
            const { lat, lng } = e.latlng;
            markerRef.current.setLatLng(e.latlng);
            await fetchAddress(lat, lng);
        });

        setTimeout(() => map.invalidateSize(), 100);
    };

    const fetchAddress = async (lat: number, lng: number) => {
        setLocating(true);
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
            const data = await res.json();
            if (data && data.display_name) {
                setForm((prev) => ({ ...prev, address: data.display_name }));
            } else {
                setForm((prev) => ({ ...prev, address: `${lat.toFixed(5)}, ${lng.toFixed(5)}` }));
            }
        } catch (error) {
            setForm((prev) => ({ ...prev, address: `${lat.toFixed(5)}, ${lng.toFixed(5)}` }));
        } finally {
            setLocating(false);
        }
    };

    useEffect(() => {
        if (!showMap && mapInstanceRef.current) {
            mapInstanceRef.current.remove();
            mapInstanceRef.current = null;
            markerRef.current = null;
        }
    }, [showMap]);

    return (
        <AppLayout>
            <Head title="New Service Request" />
            
            <div className="p-4 md:p-8 w-full max-w-5xl mx-auto">
                <button onClick={() => router.get('/service-request')} className="text-sm text-gray-500 flex items-center mb-6 hover:text-gray-800 transition-colors">
                    <ArrowLeft size={16} className="mr-1"/> Back to Requests
                </button>

                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 md:p-8">
                    <h1 className="text-2xl md:text-3xl font-bold mb-8 text-gray-900 dark:text-gray-100 flex items-center gap-3">
                        <Wrench size={28} className="text-blue-600" /> New Service Request
                    </h1>

                    <form onSubmit={submit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            
                            {/* Category */}
                            <div>
                                <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Category *</label>
                                <select
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                    value={form.category_id}
                                    onChange={e => {
                                        setForm({ ...form, category_id: e.target.value, service_id: '' });
                                        setSelectedServicePrice(null);
                                    }}
                                    required
                                >
                                    <option value="">Select a category...</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>{cat.emoji} {cat.name}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Service */}
                            <div>
                                <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Service Needed *</label>
                                {form.category_id ? (
                                    <select
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500"
                                        value={form.service_id}
                                        onChange={e => handleServiceChange(Number(e.target.value))}
                                        required
                                    >
                                        <option value="">Select a service...</option>
                                        {availableServices.map((srv) => (
                                            <option key={srv.id} value={srv.id}>
                                                {srv.name} {srv.price_etb ? `(ETB ${srv.price_etb})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <div className="w-full px-4 py-2.5 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-400 text-sm">
                                        Select a category first
                                    </div>
                                )}
                            </div>

                            {/* Estimated Price Display */}
                            {selectedServicePrice !== null && (
                                <div className="md:col-span-2 bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 p-3 rounded-lg flex items-center gap-2 text-sm border border-blue-100 dark:border-blue-800">
                                    <CheckCircle2 size={16} />
                                    <span>Estimated base price for this service: <strong>ETB {selectedServicePrice}</strong> (Final cost may vary based on on-site assessment).</span>
                                </div>
                            )}

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Preferred Date (Optional)</label>
                                <input
                                    type="datetime-local"
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    value={form.preferred_at}
                                    onChange={e => setForm({ ...form, preferred_at: e.target.value })}
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Location Address *</label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300 cursor-not-allowed pr-32"
                                        value={form.address}
                                        readOnly
                                        placeholder="Click 'Pick on Map' to select your location..."
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowMap(true)}
                                        className="absolute right-1 top-1 bottom-1 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium text-sm flex items-center gap-1.5"
                                    >
                                        <MapPin size={16} /> Pick on Map
                                    </button>
                                </div>
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-gray-300">Notes / Description</label>
                                <textarea
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    rows={4}
                                    value={form.notes}
                                    onChange={e => setForm({ ...form, notes: e.target.value })}
                                    placeholder="Provide more details..."
                                />
                            </div>
                        </div>

                        <div className="pt-6 mt-6 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row gap-3">
                            <button type="submit" disabled={processing || locating || !form.address || !form.service_id} className="w-full sm:w-auto bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50">
                                <Save size={18} /> {processing ? 'Submitting...' : 'Submit Request'}
                            </button>
                            <button type="button" onClick={() => router.get('/service-request')} className="w-full sm:w-auto bg-gray-100 text-gray-700 px-6 py-2.5 rounded-lg hover:bg-gray-200 font-medium">
                                <X size={18} /> Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Map Modal */}
            {showMap && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                     <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col h-[85vh]">
                        <div className="p-4 border-b flex justify-between items-center bg-gray-50 dark:bg-gray-900">
                            <h2 className="text-lg font-bold flex items-center gap-2"><MapPin className="text-blue-600" /> Pick Location</h2>
                            <button onClick={() => setShowMap(false)} className="p-2"><X size={20} /></button>
                        </div>
                        <div className="flex-1 relative">
                            <div ref={mapRef} className="absolute inset-0 z-0" />
                            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[400] bg-white/90 px-4 py-2 rounded-full shadow text-sm font-medium flex items-center gap-2">
                                {mapLoading ? <><Loader2 size={16} className="animate-spin" /> Locating...</> : <><Navigation size={16} /> Tap map to adjust</>}
                            </div>
                        </div>
                        <div className="p-4 border-t bg-gray-50 dark:bg-gray-900 flex flex-col sm:flex-row justify-between items-center gap-4">
                            <input type="text" readOnly value={form.address || 'No location selected'} className="w-full px-3 py-2 bg-white border rounded text-sm text-gray-700" />
                            <button onClick={() => setShowMap(false)} disabled={mapLoading || locating || !form.address} className="w-full sm:w-auto bg-blue-600 text-white px-6 py-2 rounded-md font-medium disabled:opacity-50">
                                Confirm Location
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}