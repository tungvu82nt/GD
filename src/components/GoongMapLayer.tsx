/**
 * GoongMapLayer - Leaflet layer dùng MapLibre GL để render bản đồ Goong
 * Goong Maps KHÔNG hỗ trợ raster tile URL cho Leaflet TileLayer chuẩn.
 * Phải dùng MapLibre GL (vector tiles) thông qua plugin @maplibre/maplibre-gl-leaflet.
 */
import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'maplibre-gl/dist/maplibre-gl.css';

// Import plugin bridge - định nghĩa L.maplibreGL
import '@maplibre/maplibre-gl-leaflet';

const GOONG_MAPTILES_KEY = 'maD7UABfKF10GDVdtqEfN2vMEmwuSahugVzKCBur';

// Style URL của Goong Map (day - ban ngày)
const GOONG_STYLE_URL = `https://tiles.goong.io/assets/goong_map_web.json?api_key=${GOONG_MAPTILES_KEY}`;

export function GoongMapLayer() {
    const map = useMap();

    useEffect(() => {
        if (!map) return;

        let glLayer: any;

        try {
            // @ts-ignore - L.maplibreGL được thêm bởi plugin @maplibre/maplibre-gl-leaflet
            glLayer = (L as any).maplibreGL({
                style: GOONG_STYLE_URL,
                interactive: false, // Leaflet xử lý tương tác
                attribution: '&copy; <a href="https://goong.io">Goong Maps</a>',
            });

            glLayer.addTo(map);
        } catch (error) {
            console.error('[GoongMapLayer] Failed to load Goong tiles, falling back to OSM:', error);
        }

        return () => {
            if (glLayer && map.hasLayer(glLayer)) {
                map.removeLayer(glLayer);
            }
        };
    }, [map]);

    return null;
}

export default GoongMapLayer;
