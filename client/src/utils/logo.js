// Company logo lookup (the proposal's "external API integration").
//
// Note: the proposal mentions the Clearbit Logo API, but Clearbit shut it down
// in December 2025. We use its official successor, Logo.dev, when a key is
// configured, and otherwise Google's public favicon service. If both fail, the
// CompanyLogo component shows the company's initials.

const LOGO_DEV_TOKEN = import.meta.env?.VITE_LOGO_DEV_TOKEN;

// Job boards / applicant tracking systems: their domain is NOT the company's.
const JOB_BOARDS = [
  'linkedin.com', 'indeed.com', 'glassdoor.com', 'kariyer.net', 'greenhouse.io',
  'lever.co', 'myworkdayjobs.com', 'workday.com', 'smartrecruiters.com', 'ashbyhq.com',
  'workable.com', 'bamboohr.com', 'jobvite.com', 'wellfound.com', 'youthall.com',
];

/** 'careers.microsoft.com' -> 'microsoft.com', 'jobs.bbc.co.uk' -> 'bbc.co.uk' */
export function rootDomain(hostname) {
  const parts = hostname.toLowerCase().replace(/^www\./, '').split('.');
  if (parts.length <= 2) return parts.join('.');
  const secondLevel = parts[parts.length - 2];
  const tld = parts[parts.length - 1];
  const keepThree = tld.length === 2 && ['co', 'com', 'ac', 'org', 'net', 'gov', 'edu'].includes(secondLevel);
  return parts.slice(keepThree ? -3 : -2).join('.');
}

/** Best guess of the company's website domain from the job link or its name. */
export function guessDomain(jobUrl, companyName) {
  if (jobUrl) {
    try {
      const domain = rootDomain(new URL(jobUrl).hostname);
      if (!JOB_BOARDS.includes(domain)) return domain;
    } catch {
      /* not a valid URL - fall through to the name */
    }
  }
  const slug = (companyName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return slug ? `${slug}.com` : null;
}

export function logoUrl(domain) {
  if (!domain) return null;
  if (LOGO_DEV_TOKEN) {
    return `https://img.logo.dev/${encodeURIComponent(domain)}?token=${LOGO_DEV_TOKEN}&size=128&format=png`;
  }
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

/** 'Acme Corp' -> 'AC' */
export function initials(name) {
  return (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}
