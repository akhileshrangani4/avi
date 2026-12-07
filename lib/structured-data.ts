import { userData } from 'lib/data';
import { location, personDescription } from 'lib/site';

// schema.org Person for the homepage. contactPoint and address are valid on
// Person; they point at public contact info and the city only, never a street.
export function personJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: userData.name,
    givenName: 'Akhilesh',
    familyName: 'Rangani',
    alternateName: 'avi',
    description: personDescription,
    url: userData.site,
    email: userData.email,
    jobTitle: 'Founding Engineer',
    worksFor: {
      '@type': 'Organization',
      name: 'Charming',
      url: 'https://usecharming.com',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: location.locality,
      addressRegion: location.region,
      addressCountry: location.country,
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'personal',
      email: userData.email,
      url: `${userData.site}/contact`,
    },
    sameAs: [userData.twitter, userData.linkedin, userData.github],
  };
}
