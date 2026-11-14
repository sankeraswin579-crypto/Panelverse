const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dataDir = path.join(__dirname, '..', 'data');
const catalog = JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
const versions = JSON.parse(fs.readFileSync(path.join(dataDir, 'character-versions.json'), 'utf8'));
const expansion = JSON.parse(fs.readFileSync(path.join(dataDir, 'characters-expansion.json'), 'utf8'));
const relationships = JSON.parse(fs.readFileSync(path.join(dataDir, 'character-relationships.json'), 'utf8'));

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

test('requested Marvel and DC roster records are present with provenance and explicit missing images', () => {
  const all = [...catalog.characters, ...expansion];
  const ids = new Set(all.map(character => character.id));
  for (const id of ['iron-man','captain-america','thor','hulk','black-widow','wolverine','deadpool','doctor-strange','thanos','loki','batman','superman','wonder-woman','flash','green-lantern','aquaman','joker','lex-luthor','darkseid','nightwing','harley-quinn']) {
    assert.ok(ids.has(id), `${id} exists`);
  }
  for (const character of expansion) {
    assert.ok(character.publisherUrl);
    assert.ok(character.sourceReferences?.some(reference => /^https:\/\//.test(reference.url)));
    assert.equal(character.imageAsset?.url, null, 'no fabricated art URL');
    assert.equal(character.imageAsset?.licenseStatus, 'unverified');
  }
  const harley = expansion.find(character => character.id === 'harley-quinn');
  assert.ok(['Villain','Antihero'].includes(harley.kind));
  assert.ok(harley.appearances.some(item => item.title.includes('Joker’s Favor')));
  assert.ok(expansion.find(character => character.id === 'nightwing').firstAppearance.includes('#43'));
});

test('typed relationship edges resolve linked character IDs', () => {
  const ids = new Set([...catalog.characters, ...expansion].map(character => character.id));
  for (const [from, edges] of Object.entries(relationships)) {
    assert.ok(ids.has(from));
    for (const edge of edges) {
      assert.ok(edge.type && edge.name && edge.continuity && edge.sourceUrl);
      if (edge.characterId) assert.ok(ids.has(edge.characterId), `${from} -> ${edge.characterId}`);
    }
  }
});

test('graph filters and nodes are interactive and escaped', () => {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', 'character-intelligence.js'), 'utf8');
  const context = { window: {} };
  vm.runInNewContext(source, context);
  const markup = context.window.PanelVerseCharacterIntelligence.renderGraph({
    characters: [{ id: 'batman', name: 'Batman', universe: 'DC', kind: 'Hero', relationships: [{ type: 'Enemy', name: '<Joker>', characterId: 'joker', continuity: 'DC comics' }] }, { id: 'joker', name: 'Joker', universe: 'DC', kind: 'Villain' }],
    rootId: 'batman'
  });
  assert.match(markup, /data-open-character="joker"/);
  assert.match(markup, /data-graph-expand="joker"/);
  assert.match(markup, /&lt;Joker&gt;/);
});

test('radar chart does not plot unverified attributes', () => {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', 'character-intelligence.js'), 'utf8');
  const context = { window: {} };
  vm.runInNewContext(source, context);
  const chart = context.window.PanelVerseCharacterIntelligence.renderRadar([{ label: 'Strength', rating: null }]);
  assert.doesNotMatch(chart, /radar-value/);
  assert.match(chart, /No comparable, source-verified ratings/);
});
