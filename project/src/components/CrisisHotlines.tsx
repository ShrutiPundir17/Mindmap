import { Link } from 'react-router-dom';
import { ExternalLink, MessageCircle, Phone } from 'lucide-react';
import { FIND_A_HELPLINE, useCountry } from '../lib/helplines';
import CountryPicker from './CountryPicker';

const linkStyle = {
  whiteSpace: 'normal',
  justifyContent: 'flex-start',
  padding: 'var(--space-3)',
  background: 'white',
  color: 'var(--error-700)',
  border: '1px solid var(--error-200)',
} as const;

export default function CrisisHotlines() {
  const [country] = useCountry();
  const contacts = country.helplines.flatMap(({ name, contacts }) => contacts.map(contact => ({ ...contact, name })));
  return (
    <div
      role="region"
      aria-label="Crisis support"
      style={{
        marginTop: 'var(--space-4)',
        padding: 'var(--space-4)',
        background: 'var(--error-50)',
        border: '1px solid var(--error-200)',
        borderRadius: 'var(--radius-lg)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-2)',
      }}
    >
      {contacts.map(({ name, label, href }, i) => {
        const Icon = href.startsWith('tel:') ? Phone : MessageCircle;
        return (
          <a
            key={href}
            href={href}
            className="btn"
            style={i === 0 ? { ...linkStyle, background: 'var(--error-600)', color: 'white' } : linkStyle}
          >
            <Icon size={18} style={{ flexShrink: 0 }} />
            {label} ({name}, 24/7)
          </a>
        );
      })}
      <a href={FIND_A_HELPLINE} target="_blank" rel="noopener noreferrer" className="btn" style={linkStyle}>
        <ExternalLink size={18} style={{ flexShrink: 0 }} />
        {contacts.length > 0 ? 'Find more helplines' : 'Find a free helpline in your country'}
      </a>
      {country.emergency && (
        <a href={`tel:${country.emergency}`} className="btn" style={linkStyle}>
          <Phone size={18} style={{ flexShrink: 0 }} />
          In immediate danger: call {country.emergency}
        </a>
      )}
      <CountryPicker />
      <Link to="/emergency" style={{ color: 'var(--error-700)', fontSize: 'var(--font-size-sm)' }}>
        More crisis support and coping help
      </Link>
    </div>
  );
}
