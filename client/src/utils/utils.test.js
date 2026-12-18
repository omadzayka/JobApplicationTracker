import { describe, it, expect } from 'vitest';
import { daysUntil, relativeDay, todayString, parseDateOnly } from './format';
import { rootDomain, guessDomain, initials } from './logo';
import { validateApplication } from './validateApplication';

describe('date helpers', () => {
  const today = new Date(2026, 11, 16); // 16 Dec 2026

  it('parses YYYY-MM-DD as a local date (no time-zone shift)', () => {
    expect(parseDateOnly('2026-12-16').getDate()).toBe(16);
  });

  it('counts days relative to today', () => {
    expect(daysUntil('2026-12-19', today)).toBe(3);
    expect(daysUntil('2026-12-14', today)).toBe(-2);
    expect(relativeDay('2026-12-16', today)).toBe('today');
    expect(relativeDay('2026-12-17', today)).toBe('tomorrow');
    expect(relativeDay('2026-12-10', today)).toBe('6 days ago');
  });

  it('formats today as YYYY-MM-DD', () => {
    expect(todayString(today)).toBe('2026-12-16');
  });
});

describe('logo helpers', () => {
  it('finds the root domain', () => {
    expect(rootDomain('careers.microsoft.com')).toBe('microsoft.com');
    expect(rootDomain('www.spotify.com')).toBe('spotify.com');
    expect(rootDomain('jobs.bbc.co.uk')).toBe('bbc.co.uk');
  });

  it('ignores job-board links and falls back to the company name', () => {
    expect(guessDomain('https://www.linkedin.com/jobs/view/123', 'Acme Corp')).toBe('acmecorp.com');
    expect(guessDomain('https://careers.google.com/jobs', 'Google')).toBe('google.com');
    expect(guessDomain('', '')).toBeNull();
  });

  it('builds initials', () => {
    expect(initials('Peak Games')).toBe('PG');
    expect(initials('spotify')).toBe('S');
  });
});

describe('validateApplication', () => {
  it('requires company and title', () => {
    expect(validateApplication({ company_name: '', job_title: ' ' })).toEqual({
      company_name: 'Company name is required',
      job_title: 'Job title is required',
    });
  });

  it('checks links and email', () => {
    const errors = validateApplication({
      company_name: 'A',
      job_title: 'B',
      job_url: 'example.com',
      contact_email: 'nope',
    });
    expect(errors).toHaveProperty('job_url');
    expect(errors).toHaveProperty('contact_email');
  });

  it('accepts a valid application', () => {
    expect(validateApplication({ company_name: 'A', job_title: 'B', job_url: 'https://a.com' })).toEqual({});
  });
});
