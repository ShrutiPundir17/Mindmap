import { useId } from 'react';
import { COUNTRIES, useCountry } from '../lib/helplines';

export default function CountryPicker() {
  const [country, chooseCountry] = useCountry();
  const id = useId();
  return (
    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
      <label htmlFor={id} style={{ fontSize: 'var(--font-size-sm)', color: 'var(--neutral-700)' }}>
        Helplines for
      </label>
      <select
        id={id}
        className="input"
        value={country.code}
        onChange={e => chooseCountry(e.target.value)}
        style={{ width: 'auto', padding: 'var(--space-2) var(--space-3)' }}
      >
        {COUNTRIES.map(({ code, name }) => (
          <option key={code} value={code}>{name}</option>
        ))}
      </select>
    </div>
  );
}
