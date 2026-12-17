'use strict';

require('dotenv').config();
const fs = require('node:fs');
const { Pool } = require('pg');

const MODELS = new Set(['panelverse-original','public-domain','open-licensed','partner-licensed','external-official','information-only']);
const PLATFORMS = new Set(['web','pwa','android','windows','*']);
const USAGE = new Set(['metadata-only','official-link','read','view','stream']);

function secureUrl(value, field, required = false) {
  if (value == null || value === '') {
    if (required) throw new Error(`${field} is required.`);
    return null;
  }
  let url;
  try { url = new URL(value); } catch { throw new Error(`${field} must be an HTTPS URL.`); }
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error(`${field} must be a credential-free HTTPS URL.`);
  return url.href;
}

function validateRecord(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Each access record must be an object.');
  const contentId = typeof input.contentId === 'string' ? input.contentId.trim() : '';
  if (!contentId || contentId.length > 160) throw new Error('contentId is required (maximum 160 characters).');
  if (!MODELS.has(input.accessModel)) throw new Error(`Unsupported accessModel for ${contentId}.`);
  const platforms = Array.isArray(input.allowedPlatforms) ? [...new Set(input.allowedPlatforms)] : [];
  if (platforms.some(value => !PLATFORMS.has(value))) throw new Error(`Unsupported allowedPlatforms for ${contentId}.`);
  const regions = Array.isArray(input.geographicRestrictions) ? [...new Set(input.geographicRestrictions.map(value => String(value).toUpperCase()))] : ['*'];
  if (regions.some(value => value !== '*' && !/^[A-Z]{2}$/.test(value))) throw new Error(`Regions must be ISO alpha-2 codes or * for ${contentId}.`);
  const usage = input.permittedUsage || 'metadata-only';
  if (!USAGE.has(usage)) throw new Error(`Unsupported permittedUsage for ${contentId}.`);
  const evidence = secureUrl(input.licenseEvidenceUrl, 'licenseEvidenceUrl', input.accessModel !== 'information-only');
  const authorizedUrl = secureUrl(input.authorizedUrl, 'authorizedUrl', ['external-official','partner-licensed'].includes(input.accessModel) && usage === 'official-link');
  const expiry = input.licenseExpiresAt || null;
  if (expiry && !Number.isFinite(Date.parse(expiry))) throw new Error(`Invalid licenseExpiresAt for ${contentId}.`);
  const verification = input.verificationStatus || 'pending';
  if (!['pending','verified','rejected'].includes(verification)) throw new Error(`Unsupported verificationStatus for ${contentId}.`);
  if (verification === 'verified' && input.accessModel !== 'information-only' && !evidence) throw new Error(`Verified access requires license evidence for ${contentId}.`);
  return {
    contentId,
    accessModel: input.accessModel,
    copyrightOwner: String(input.copyrightOwner || '').trim().slice(0, 240),
    licenseEvidenceUrl: evidence,
    permittedUsage: usage,
    geographicRestrictions: regions.length ? regions : ['*'],
    allowedPlatforms: platforms,
    licenseExpiresAt: expiry,
    attribution: String(input.attribution || '').trim().slice(0, 1000),
    authorizedUrl,
    verificationStatus: verification
  };
}

async function importFile(filePath) {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (!Array.isArray(parsed) || parsed.length > 5000) throw new Error('Input must be a JSON array of at most 5000 access records.');
  const records = parsed.map(validateRecord);
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: true }, max: 2 });
  const client = await pool.connect();
  try {
    const ids = [...new Set(records.map(item => item.contentId))];
    const catalog = await client.query('SELECT data FROM catalog WHERE collection = ANY($1::text[])', [['characters','comics','movies','adaptations','events','teams','worlds','storylines']]);
    const knownIds = new Set(catalog.rows.flatMap(row => Array.isArray(row.data) ? row.data.map(item => item.id) : []));
    const missing = ids.filter(id => !knownIds.has(id));
    if (missing.length) throw new Error(`Unknown catalog content id(s): ${missing.slice(0, 10).join(', ')}`);
    await client.query('BEGIN');
    for (const item of records) {
      await client.query(`INSERT INTO content_access(content_id,access_model,copyright_owner,license_evidence_url,permitted_usage,geographic_restrictions,allowed_platforms,license_expires_at,attribution,authorized_url,verification_status,verified_at,updated_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,CASE WHEN $11='verified' THEN NOW() ELSE NULL END,NOW())
        ON CONFLICT(content_id) DO UPDATE SET access_model=EXCLUDED.access_model,copyright_owner=EXCLUDED.copyright_owner,license_evidence_url=EXCLUDED.license_evidence_url,permitted_usage=EXCLUDED.permitted_usage,geographic_restrictions=EXCLUDED.geographic_restrictions,allowed_platforms=EXCLUDED.allowed_platforms,license_expires_at=EXCLUDED.license_expires_at,attribution=EXCLUDED.attribution,authorized_url=EXCLUDED.authorized_url,verification_status=EXCLUDED.verification_status,verified_at=EXCLUDED.verified_at,updated_at=NOW()`,
      [item.contentId,item.accessModel,item.copyrightOwner,item.licenseEvidenceUrl,item.permittedUsage,item.geographicRestrictions,item.allowedPlatforms,item.licenseExpiresAt,item.attribution,item.authorizedUrl,item.verificationStatus]);
    }
    await client.query('COMMIT');
    console.log(`Imported ${records.length} content access records.`);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error('Usage: node scripts/import-content-access.js <records.json>');
    process.exitCode = 2;
  } else {
    importFile(filePath).catch(error => { console.error(error.message); process.exitCode = 1; });
  }
}

module.exports = { validateRecord };
