import { useState } from 'react';
import { AlertTriangle, ExternalLink, Heart, MessageCircle, Phone, Shield, User } from 'lucide-react';
import CountryPicker from '../components/CountryPicker';
import { FIND_A_HELPLINE, useCountry } from '../lib/helplines';

const warningSigns = [
  'Persistent thoughts of death or suicide',
  'Feeling trapped or hopeless',
  'Extreme mood swings',
  'Withdrawing from friends and activities',
  'Increasing use of alcohol or drugs',
  'Giving away personal belongings',
  'Saying goodbye to loved ones',
  'Expressing feelings of being a burden',
];

const copingStrategies = [
  {
    title: 'Breathing Exercise',
    description: 'Take slow, deep breaths. Inhale for 4 counts, hold for 4, exhale for 6.',
    icon: Heart,
  },
  {
    title: 'Grounding Technique',
    description:
      'Name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, 1 you can taste.',
    icon: Shield,
  },
  {
    title: 'Reach Out',
    description: "Contact a trusted friend, family member, or counselor. You don't have to face this alone.",
    icon: User,
  },
  {
    title: 'Remove Means',
    description: "If you're having thoughts of self-harm, remove or secure any means nearby.",
    icon: AlertTriangle,
  },
];

const US_RESOURCES = [
  {
    name: 'SAMHSA: Find support',
    description: 'US government guide to treatment and support',
    url: 'https://www.samhsa.gov/find-support',
  },
  { name: 'NAMI', description: 'National Alliance on Mental Illness', url: 'https://www.nami.org' },
  {
    name: 'Psychology Today',
    description: 'Find therapists and mental health professionals',
    url: 'https://www.psychologytoday.com/us/therapists',
  },
];

export default function Emergency() {
  const [country] = useCountry();
  const [showCoping, setShowCoping] = useState(false);
  const { emergency, helplines } = country;
  const first = helplines[0];

  const resources = [
    {
      name: 'Find A Helpline',
      description: 'Free, confidential helplines around the world, by country and topic',
      url: FIND_A_HELPLINE,
    },
    ...(country.code === 'US' ? US_RESOURCES : []),
  ];

  return (
    <div className="animate-fade-in">
      <div className="crisis-banner">
        <h1>
          <AlertTriangle size={32} aria-hidden="true" />
          Crisis Support
        </h1>
        <p style={{ fontSize: 'var(--font-size-lg)' }}>
          If you're having thoughts of suicide or self-harm, please reach out for help immediately.
        </p>
        <div className="crisis-actions">
          {first ? (
            <a href={first.contacts[0].href} className="btn btn-lg crisis-main">
              <Phone size={20} aria-hidden="true" />
              {first.contacts[0].label} ({first.name})
            </a>
          ) : (
            <a href={FIND_A_HELPLINE} target="_blank" rel="noopener noreferrer" className="btn btn-lg crisis-main">
              <ExternalLink size={20} aria-hidden="true" />
              Find a free helpline in your country
            </a>
          )}
          <button
            onClick={() => setShowCoping(!showCoping)}
            aria-expanded={showCoping}
            aria-controls="coping"
            className="btn btn-lg crisis-second"
          >
            <Heart size={20} aria-hidden="true" />
            Immediate Coping Help
          </button>
        </div>
        <p style={{ margin: 'var(--space-4) 0 0' }}>
          {emergency ? (
            <>
              In immediate danger? Call <a href={`tel:${emergency}`}>{emergency}</a>.
            </>
          ) : (
            'In immediate danger? Call your local emergency number.'
          )}
        </p>
      </div>

      <div id="coping" hidden={!showCoping}>
        <div className="card coping">
          <h2>Immediate Coping Strategies</h2>
          <div className="grid grid-cols-2 gap-6">
            {copingStrategies.map(({ title, description, icon: Icon }) => (
              <div key={title} className="coping-item">
                <Icon size={24} color="var(--success-700)" aria-hidden="true" style={{ flexShrink: 0 }} />
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-8" style={{ alignItems: 'start' }}>
        <section className="card" aria-labelledby="helplines-title">
          <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
            <h2 id="helplines-title" style={{ margin: 0 }}>Helplines</h2>
            <CountryPicker />
          </div>

          {helplines.map(({ name, description, website, contacts }) => (
            <div key={name} className="helpline">
              <h3>{name}</h3>
              <p>{description}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                {contacts.map(({ label, href }) => {
                  const Icon = href.startsWith('tel:') ? Phone : MessageCircle;
                  return (
                    <a key={href} href={href} className="btn btn-secondary">
                      <Icon size={18} aria-hidden="true" />
                      {label}
                    </a>
                  );
                })}
                <a href={website} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                  <ExternalLink size={18} aria-hidden="true" />
                  {name} website
                </a>
              </div>
            </div>
          ))}
          <p style={{ margin: 0 }}>
            {first
              ? 'Looking for something else, or helping someone in another country? '
              : 'Choose your country above, or search every country on '}
            <a href={FIND_A_HELPLINE} target="_blank" rel="noopener noreferrer">
              {first ? 'See more helplines on findahelpline.com' : 'findahelpline.com'}
            </a>
            .
          </p>
        </section>

        <div className="stack">
          <section className="card" aria-labelledby="signs-title">
            <h2 id="signs-title">Crisis Warning Signs</h2>
            <p>If you or someone you know is experiencing these signs, seek help immediately:</p>
            <ul style={{ paddingLeft: 'var(--space-5)', color: 'var(--neutral-700)' }}>
              {warningSigns.map(sign => (
                <li key={sign} style={{ marginBottom: 'var(--space-1)' }}>{sign}</li>
              ))}
            </ul>
          </section>

          <section className="card" aria-labelledby="resources-title">
            <h2 id="resources-title">Additional Resources</h2>
            {resources.map(({ name, description, url }) => (
              <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="resource">
                <ExternalLink size={20} color="var(--primary-600)" aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>
                  <strong>{name}</strong>
                  <br />
                  {description}
                </span>
              </a>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
