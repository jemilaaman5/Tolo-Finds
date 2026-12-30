import { useEffect, useState } from 'react';

export interface GeoResult {
    lat: number;
    lng: number;
    accuracy: number;
    timestamp: number;
}

export type GeoStatus =
    | 'idle'
    | 'prompt'
    | 'granted'
    | 'denied'
    | 'unavailable'
    | 'error';

export function useGeolocation(autoRequest = true) {
    const [coords, setCoords] = useState<GeoResult | null>(null);
    const [status, setStatus] = useState<GeoStatus>('idle');
    const [error, setError] = useState<string | null>(null);

    const request = () => {
        if (typeof window === 'undefined' || !('geolocation' in navigator)) {
            setStatus('unavailable');
            setError('Geolocation is not supported by this browser.');
            return;
        }

        setStatus('prompt');
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setCoords({
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude,
                    accuracy: pos.coords.accuracy,
                    timestamp: pos.timestamp,
                });
                setStatus('granted');
                setError(null);
            },
            (err) => {
                setStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'error');
                setError(err.message);
            },
            {
                enableHighAccuracy: true,
                timeout: 10_000,
                maximumAge: 60_000,
            },
        );
    };

    useEffect(() => {
        if (autoRequest) request();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return { coords, status, error, request };
}