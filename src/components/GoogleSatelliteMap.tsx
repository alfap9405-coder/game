import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  Circle,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  Polyline,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { Anchor, Globe2, Layers, Plane, TrendingUp } from 'lucide-react';
import type { EconomicEvent, PairSymbol } from '../game/forexEngine';
import {
  AIRPORTS,
  AIR_ROUTES,
  SEA_ROUTES,
  SEAPORTS,
  WORLD_COUNTRIES,
  type CountryNode,
} from '../game/worldData';

export interface GoogleSatelliteMapProps {
  activeEvents: EconomicEvent[];
  selectedCountryCode: string | null;
  focusTarget: { lat: number; lon: number; nonce: number } | null;
  onSelectCountry: (countryCode: string) => void;
  onTradePair: (pair: PairSymbol) => void;
  onSwitchToGlobe3D: () => void;
}

type MapsTypeId = 'hybrid' | 'satellite' | 'terrain' | 'roadmap';

function CountrySatelliteMarker({
  country,
  isSelected,
  hasEvent,
  infoOpen,
  onSelect,
  onCloseInfo,
  onTradePair,
}: {
  country: CountryNode;
  isSelected: boolean;
  hasEvent: boolean;
  infoOpen: boolean;
  onSelect: () => void;
  onCloseInfo: () => void;
  onTradePair: (pair: PairSymbol) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: country.lat, lng: country.lon }}
        onClick={onSelect}
        title={`${country.name} (${country.linkedPair})`}
        zIndex={isSelected ? 40 : hasEvent ? 30 : 20}
      >
        <div
          className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-mono font-bold shadow-lg transition-transform ${
            isSelected
              ? 'bg-amber-500 text-slate-950 border-white scale-110'
              : hasEvent
              ? 'bg-rose-950/95 text-rose-100 border-rose-400'
              : 'bg-slate-950/90 text-slate-100 border-slate-500/80 hover:border-amber-400'
          }`}
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: country.baseColor }}
          />
          <span>
            {country.code}·{country.currency}
          </span>
        </div>
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow anchor={marker} onCloseClick={onCloseInfo} maxWidth={260}>
          <div className="text-slate-900 space-y-1.5 p-0.5 font-sans">
            <div className="font-bold text-sm leading-tight">
              {country.name} ({country.currency})
            </div>
            <div className="text-[11px] text-slate-600">
              <span className="font-semibold text-slate-800">Ekspor:</span> {country.mainExports}
            </div>
            <div className="text-[11px] text-slate-600">
              <span className="font-semibold text-slate-800">Impor:</span> {country.mainImports}
            </div>
            <button
              type="button"
              onClick={() => onTradePair(country.linkedPair)}
              className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              Trade {country.linkedPair}
            </button>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function MapCameraSync({
  focusTarget,
  onZoomChange,
}: {
  focusTarget: { lat: number; lon: number; nonce: number } | null;
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMap();
  const lastNonceRef = useRef<number>(0);

  useEffect(() => {
    if (!map) return;
    const listener = map.addListener('zoom_changed', () => {
      onZoomChange(map.getZoom() ?? 4);
    });
    return () => {
      listener.remove();
    };
  }, [map, onZoomChange]);

  useEffect(() => {
    if (!map || !focusTarget || focusTarget.nonce === lastNonceRef.current) return;
    lastNonceRef.current = focusTarget.nonce;
    map.panTo({ lat: focusTarget.lat, lng: focusTarget.lon });
    const z = map.getZoom() ?? 4;
    if (z < 5) {
      map.setZoom(5);
    }
  }, [map, focusTarget]);

  return null;
}

function MapsInnerView({
  activeEvents,
  selectedCountryCode,
  focusTarget,
  onSelectCountry,
  onTradePair,
  onSwitchToGlobe3D,
}: GoogleSatelliteMapProps) {
  const status = useApiLoadingStatus();
  const [mapType, setMapType] = useState<MapsTypeId>('hybrid');
  const [showRoutes, setShowRoutes] = useState(true);
  const [openCountryInfo, setOpenCountryInfo] = useState<string | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(4);

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [status]);

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="fixed inset-0 z-0 flex items-center justify-center bg-[#061124] p-6">
        <div className="max-w-sm rounded-2xl bg-[#0c1424] border border-slate-700 p-5 text-center space-y-3 shadow-2xl">
          <div className="text-sm font-bold text-amber-300">Peta Satelit Tidak Dapat Dimuat</div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Layanan Google Maps Platform gagal dimuat atau kuota API sementara habis. Anda dapat kembali ke Globe 3D interaktif kapan saja.
          </p>
          <button
            type="button"
            onClick={onSwitchToGlobe3D}
            className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2"
          >
            <Globe2 className="w-4 h-4" /> Kembali ke Globe 3D
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-x-0 top-0 bottom-[74px] sm:inset-0 bg-[#050811] z-0"
      data-testid="google-satellite-map"
    >
      <GoogleMap
        mapId="DEMO_MAP_ID"
        mapTypeId={mapType}
        defaultCenter={{ lat: -2.2, lng: 112.5 }}
        defaultZoom={4}
        minZoom={2}
        maxZoom={18}
        gestureHandling="greedy"
        streetViewControl={false}
        fullscreenControl={false}
        mapTypeControl={false}
        cameraControl={false}
        zoomControl={true}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="w-full h-full"
        style={{ width: '100%', height: '100%' }}
      >
        <MapCameraSync focusTarget={focusTarget} onZoomChange={setCurrentZoom} />

        {/* Maritime Export/Import & Tanker Corridors */}
        {showRoutes &&
          SEA_ROUTES.map((route) => (
            <Polyline
              key={route.name}
              path={route.waypoints.map(([lng, lat]) => ({ lat, lng }))}
              geodesic={false}
              strokeColor={route.vesselType === 'TANKER' ? '#f59e0b' : '#10b981'}
              strokeOpacity={0.72}
              strokeWeight={2.2}
            />
          ))}

        {/* Commercial Flight Corridors */}
        {showRoutes &&
          AIR_ROUTES.map((route) => (
            <Polyline
              key={route.name}
              path={route.waypoints.map(([lng, lat]) => ({ lat, lng }))}
              geodesic={true}
              strokeColor="#38bdf8"
              strokeOpacity={0.55}
              strokeWeight={1.6}
            />
          ))}

        {/* Active WAR & TSUNAMI Geofences + Ballistic Trajectories */}
        {activeEvents
          .filter((ev) => ev.visualEffect === 'WAR' || ev.visualEffect === 'TSUNAMI')
          .map((ev) => {
            const isWar = ev.visualEffect === 'WAR';
            return (
              <div key={ev.id}>
                <Circle
                  center={{ lat: ev.lat, lng: ev.lon }}
                  radius={isWar ? 520000 : 450000}
                  strokeColor={isWar ? '#f43f5e' : '#22d3ee'}
                  strokeOpacity={0.85}
                  strokeWeight={2}
                  fillColor={isWar ? '#e11d48' : '#06b6d4'}
                  fillOpacity={0.22}
                />
                {isWar && ev.targetLat !== undefined && ev.targetLon !== undefined && (
                  <>
                    <Polyline
                      path={[
                        { lat: ev.lat, lng: ev.lon },
                        { lat: ev.targetLat, lng: ev.targetLon },
                      ]}
                      geodesic={true}
                      strokeColor="#fb7185"
                      strokeOpacity={0.9}
                      strokeWeight={2.5}
                    />
                    <AdvancedMarker
                      position={{ lat: ev.targetLat, lng: ev.targetLon }}
                      title={`Target Konflik: ${ev.countryName}`}
                      zIndex={50}
                    >
                      <Pin background="#e11d48" borderColor="#ffffff" glyphColor="#ffffff" glyphText="!" scale={0.95} />
                    </AdvancedMarker>
                  </>
                )}
              </div>
            );
          })}

        {/* Global Country Financial Hub Markers */}
        {WORLD_COUNTRIES.map((country) => (
          <CountrySatelliteMarker
            key={country.code}
            country={country}
            isSelected={selectedCountryCode === country.code}
            hasEvent={activeEvents.some((e) => e.countryCode === country.code)}
            infoOpen={openCountryInfo === country.code}
            onSelect={() => {
              onSelectCountry(country.code);
              setOpenCountryInfo((prev) => (prev === country.code ? null : country.code));
            }}
            onCloseInfo={() => setOpenCountryInfo(null)}
            onTradePair={onTradePair}
          />
        ))}

        {/* Seaport & Airport Markers shown cleanly when zoomed in to avoid overlapping country pills */}
        {currentZoom >= 5 &&
          SEAPORTS.map((port) => (
            <AdvancedMarker
              key={port.id}
              position={{ lat: port.lat, lng: port.lon }}
              title={port.name}
              zIndex={15}
            >
              <div className="px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/70 text-[10px] font-mono text-emerald-200 flex items-center gap-1 shadow">
                <Anchor className="w-3 h-3 text-emerald-400" />
                <span>{port.id}</span>
              </div>
            </AdvancedMarker>
          ))}

        {currentZoom >= 6 &&
          AIRPORTS.map((ap) => (
            <AdvancedMarker
              key={ap.code}
              position={{ lat: ap.lat, lng: ap.lon }}
              title={ap.name}
              zIndex={14}
            >
              <div className="px-1.5 py-0.5 rounded bg-sky-950/90 border border-sky-400/70 text-[10px] font-mono text-sky-200 flex items-center gap-1 shadow">
                <Plane className="w-3 h-3 text-sky-400" />
                <span>{ap.code}</span>
              </div>
            </AdvancedMarker>
          ))}
      </GoogleMap>

      {/* Compact Satellite Layer & Route Switcher anchored unobtrusively below top bar */}
      <div className="fixed top-[156px] right-2.5 sm:top-20 sm:right-4 z-10 flex flex-col items-end gap-1.5 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-xl bg-[#0a0f1d]/92 border border-slate-700/90 shadow-lg">
          {(
            [
              ['hybrid', 'Satelit'],
              ['terrain', 'Medan'],
              ['roadmap', 'Peta'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMapType(id)}
              className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors ${
                mapType === id
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setShowRoutes((v) => !v)}
          className={`pointer-events-auto min-h-[30px] px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 shadow ${
            showRoutes
              ? 'bg-emerald-950/90 border-emerald-500/60 text-emerald-200'
              : 'bg-[#0a0f1d]/90 border-slate-700 text-slate-300'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{showRoutes ? 'Rute Laut/Udara: ON' : 'Rute Laut/Udara: OFF'}</span>
        </button>
      </div>
    </div>
  );
}

export function GoogleSatelliteMap(props: GoogleSatelliteMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  if (!apiKey || apiKey === 'MY_GOOGLE_MAPS_API_KEY') {
    return (
      <div className="fixed inset-0 z-0 flex items-center justify-center bg-[#061124] p-6">
        <div className="max-w-sm rounded-2xl bg-[#0c1424] border border-slate-700 p-5 text-center space-y-3 shadow-2xl">
          <div className="text-sm font-bold text-amber-300">Kunci Google Maps Belum Tersedia</div>
          <p className="text-xs text-slate-300">
            Atur VITE_GOOGLE_MAPS_API_KEY di panel Secrets untuk mengaktifkan tampilan satelit Google Maps.
          </p>
          <button
            type="button"
            onClick={props.onSwitchToGlobe3D}
            className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2"
          >
            <Globe2 className="w-4 h-4" /> Kembali ke Globe 3D
          </button>
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} language="id" region="ID" libraries={['marker']}>
      <MapsInnerView {...props} />
    </APIProvider>
  );
}
