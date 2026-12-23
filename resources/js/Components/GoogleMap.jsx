import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import { useCallback, useRef, useState } from 'react';

// Koordinat pusat Kecamatan Sambikerep
const center = {
    lat: -7.2745,
    lng: 112.6585,
};

// Batas area Kecamatan Sambikerep
const sambikerepBounds = {
    north: -7.25,
    south: -7.3,
    east: 112.68,
    west: 112.63,
};

function detectKelurahanHint(text = '') {
    const lower = text.toLowerCase();
    if (lower.includes('made')) return 'made';
    if (lower.includes('bringin') || lower.includes('beringin')) return 'bringin';
    if (lower.includes('lontar')) return 'lontar';
    if (lower.includes('sambikerep')) return 'sambikerep';
    return null;
}

function cleanFormattedAddress(raw = '') {
    return raw
        .replace(/,?\s*\b\d{5}\b/g, '')
        .replace(/,?\s*Indonesia$/i, '')
        .replace(/,?\s*Jawa Timur$/i, '')
        .replace(/,?\s*Kota SBY$/i, '')
        .replace(/,?\s*Surabaya$/i, '')
        .replace(/^[A-Z0-9]{4}\+[A-Z0-9]{2,3},?\s*/i, '') // buang Plus Code di depan jika ada
        .trim()
        .replace(/,\s*$/, '');
}

async function reverseGeocodeGoogle(lat, lng) {
    if (!window.google?.maps?.Geocoder) return null;

    return new Promise((resolve) => {
        try {
            const geocoder = new window.google.maps.Geocoder();
            geocoder.geocode({ location: { lat, lng }, language: 'id' }, (results, status) => {
                if (status !== 'OK' || !results?.length) {
                    resolve(null);
                    return;
                }

                // Pilih hasil pertama yang bukan sekadar Plus Code
                const best =
                    results.find((r) => !r.types?.includes('plus_code')) || results[0];
                const comps = best.address_components || [];

                const findComp = (type) =>
                    comps.find((c) => c.types?.includes(type))?.long_name || '';

                const premise = findComp('premise') || findComp('point_of_interest') || findComp('establishment');
                const route = findComp('route');
                const streetNum = findComp('street_number');
                const kelurahan =
                    findComp('administrative_area_level_4') ||
                    findComp('sublocality_level_2') ||
                    findComp('sublocality');

                const parts = [];
                if (premise) parts.push(premise);
                if (route && !premise.toLowerCase().includes(route.toLowerCase())) {
                    parts.push(streetNum ? `${route} No. ${streetNum}` : route);
                }
                if (kelurahan && !parts.join(' ').toLowerCase().includes(kelurahan.toLowerCase())) {
                    parts.push(kelurahan);
                }

                const address =
                    parts.length > 0
                        ? parts.join(', ')
                        : cleanFormattedAddress(best.formatted_address || '');

                resolve({
                    address: address || cleanFormattedAddress(best.formatted_address || ''),
                    kelurahanHint: detectKelurahanHint(`${kelurahan} ${best.formatted_address || ''}`),
                });
            });
        } catch {
            resolve(null);
        }
    });
}

async function reverseGeocodeNominatim(lat, lng) {
    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=id`,
            { headers: { Accept: 'application/json' } },
        );
        if (!res.ok) return null;
        const json = await res.json();
        const addr = json.address || {};

        const place = json.name || addr.amenity || addr.building || addr.shop || '';
        const road = addr.road || addr.pedestrian || addr.footway || addr.residential || '';
        const area = addr.village || addr.suburb || addr.neighbourhood || addr.city_district || '';

        const parts = [];
        if (place && place !== road) parts.push(place);
        if (road) parts.push(addr.house_number ? `${road} No. ${addr.house_number}` : road);
        if (area && !parts.join(' ').toLowerCase().includes(area.toLowerCase())) {
            parts.push(area);
        }

        const address =
            parts.length > 0
                ? parts.join(', ')
                : cleanFormattedAddress(json.display_name || '');

        return {
            address,
            kelurahanHint: detectKelurahanHint(`${area} ${json.display_name || ''}`),
        };
    } catch {
        return null;
    }
}

export default function PetaSambikerep({ onLocationSelect, onSelectLocation, initialMarker }) {
    const { isLoaded } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
        language: 'id',
        region: 'ID',
    });

    const [markerPosition, setMarkerPosition] = useState(initialMarker || null);
    const requestSeq = useRef(0);
    const notify = onLocationSelect || onSelectLocation;

    const onLoad = useCallback(() => {}, []);
    const onUnmount = useCallback(() => {}, []);

    const handlePickPoint = async (e) => {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        const seq = ++requestSeq.current;

        setMarkerPosition({ lat, lng });

        if (notify) {
            notify({ lat, lng, resolving: true });
        }

        // 1. Coba Google Geocoder dulu; jika API Geocoding belum aktif di key, otomatis fallback ke Nominatim
        let geo = await reverseGeocodeGoogle(lat, lng);
        if (!geo?.address) {
            geo = await reverseGeocodeNominatim(lat, lng);
        }

        // Abaikan jika user sudah mengklik titik lain sebelum respons tiba
        if (seq !== requestSeq.current) return;

        if (notify) {
            notify({
                lat,
                lng,
                address: geo?.address || '',
                kelurahanHint: geo?.kelurahanHint || null,
                resolving: false,
            });
        }
    };

    if (!isLoaded) {
        return (
            <div className="w-full h-[400px] bg-ink-100 rounded-lg flex items-center justify-center">
                <p className="text-xs text-ink-500">Memuat peta Sambikerep...</p>
            </div>
        );
    }

    return (
        <GoogleMap
            mapContainerStyle={{ width: '100%', height: '400px' }}
            center={initialMarker || center}
            zoom={14}
            onLoad={onLoad}
            onUnmount={onUnmount}
            onClick={handlePickPoint}
            options={{
                restriction: {
                    latLngBounds: sambikerepBounds,
                    strictBounds: true,
                },
            }}
        >
            {markerPosition && (
                <Marker
                    position={markerPosition}
                    draggable
                    onDragEnd={handlePickPoint}
                />
            )}
        </GoogleMap>
    );
}
