import { useSyncExternalStore } from 'react';

// Crisis helplines by country. Checked against the services' own or government
// pages on 2026-12-13. Wrong numbers here can cost lives: check each change
// against an official source, and recheck them all from time to time.

interface Contact {
  label: string;
  href: string;
}

interface Helpline {
  name: string;
  description: string;
  website: string;
  contacts: Contact[]; // Best first.
}

export interface Country {
  code: string;
  name: string;
  emergency: string | null; // null where it differs from place to place.
  helplines: Helpline[];
}

export const FIND_A_HELPLINE = 'https://findahelpline.com';

const call = (number: string): Contact => ({ label: `Call ${number}`, href: `tel:${number.replace(/[^\d]/g, '')}` });
// "?&body=" is understood by both iPhone and Android.
const text = (number: string, word?: string): Contact => ({
  label: word ? `Text ${word} to ${number}` : `Text ${number}`,
  href: `sms:${number.replace(/[^\d]/g, '')}${word ? `?&body=${word}` : ''}`,
});

const ELSEWHERE: Country = { code: 'other', name: 'Another country', emergency: null, helplines: [] };

export const COUNTRIES: Country[] = [
  {
    code: 'AU',
    name: 'Australia',
    emergency: '000',
    helplines: [
      {
        name: 'Lifeline',
        description: 'Crisis support, 24/7',
        website: 'https://www.lifeline.org.au',
        contacts: [call('13 11 14'), text('0477 13 11 14')],
      },
    ],
  },
  {
    code: 'CA',
    name: 'Canada',
    emergency: '911',
    helplines: [
      {
        name: '9-8-8 Suicide Crisis Helpline',
        description: 'Free, 24/7, in English and French',
        website: 'https://988.ca',
        contacts: [call('988'), text('988')],
      },
    ],
  },
  {
    code: 'IN',
    name: 'India',
    emergency: '112',
    helplines: [
      {
        name: 'Tele MANAS',
        description: 'Government mental health helpline. Free, 24/7, in 20 Indian languages',
        website: 'https://telemanas.mohfw.gov.in',
        contacts: [call('14416'), call('1800-89-14416')],
      },
    ],
  },
  {
    code: 'IE',
    name: 'Ireland',
    emergency: '112',
    helplines: [
      {
        name: 'Samaritans',
        description: 'Free, 24/7, about anything that is troubling you',
        website: 'https://www.samaritans.org/ireland',
        contacts: [call('116 123')],
      },
      {
        name: 'Text About It',
        description: 'Free, 24/7 text support',
        website: 'https://www.textaboutit.ie',
        contacts: [text('50808', 'HELLO')],
      },
    ],
  },
  {
    code: 'NZ',
    name: 'New Zealand',
    emergency: '111',
    helplines: [
      {
        name: '1737, Need to talk?',
        description: 'Free, 24/7, with a trained counsellor',
        website: 'https://1737.org.nz',
        contacts: [call('1737'), text('1737')],
      },
    ],
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    emergency: '999',
    helplines: [
      {
        name: 'Samaritans',
        description: 'Free, 24/7, about anything that is troubling you',
        website: 'https://www.samaritans.org',
        contacts: [call('116 123')],
      },
      {
        name: 'Shout',
        description: 'Free, 24/7 text support',
        website: 'https://giveusashout.org',
        contacts: [text('85258', 'SHOUT')],
      },
    ],
  },
  {
    code: 'US',
    name: 'United States',
    emergency: '911',
    helplines: [
      {
        name: '988 Suicide & Crisis Lifeline',
        description: 'Free, 24/7, by phone, text or online chat',
        website: 'https://988lifeline.org',
        contacts: [call('988'), text('988')],
      },
    ],
  },
  ELSEWHERE,
];

// The time zone says where a device is. Its language does not: phones in India
// are often set to US English. A zone that is not listed means we do not guess.
const ZONES: Record<string, string> = {
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Europe/London': 'GB',
  'Europe/Belfast': 'GB',
  'Europe/Dublin': 'IE',
  'Pacific/Auckland': 'NZ',
};
const US_ZONES =
  /^(America\/(New_York|Detroit|Chicago|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Nome|Adak|Menominee|Indiana\/.+|Indianapolis|Kentucky\/.+|Louisville|North_Dakota\/.+)|Pacific\/Honolulu)$/;
const CANADA_ZONES =
  /^America\/(Toronto|Montreal|Vancouver|Edmonton|Calgary|Winnipeg|Regina|Swift_Current|Halifax|Moncton|Glace_Bay|Goose_Bay|St_Johns|Whitehorse|Dawson|Yellowknife|Inuvik|Iqaluit|Rankin_Inlet|Resolute|Cambridge_Bay|Thunder_Bay|Fort_Nelson|Dawson_Creek|Creston)$/;

export function countryForZone(zone: string): string {
  if (US_ZONES.test(zone)) return 'US';
  if (CANADA_ZONES.test(zone)) return 'CA';
  if (zone.startsWith('Australia/')) return 'AU';
  return ZONES[zone] ?? ELSEWHERE.code;
}

// The person's own choice, kept in this browser.
const KEY = 'mindmate_country';
const listeners = new Set<() => void>();

function currentCode(): string {
  let chosen: string | null = null;
  try {
    chosen = localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked. Helplines must still show.
  }
  return chosen ?? countryForZone(Intl.DateTimeFormat().resolvedOptions().timeZone ?? '');
}

let blockedChoice: string | null = null;

function choose(code: string) {
  try {
    localStorage.setItem(KEY, code);
  } catch {
    blockedChoice = code;
  }
  listeners.forEach(listener => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// Every part of the page that shows helplines changes together.
export function useCountry(): [Country, (code: string) => void] {
  const code = useSyncExternalStore(subscribe, () => blockedChoice ?? currentCode());
  return [COUNTRIES.find(country => country.code === code) ?? ELSEWHERE, choose];
}
