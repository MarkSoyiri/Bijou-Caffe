"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet";

export type MapPoint = { lat: number; lng: number };

type Props = {
  value: MapPoint | null;
  onChange?: (point: MapPoint) => void;
  interactive?: boolean;
  className?: string;
  heightClassName?: string;
};

const DEFAULT_CENTER: MapPoint = { lat: 6.6885, lng: -1.6244 }; // Kumasi

export function DeliveryLocationMap({ value, onChange, interactive = false, className = "", heightClassName = "h-56" }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<LeafletMarker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !containerRef.current || mapRef.current) return;

      const icon = L.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      });

      const center = value ?? DEFAULT_CENTER;
      const map = L.map(containerRef.current, {
        center: [center.lat, center.lng],
        zoom: value ? 16 : 12,
        zoomControl: true,
        attributionControl: true,
      });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);

      const marker = L.marker([center.lat, center.lng], { icon, draggable: interactive }).addTo(map);
      markerRef.current = marker;
      mapRef.current = map;

      if (interactive) {
        map.on("click", (e: any) => {
          const point = { lat: e.latlng.lat, lng: e.latlng.lng };
          marker.setLatLng([point.lat, point.lng]);
          onChangeRef.current?.(point);
        });
        marker.on("dragend", () => {
          const pos = marker.getLatLng();
          onChangeRef.current?.({ lat: pos.lat, lng: pos.lng });
        });
      }

      setTimeout(() => map.invalidateSize(), 0);
    })();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker || !value) return;
    marker.setLatLng([value.lat, value.lng]);
    map.setView([value.lat, value.lng], Math.max(map.getZoom(), 15), { animate: true });
  }, [value?.lat, value?.lng]);

  return (
    <div className={`overflow-hidden rounded-2xl border border-line bg-cream/20 ${className}`}>
      <div ref={containerRef} className={`w-full ${heightClassName}`} />
      {interactive && (
        <p className="border-t border-line/70 bg-white/70 px-3 py-2 text-[11px] text-espresso/55">
          Tap the map or drag the pin to set your delivery location.
        </p>
      )}
    </div>
  );
}
