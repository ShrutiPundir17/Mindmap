import { Link } from 'react-router-dom';
import { ExternalLink, MessageCircle, Phone } from 'lucide-react';
import { FIND_A_HELPLINE, useCountry } from '../lib/helplines';
import CountryPicker from './CountryPicker';

export default function CrisisHotlines() {
  const [country] = useCountry();
  const contacts = country.helplines.flatMap(({ name, contacts }) => contacts.map(contact => ({ ...contact, name })));
  return (
    <div role="region" aria-label="Crisis support" className="hotlines">
      {contacts.map(({ name, label, href }) => {
        const Icon = href.startsWith('tel:') ? Phone : MessageCircle;
        return (
          <a key={href} href={href} className="btn">
            <Icon size={18} aria-hidden="true" />
            {label} ({name}, 24/7)
          </a>
        );
      })}
      <a href={FIND_A_HELPLINE} target="_blank" rel="noopener noreferrer" className="btn">
        <ExternalLink size={18} aria-hidden="true" />
        {contacts.length > 0 ? 'Find more helplines' : 'Find a free helpline in your country'}
      </a>
      {country.emergency && (
        <a href={`tel:${country.emergency}`} className="btn">
          <Phone size={18} aria-hidden="true" />
          In immediate danger: call {country.emergency}
        </a>
      )}
      <CountryPicker />
      <Link to="/emergency">
        More crisis support and coping help
      </Link>
    </div>
  );
}
