"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  APIProvider,
  Map,
  AdvancedMarker,
  useMap,
} from "@vis.gl/react-google-maps";

interface SearchMapProps {
  latitude: number;
  longitude: number;
  radius: number;
  onLocationChange: (lat: number, lng: number) => void;
  onRadiusChange: (radius: number) => void;
  leads?: { id: string; latitude: number; longitude: number; name: string }[];
}

function RadiusCircle({
  center,
  radius,
}: {
  center: { lat: number; lng: number };
  radius: number;
}) {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map) return;

    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        map,
        center,
        radius,
        fillColor: "#3b82f6",
        fillOpacity: 0.1,
        strokeColor: "#3b82f6",
        strokeOpacity: 0.4,
        strokeWeight: 2,
      });
    } else {
      circleRef.current.setCenter(center);
      circleRef.current.setRadius(radius);
    }

    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, [map, center.lat, center.lng, radius]);

  return null;
}

function MapContent({
  latitude,
  longitude,
  radius,
  onLocationChange,
  leads,
}: Omit<SearchMapProps, "onRadiusChange">) {
  const map = useMap();
  const [markerPos, setMarkerPos] = useState({
    lat: latitude,
    lng: longitude,
  });

  useEffect(() => {
    setMarkerPos({ lat: latitude, lng: longitude });
  }, [latitude, longitude]);

  const handleMapClick = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (e.latLng) {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        setMarkerPos({ lat, lng });
        onLocationChange(lat, lng);
      }
    },
    [onLocationChange]
  );

  useEffect(() => {
    if (!map) return;
    const listener = map.addListener("click", handleMapClick);
    return () => google.maps.event.removeListener(listener);
  }, [map, handleMapClick]);

  // Fit bounds when radius changes
  useEffect(() => {
    if (!map) return;
    const bounds = new google.maps.LatLngBounds();
    const center = new google.maps.LatLng(markerPos.lat, markerPos.lng);
    // Approximate: 1 degree ≈ 111km
    const offset = radius / 111000;
    bounds.extend({ lat: markerPos.lat + offset, lng: markerPos.lng + offset });
    bounds.extend({ lat: markerPos.lat - offset, lng: markerPos.lng - offset });
    map.fitBounds(bounds, 40);
  }, [map, markerPos.lat, markerPos.lng, radius]);

  return (
    <>
      <AdvancedMarker
        position={markerPos}
        draggable
        onDragEnd={(e) => {
          if (e.latLng) {
            const lat = e.latLng.lat();
            const lng = e.latLng.lng();
            setMarkerPos({ lat, lng });
            onLocationChange(lat, lng);
          }
        }}
      />

      <RadiusCircle center={markerPos} radius={radius} />

      {leads?.map((lead) => (
        <AdvancedMarker
          key={lead.id}
          position={{ lat: lead.latitude, lng: lead.longitude }}
          title={lead.name}
        >
          <div className="h-3 w-3 rounded-full bg-green-500 border-2 border-white shadow-md" />
        </AdvancedMarker>
      ))}
    </>
  );
}

export function SearchMap(props: SearchMapProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;

  if (!apiKey) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
        NEXT_PUBLIC_GOOGLE_MAPS_KEY não configurada
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey}>
      <Map
        defaultCenter={{ lat: props.latitude, lng: props.longitude }}
        defaultZoom={13}
        mapId="hashiko-leads-map"
        className="h-full w-full rounded-lg"
        gestureHandling="greedy"
        disableDefaultUI={false}
        zoomControl
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={false}
        colorScheme="DARK"
      >
        <MapContent
          latitude={props.latitude}
          longitude={props.longitude}
          radius={props.radius}
          onLocationChange={props.onLocationChange}
          leads={props.leads}
        />
      </Map>
    </APIProvider>
  );
}
