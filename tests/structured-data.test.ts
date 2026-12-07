import assert from 'node:assert/strict';
import { test } from 'node:test';
import { personJsonLd } from 'lib/structured-data';

test('Person JSON-LD has description, contactPoint and address', () => {
  const person = personJsonLd();
  assert.equal(person['@context'], 'https://schema.org');
  assert.equal(person['@type'], 'Person');
  assert.ok(person.description.length > 50);
  assert.equal(person.name, 'Akhilesh Rangani');
  assert.equal(person.givenName, 'Akhilesh');
  assert.equal(person.familyName, 'Rangani');
  assert.equal(person.alternateName, 'avi');
  assert.match(person.description, /^Akhilesh Rangani, who goes by avi/);
  assert.equal(person.contactPoint['@type'], 'ContactPoint');
  assert.ok(person.contactPoint.contactType);
  assert.match(person.contactPoint.email, /@/);
  assert.equal(person.address['@type'], 'PostalAddress');
  assert.equal(person.address.addressLocality, 'San Francisco');
  assert.ok(!('streetAddress' in person.address), 'city only, no street');
  assert.deepEqual(person.sameAs.length, 3);
  assert.ok(person.sameAs.includes('https://x.com/akhileshrangani'));
  // Survives the round trip it takes into the page.
  assert.deepEqual(JSON.parse(JSON.stringify(person)), person);
});

test('public email is hi@avi.mn; the admin login email stays separate', async () => {
  const { userData } = await import('lib/data');
  const person = personJsonLd();
  assert.equal(userData.email, 'hi@avi.mn');
  assert.equal(person.email, 'hi@avi.mn');
  assert.equal(person.contactPoint.email, 'hi@avi.mn');
  assert.ok(!JSON.stringify(person).includes(userData.adminEmail));
});
