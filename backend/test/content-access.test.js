'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateRecord } = require('../../scripts/import-content-access');

test('accepts a sourced official access record with declared terms', () => {
  const record = validateRecord({ contentId: 'comic-1', accessModel: 'external-official', licenseEvidenceUrl: 'https://publisher.example/terms', authorizedUrl: 'https://publisher.example/read/comic-1', permittedUsage: 'official-link', allowedPlatforms: ['web'], geographicRestrictions: ['US'], verificationStatus: 'verified' });
  assert.equal(record.accessModel, 'external-official');
  assert.deepEqual(record.geographicRestrictions, ['US']);
});

test('rejects insecure or malformed license links', () => {
  assert.throws(() => validateRecord({ contentId: 'comic-1', accessModel: 'public-domain', licenseEvidenceUrl: 'http://example.org/license' }), /HTTPS/);
  assert.throws(() => validateRecord({ contentId: 'comic-1', accessModel: 'public-domain', licenseEvidenceUrl: 'https://example.org/license', authorizedUrl: 'https://user:pass@example.org/read' }), /credential-free/);
});

test('rejects invalid region and platform grants', () => {
  assert.throws(() => validateRecord({ contentId: 'comic-1', accessModel: 'information-only', geographicRestrictions: ['USA'] }), /Regions/);
  assert.throws(() => validateRecord({ contentId: 'comic-1', accessModel: 'information-only', allowedPlatforms: ['console'] }), /allowedPlatforms/);
});

test('requires license evidence before publishing verified access', () => {
  assert.throws(() => validateRecord({ contentId: 'comic-1', accessModel: 'public-domain', verificationStatus: 'verified' }), /licenseEvidenceUrl/);
});
