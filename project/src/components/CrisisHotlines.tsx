import { Link } from 'react-router-dom';
import { ExternalLink, MessageCircle, Phone } from 'lucide-react';

const linkStyle = {
  whiteSpace: 'normal',
  justifyContent: 'flex-start',
  background: 'white',
  color: 'var(--error-700)',
  border: '1px solid var(--error-200)',
} as const;

export default function CrisisHotlines() {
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
      <a href="tel:988" className="btn" style={{ ...linkStyle, background: 'var(--error-600)', color: 'white' }}>
        <Phone size={18} />
        US: call 988, free, 24/7
      </a>
      <a href="sms:988" className="btn" style={linkStyle}>
        <MessageCircle size={18} />
        US: text 988
      </a>
      <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" className="btn" style={linkStyle}>
        <ExternalLink size={18} />
        Outside the US: find a free helpline in your country
      </a>
      <Link to="/emergency" style={{ color: 'var(--error-700)', fontSize: 'var(--font-size-sm)' }}>
        More crisis support and coping help
      </Link>
    </div>
  );
}
