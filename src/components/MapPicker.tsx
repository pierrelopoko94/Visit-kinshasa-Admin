import React, { useEffect, useRef, useState } from "react";
import { APIProvider, Map, AdvancedMarker, Pin, useMapsLibrary, useMap } from "@vis.gl/react-google-maps";
import { MapPin, Search, Loader2, AlertCircle, Info, Navigation } from "lucide-react";

const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  "";

const hasValidKey = Boolean(API_KEY) && API_KEY !== "YOUR_API_KEY";

interface MapPickerProps {
  address: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  onChange: (details: {
    address: string;
    city: string;
    country: string;
    latitude: number;
    longitude: number;
  }) => void;
}

export default function MapPicker(props: MapPickerProps) {
  if (!hasValidKey) {
    return (
      <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-4 text-slate-300 text-xs">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-white text-xs uppercase tracking-wider">Clé API Google Maps Requise</h4>
            <p className="mt-1 text-slate-400">
              Pour activer la recherche automatique d'adresse et la cartographie interactive, vous devez ajouter une clé API Google Maps Platform.
            </p>
          </div>
        </div>
        <div className="bg-[#111318] p-3 rounded-lg border border-slate-800 space-y-2">
          <p className="font-semibold text-white">Comment configurer :</p>
          <ol className="list-decimal list-inside space-y-1 text-slate-400">
            <li>Obtenez une clé API sur la console Google Cloud.</li>
            <li>Ouvrez les <strong>Paramètres</strong> (icône d'engrenage ⚙️ en haut à droite).</li>
            <li>Sélectionnez <strong>Secrets</strong>.</li>
            <li>Ajoutez <code>GOOGLE_MAPS_PLATFORM_KEY</code> avec votre clé API Google Maps.</li>
          </ol>
        </div>
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-[11px] text-slate-400 mb-1.5 uppercase">Adresse de l'emplacement (Saisie Manuelle)</label>
            <input
              type="text"
              value={props.address}
              onChange={(e) => props.onChange({ ...props, address: e.target.value })}
              placeholder="Saisir l'adresse (ex: Gombe, Kinshasa)"
              className="w-full px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white"
            />
          </div>
          <div className="w-1/3">
            <label className="block text-[11px] text-slate-400 mb-1.5 uppercase">Pays</label>
            <input
              type="text"
              value={props.country}
              onChange={(e) => props.onChange({ ...props, country: e.target.value })}
              placeholder="RD Congo"
              className="w-full px-3 py-2 bg-[#1b1f28] border border-slate-700/60 rounded-lg text-xs text-white"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={API_KEY} version="weekly">
      <div className="space-y-4">
        {/* Search Autocomplete bar */}
        <SearchAndGeocodeInput {...props} />

        {/* Interactive Map */}
        <div className="relative border border-slate-800 rounded-xl overflow-hidden h-[300px] bg-[#111318] w-full">
          <InteractiveMapComponent {...props} />
        </div>

        {/* Selected Coordinates Status */}
        <div className="grid grid-cols-2 gap-4 text-[11px] text-slate-400 bg-[#161920] p-3 rounded-lg border border-slate-800">
          <div>
            <span className="block text-[9px] uppercase font-semibold text-slate-500 mb-0.5">Ville détectée</span>
            <span className="text-white font-medium">{props.city || "Non spécifiée / Kinshasa"}</span>
          </div>
          <div>
            <span className="block text-[9px] uppercase font-semibold text-slate-500 mb-0.5">Pays détecté</span>
            <span className="text-white font-medium">{props.country || "République Démocratique du Congo"}</span>
          </div>
          <div className="mt-2">
            <span className="block text-[9px] uppercase font-semibold text-slate-500 mb-0.5">Latitude</span>
            <span className="text-slate-300 font-mono">{props.latitude.toFixed(6)}</span>
          </div>
          <div className="mt-2">
            <span className="block text-[9px] uppercase font-semibold text-slate-500 mb-0.5">Longitude</span>
            <span className="text-slate-300 font-mono">{props.longitude.toFixed(6)}</span>
          </div>
        </div>
      </div>
    </APIProvider>
  );
}

// Subcomponent that initializes and attaches Places Autocomplete to the input
function SearchAndGeocodeInput(props: MapPickerProps) {
  const placesLib = useMapsLibrary("places");
  const containerRef = useRef<HTMLDivElement>(null);
  const autocompleteRef = useRef<any>(null);

  useEffect(() => {
    if (!placesLib || !containerRef.current) return;

    const Lib = placesLib as any;
    if (!Lib.PlaceAutocompleteElement) {
      console.error("PlaceAutocompleteElement is not available in the loaded Google Maps places library.");
      return;
    }

    // Create the PlaceAutocompleteElement programmatically
    const autocompleteInstance = new Lib.PlaceAutocompleteElement();

    // Configure properties
    autocompleteInstance.placeholder = "Rechercher une adresse (ex: Boulevard du 30 Juin, Kinshasa...)";
    
    try {
      autocompleteInstance.types = ["geocode", "establishment"];
    } catch (e) {
      try {
        autocompleteInstance.requestedTypes = ["geocode", "establishment"];
      } catch (e2) {}
    }

    if (props.address) {
      autocompleteInstance.value = props.address;
    }

    // Add classes
    autocompleteInstance.classList.add("w-full");

    // Clear previous elements and append the custom web component
    containerRef.current.innerHTML = "";
    containerRef.current.appendChild(autocompleteInstance);
    autocompleteRef.current = autocompleteInstance;

    const handlePlaceSelect = async (event: any) => {
      // The event or event.detail contains the place object
      const place = event.place || event.detail?.place;
      if (!place) return;

      try {
        // Fetch requested fields from the selected place
        await place.fetchFields({
          fields: ["displayName", "formattedAddress", "location", "addressComponents"],
        });
      } catch (err) {
        console.error("Error fetching place fields:", err);
        return;
      }

      const lat = typeof place.location?.lat === "function" ? place.location.lat() : null;
      const lng = typeof place.location?.lng === "function" ? place.location.lng() : null;

      if (lat === null || lng === null) {
        console.warn("No geometry details available for selected place.");
        return;
      }

      let country = props.country || "République Démocratique du Congo";
      let city = props.city || "Kinshasa";

      const components = place.addressComponents;
      if (components) {
        for (const comp of components) {
          const types = comp.types || [];
          const name = comp.longText || comp.shortText || "";
          if (types.includes("country")) {
            country = name;
          }
          if (types.includes("locality")) {
            city = name;
          } else if (types.includes("administrative_area_level_1") && !city) {
            city = name;
          }
        }
      }

      const address = place.formattedAddress || place.displayName || "";

      props.onChange({
        address,
        city,
        country,
        latitude: lat,
        longitude: lng,
      });
    };

    autocompleteInstance.addEventListener("gmp-placeselect", handlePlaceSelect);

    return () => {
      autocompleteInstance.removeEventListener("gmp-placeselect", handlePlaceSelect);
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
      autocompleteRef.current = null;
    };
  }, [placesLib, props.onChange]);

  // Keep internal value in sync with prop address updates from external factors (e.g. Map marker drag)
  useEffect(() => {
    if (autocompleteRef.current && props.address !== undefined) {
      if (autocompleteRef.current.value !== props.address) {
        autocompleteRef.current.value = props.address;
      }
    }
  }, [props.address]);

  return (
    <div className="space-y-2">
      <style>{`
        gmp-place-autocomplete {
          width: 100%;
          display: block;
        }
        gmp-place-autocomplete::part(input) {
          width: 100%;
          background-color: #1b1f28;
          color: #ffffff;
          border: 1px solid rgba(100, 116, 139, 0.6);
          border-radius: 8px;
          padding: 10px 12px 10px 45px;
          font-size: 12px;
          height: 42px;
          transition: border-color 0.15s ease-in-out;
        }
        gmp-place-autocomplete::part(input):focus {
          border-color: #06b6d4;
          outline: none;
        }
        gmp-place-autocomplete::part(input)::placeholder {
          color: #64748b;
        }
      `}</style>
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
        Recherche d'Adresse ou Point d'Intérêt
      </label>
      <div className="relative">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500 z-10 pointer-events-none">
          <Search className="w-4 h-4" />
        </span>
        <div ref={containerRef} className="w-full relative" />
      </div>
    </div>
  );
}

// Subcomponent representing the Map with advanced marker
function InteractiveMapComponent(props: MapPickerProps) {
  const map = useMap();
  const placesLib = useMapsLibrary("places");
  const [center, setCenter] = useState<google.maps.LatLngLiteral>({
    lat: props.latitude || -4.322447,
    lng: props.longitude || 15.307045,
  });

  // Keep map view in sync when coordinates change externally
  useEffect(() => {
    if (props.latitude && props.longitude) {
      const pos = { lat: props.latitude, lng: props.longitude };
      setCenter(pos);
      if (map) {
        map.panTo(pos);
      }
    }
  }, [props.latitude, props.longitude, map]);

  // Handle marker drag completion
  const handleMarkerDragEnd = (e: google.maps.MapMouseEvent) => {
    if (!e.latLng) return;
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    reverseGeocode(lat, lng);
  };

  // Handle direct click on the map to place marker
  const handleMapClick = (e: any) => {
    if (!e.detail || !e.detail.latLng) return;
    const lat = e.detail.latLng.lat;
    const lng = e.detail.latLng.lng;
    reverseGeocode(lat, lng);
  };

  // Helper to reverse geocode a lat/lng into address components
  const reverseGeocode = (lat: number, lng: number) => {
    if (typeof google === "undefined" || !google.maps || !google.maps.Geocoder) return;

    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      if (status === "OK" && results?.[0]) {
        const res = results[0];
        let country = "République Démocratique du Congo";
        let city = "Kinshasa";

        if (res.address_components) {
          for (const comp of res.address_components) {
            if (comp.types.includes("country")) {
              country = comp.long_name;
            }
            if (comp.types.includes("locality")) {
              city = comp.long_name;
            } else if (comp.types.includes("administrative_area_level_1") && !city) {
              city = comp.long_name;
            }
          }
        }

        const address = res.formatted_address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

        props.onChange({
          address,
          city,
          country,
          latitude: lat,
          longitude: lng,
        });
      } else {
        // Fallback to simple coordinates as address if geocoder fails or limits out
        props.onChange({
          address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
          city: props.city || "Kinshasa",
          country: props.country || "RD Congo",
          latitude: lat,
          longitude: lng,
        });
      }
    });
  };

  return (
    <Map
      center={center}
      zoom={14}
      mapId="DEMO_MAP_ID"
      onClick={handleMapClick}
      disableDefaultUI={false}
      gestureHandling="cooperative"
      internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
      style={{ width: "100%", height: "100%" }}
    >
      <AdvancedMarker
        position={{ lat: props.latitude, lng: props.longitude }}
        draggable={true}
        onDragEnd={handleMarkerDragEnd}
        title="Glissez-moi pour affiner la position"
      >
        <Pin background="#06b6d4" glyphColor="#111318" borderColor="#0891b2" scale={1.1} />
      </AdvancedMarker>
    </Map>
  );
}
