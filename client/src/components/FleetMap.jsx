import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';

const DEPOT = {
  name: 'RoutePulse Central Depot',
  lat: 37.7749,
  lng: -122.4194,
};

function createPinIcon(label, bgColor, borderColor = '#ffffff') {
  return L.divIcon({
    className: 'custom-routepulse-marker',
    html: `<div style="
      display:flex;align-items:center;justify-content:center;
      width:30px;height:30px;border-radius:9999px;
      background:${bgColor};color:#fff;font-weight:700;font-size:11px;
      border:2.5px solid ${borderColor};
      box-shadow:0 4px 12px rgba(0,0,0,0.45);
      font-family:JetBrains Mono,monospace;
    ">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  });
}

function getMarkerColor(status, isOptimized) {
  if (isOptimized) return '#10b981'; // emerald
  if (status === 'delayed') return '#f59e0b'; // amber
  if (status === 'rerouted') return '#10b981'; // emerald
  if (status === 'delivered') return '#64748b'; // slate
  if (status === 'cancelled') return '#f43f5e'; // rose
  return '#0ea5e9'; // sky
}

function FitBoundsHelper({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points || points.length === 0) return;
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
  }, [map, points]);
  return null;
}

export default function FleetMap({ shipments, optimizedOrder = [] }) {
  const validShipments = shipments.filter(
    (s) => Number.isFinite(Number(s.lat)) && Number.isFinite(Number(s.lng))
  );

  // Baseline route (current queue order)
  const baselinePositions = [
    [DEPOT.lat, DEPOT.lng],
    ...validShipments
      .filter((s) => s.status !== 'delivered' && s.status !== 'cancelled')
      .map((s) => [Number(s.lat), Number(s.lng)]),
  ];

  // Optimized route sequence from Gemini AI
  const shipmentMap = new Map(validShipments.map((s) => [s.shipmentId, s]));
  const optimizedSequenceMap = new Map();
  const optimizedPositions = [[DEPOT.lat, DEPOT.lng]];

  optimizedOrder.forEach((item, index) => {
    const s = shipmentMap.get(item.shipmentId);
    if (s) {
      optimizedSequenceMap.set(item.shipmentId, {
        seq: index + 1,
        etaMinutes: item.etaMinutes,
        note: item.note,
      });
      optimizedPositions.push([Number(s.lat), Number(s.lng)]);
    }
  });

  const hasOptimizedRoute = optimizedPositions.length > 1;
  const allPoints = [
    [DEPOT.lat, DEPOT.lng],
    ...validShipments.map((s) => [Number(s.lat), Number(s.lng)]),
  ];

  return (
    <div className="relative h-full min-h-[460px] w-full overflow-hidden rounded-2xl">
      <MapContainer
        center={[DEPOT.lat, DEPOT.lng]}
        zoom={13}
        scrollWheelZoom
        className="h-full min-h-[460px] w-full"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <FitBoundsHelper points={allPoints} />

        {/* Baseline static route (dashed) */}
        {baselinePositions.length > 1 && (
          <Polyline
            positions={baselinePositions}
            pathOptions={{
              color: hasOptimizedRoute ? '#64748b' : '#38bdf8',
              weight: hasOptimizedRoute ? 2.5 : 3.5,
              dashArray: hasOptimizedRoute ? '6 8' : '4 6',
              opacity: hasOptimizedRoute ? 0.55 : 0.8,
            }}
          />
        )}

        {/* AI Optimized route (solid glowing emerald/cyan) */}
        {hasOptimizedRoute && (
          <Polyline
            positions={optimizedPositions}
            pathOptions={{
              color: '#10b981',
              weight: 4.5,
              opacity: 0.95,
            }}
          />
        )}

        {/* Depot Marker */}
        <Marker
          position={[DEPOT.lat, DEPOT.lng]}
          icon={createPinIcon('HQ', '#4f46e5', '#e0e7ff')}
        >
          <Popup>
            <div className="text-xs">
              <div className="font-bold text-indigo-500">{DEPOT.name}</div>
              <div className="mt-0.5 text-slate-500">Dispatch Origin Hub</div>
            </div>
          </Popup>
        </Marker>

        {/* Shipment Markers */}
        {validShipments.map((s) => {
          const optInfo = optimizedSequenceMap.get(s.shipmentId);
          const color = getMarkerColor(s.status, Boolean(optInfo));
          const label = optInfo ? `${optInfo.seq}` : s.shipmentId.replace('SHP-', '');
          return (
            <Marker
              key={s.shipmentId}
              position={[Number(s.lat), Number(s.lng)]}
              icon={createPinIcon(label, color)}
            >
              <Popup>
                <div className="min-w-[180px] text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-cyan-500">{s.shipmentId}</span>
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-slate-800">
                      {s.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="mt-1 font-semibold">{s.cargoName}</div>
                  <div className="text-slate-500">{s.destination}</div>
                  <div className="mt-1.5 flex items-center justify-between border-t border-slate-200/30 pt-1.5 text-[11px]">
                    <span>Driver: <strong>{s.driverName}</strong></span>
                    <span>SLA: <strong>{s.slaMinutes}m</strong></span>
                  </div>
                  {optInfo && (
                    <div className="mt-1.5 rounded bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-300">
                      Stop #{optInfo.seq} • ETA {optInfo.etaMinutes}m
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Map Legend Overlay */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-[11px] font-medium text-slate-700 shadow-lg backdrop-blur dark:border-slate-700/80 dark:bg-slate-900/90 dark:text-slate-200">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
          Depot (HQ)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
          In Transit
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
          Delayed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          Optimized Route
        </span>
      </div>
    </div>
  );
}
