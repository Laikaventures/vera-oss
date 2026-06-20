import { useState } from 'react';
import { COUNTRY_CODES, flagEmoji } from '@/lib/countryCodes';

/**
 * Country-code dropdown + national number. Emits the combined E.164-ish string
 * (e.g. "+351 912345678") via onChange. Defaults to Portugal.
 */
export default function PhoneInput({
  onChange,
}: {
  onChange: (value: string) => void;
}) {
  const [dial, setDial] = useState('351');
  const [number, setNumber] = useState('');

  const emit = (d: string, n: string) => {
    // Store E.164 with no spaces so WhatsApp matching/sending works.
    const digits = n.replace(/\D/g, '');
    onChange(digits ? `+${d}${digits}` : '');
  };

  return (
    <div className="flex gap-2">
      <select
        aria-label="Indicativo do país"
        value={dial}
        onChange={(e) => {
          setDial(e.target.value);
          emit(e.target.value, number);
        }}
        className="w-28 shrink-0 rounded-md border bg-white px-2 py-2.5 text-sm"
      >
        {COUNTRY_CODES.map(([name, iso, d]) => (
          <option key={iso} value={d}>
            {flagEmoji(iso)} +{d} · {name}
          </option>
        ))}
      </select>
      <input
        type="tel"
        inputMode="tel"
        value={number}
        onChange={(e) => {
          setNumber(e.target.value);
          emit(dial, e.target.value);
        }}
        placeholder="912 345 678"
        className="w-full rounded-md border px-3 py-2.5"
      />
    </div>
  );
}
