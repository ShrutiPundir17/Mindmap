import { describe, expect, it } from 'vitest';
import { COUNTRIES, countryForZone } from './helplines';

describe('helplines', () => {
  it.each([
    ['Asia/Kolkata', 'IN'],
    ['Asia/Calcutta', 'IN'],
    ['America/New_York', 'US'],
    ['America/Indiana/Knox', 'US'],
    ['America/Toronto', 'CA'],
    ['Australia/Sydney', 'AU'],
    ['Europe/London', 'GB'],
    ['Europe/Dublin', 'IE'],
    ['Pacific/Auckland', 'NZ'],
    // Not listed, so never a guess.
    ['America/Mexico_City', 'other'],
    ['America/Sao_Paulo', 'other'],
    ['Europe/Paris', 'other'],
    ['UTC', 'other'],
    ['', 'other'],
  ])('time zone %s means %s', (zone, country) => {
    expect(countryForZone(zone)).toBe(country);
  });

  // Written out again on purpose: a slip in helplines.ts should fail here.
  it.each([
    ['AU', '000', ['tel:131114', 'sms:0477131114']],
    ['CA', '911', ['tel:988', 'sms:988']],
    ['IN', '112', ['tel:14416', 'tel:18008914416']],
    ['IE', '112', ['tel:116123', 'sms:50808?&body=HELLO']],
    ['NZ', '111', ['tel:1737', 'sms:1737']],
    ['GB', '999', ['tel:116123', 'sms:85258?&body=SHOUT']],
    ['US', '911', ['tel:988', 'sms:988']],
    ['other', null, []],
  ])('%s has the right numbers', (code, emergency, hrefs) => {
    const country = COUNTRIES.find(item => item.code === code)!;
    expect(country.emergency).toBe(emergency);
    expect(country.helplines.flatMap(({ contacts }) => contacts.map(({ href }) => href))).toEqual(hrefs);
  });
});
