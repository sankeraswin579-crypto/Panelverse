const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dataDir = path.join(__dirname, '..', 'data');
const catalog = JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
const versions = JSON.parse(fs.readFileSync(path.join(dataDir, 'character-versions.json'), 'utf8'));

test('character intelligence enrichments preserve unique character IDs and power source states', () => {
  const ids = catalog.characters.map(character => character.id);
  assert.equal(new Set(ids).size, ids.length);

  for (const character of catalog.characters.filter(item => item.attributes)) {
    assert.ok(character.attributes.length > 0);
    assert.ok(character.attributes.every(attribute => attribute.rating === null && attribute.note));
  }
});

test('character versions have unique IDs and reference an existing base character', () => {
  const ids = versions.map(version => version.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const version of versions) {
    assert.ok(catalog.characters.some(character => character.id === version.baseId));
    assert.ok(version.continuity);
    assert.ok(version.medium);
    assert.deepEqual(version.powers, [], 'base-character powers must not be copied into an unverified version');
  }
});

test('character appearance records use titles and known year values', () => {
  for (const character of catalog.characters.filter(item => item.appearances)) {
    for (const appearance of character.appearances) {
      assert.equal(typeof appearance.title, 'string');
      assert.ok(appearance.title.length > 0);
      assert.equal(Number.isInteger(appearance.year), true);
    }
  }
});
