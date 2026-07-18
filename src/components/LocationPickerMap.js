"use client";

import { useEffect, useMemo } from "react";
import {
  CircleMarker,
  MapContainer,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import styles from "./location-picker-map.module.css";

function MapClickHandler({ onPick }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng);
    },
  });

  return null;
}

function RecenterMap({ lat, lng }) {
  const map = useMap();

  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: true });
  }, [lat, lng, map]);

  return null;
}

export default function LocationPickerMap({
  position,
  onLocationPick,
  interactive = true,
  zoom = 14,
}) {
  const center = useMemo(
    () => [position.lat, position.lng],
    [position.lat, position.lng]
  );

  const markerPosition = useMemo(
    () => [position.lat, position.lng],
    [position.lat, position.lng]
  );

  const handlePick = (latlng) => {
    if (!interactive || !onLocationPick) return;
    onLocationPick({ lat: latlng.lat, lng: latlng.lng });
  };

  return (
    <div className={styles.mapWrapper}>
      <MapContainer center={center} zoom={zoom} className={styles.map}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterMap lat={position.lat} lng={position.lng} />
        <CircleMarker
          center={markerPosition}
          radius={10}
          pathOptions={{ color: "#f97316", weight: 3, fillColor: "#f97316", fillOpacity: 0.45 }}
        />
        {interactive && onLocationPick ? <MapClickHandler onPick={handlePick} /> : null}
      </MapContainer>
    </div>
  );
}
