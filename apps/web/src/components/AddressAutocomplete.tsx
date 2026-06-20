import { useEffect, useRef, useState } from 'react';

export interface ParsedAddress {
  street?: string;
  number?: string;
  postalCode?: string;
  concelho?: string;
  freguesia?: string;
}

const KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

let mapsPromise: Promise<void> | null = null;
function loadMaps(key: string): Promise<void> {
  const w = window as any;
  if (w.google?.maps?.importLibrary) return Promise.resolve();
  if (mapsPromise) return mapsPromise;
  mapsPromise = new Promise<void>((resolve, reject) => {
    const cb = '__veraMapsInit';
    w[cb] = () => resolve();
    const s = document.createElement('script');
    s.src =
      `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}` +
      `&v=weekly&libraries=places&loading=async&callback=${cb}`;
    s.async = true;
    s.onerror = () => reject(new Error('Google Maps script failed to load'));
    document.head.appendChild(s);
  });
  return mapsPromise;
}

function comp(components: any[], type: string): string {
  const c = components?.find((x) => x.types?.includes(type));
  return c ? c.longText || c.shortText || '' : '';
}

/**
 * Google Places (New) address autocomplete, restricted to Portugal. Fills the
 * building address fields on selection. The widget is hidden entirely (manual
 * fields remain) when the key is missing or Google fails to load — and the real
 * failure reason is logged to the console so config issues are diagnosable.
 */
export default function AddressAutocomplete({
  onSelect,
}: {
  onSelect: (address: ParsedAddress) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!KEY) return;
    const w = window as any;
    let cancelled = false;
    let el: any;

    // Google calls this on key/referrer/billing/API auth failures.
    w.gm_authFailure = () => {
      console.error(
        '[Vera] Google Maps auth failed — check: key HTTP-referrer allows ' +
          'app.speakwithkora.ai, Places API (New) enabled, and billing active.',
      );
      if (!cancelled) setReady(false);
    };

    (async () => {
      try {
        await loadMaps(KEY);
        if (cancelled || !containerRef.current) return;
        const { PlaceAutocompleteElement } =
          await w.google.maps.importLibrary('places');

        el = new PlaceAutocompleteElement({ includedRegionCodes: ['pt'] });
        el.style.width = '100%';
        // Force light theme so it doesn't render dark on dark-mode OSes.
        (el.style as any).colorScheme = 'light';
        containerRef.current.appendChild(el);
        setReady(true);

        el.addEventListener('gmp-select', async (event: any) => {
          try {
            const place = event.placePrediction.toPlace();
            await place.fetchFields({
              fields: ['addressComponents', 'formattedAddress'],
            });
            const ac = place.addressComponents || [];
            onSelectRef.current({
              street: comp(ac, 'route'),
              number: comp(ac, 'street_number'),
              postalCode: comp(ac, 'postal_code'),
              concelho:
                comp(ac, 'administrative_area_level_2') || comp(ac, 'locality'),
              freguesia:
                comp(ac, 'administrative_area_level_3') ||
                comp(ac, 'sublocality_level_1') ||
                comp(ac, 'sublocality'),
            });
          } catch (err) {
            console.error('[Vera] Failed to parse selected place:', err);
          }
        });
      } catch (err) {
        console.error('[Vera] Google Maps failed to load:', err);
      }
    })();

    return () => {
      cancelled = true;
      if (el && el.parentNode) el.parentNode.removeChild(el);
    };
  }, []);

  if (!KEY) return null;

  // Rendered but hidden until the widget actually mounts, so a config failure
  // never leaves a dead "Procurar morada" box on screen.
  return (
    <div style={{ display: ready ? 'block' : 'none', colorScheme: 'light' }}>
      <label className="mb-1 block text-sm font-medium">Procurar morada</label>
      <div ref={containerRef} />
      <p className="mt-1 text-xs text-muted-foreground">
        Comece a escrever a morada e escolha da lista — preenchemos o resto.
      </p>
    </div>
  );
}
