(() => {
  const escapeText = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const attributeNames = [
    'Strength', 'Speed', 'Durability', 'Intelligence', 'Combat', 'Energy projection',
    'Agility', 'Stamina', 'Defense', 'Technology', 'Magic', 'Leadership'
  ];

  function renderRadar(attributes = []) {
    const ratings = new Map(attributes
      .filter(item => Number.isFinite(item.rating) && item.rating >= 0 && item.rating <= 10 && item.sourceUrl && item.verificationStatus === 'verified')
      .map(item => [item.label.toLowerCase(), item.rating]));
    const cx = 160;
    const cy = 140;
    const radius = 92;
    const point = (index, value) => {
      const angle = -Math.PI / 2 + index * Math.PI * 2 / attributeNames.length;
      const distance = radius * value;
      return `${cx + Math.cos(angle) * distance},${cy + Math.sin(angle) * distance}`;
    };
    const rings = [0.25, 0.5, 0.75, 1].map(level =>
      `<polygon class="radar-ring" points="${attributeNames.map((_, i) => point(i, level)).join(' ')}"></polygon>`
    ).join('');
    const axes = attributeNames.map((name, i) => {
      const angle = -Math.PI / 2 + i * Math.PI * 2 / attributeNames.length;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      const tx = cx + Math.cos(angle) * (radius + 17);
      const ty = cy + Math.sin(angle) * (radius + 17);
      return `<line class="radar-axis" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"></line><text class="radar-label" x="${tx}" y="${ty}" text-anchor="middle">${name}</text>`;
    }).join('');
    const plotted = ratings.size === attributeNames.length
      ? `<polygon class="radar-value" points="${attributeNames.map((name, i) => point(i, (ratings.get(name.toLowerCase()) || 0) / 10)).join(' ')}"></polygon>`
      : '';
    return `<div class="radar-wrap"><svg class="power-radar" viewBox="0 0 320 280" role="img" aria-label="Character power attribute radar chart">${rings}${axes}${plotted}<circle cx="${cx}" cy="${cy}" r="3" class="radar-center"></circle></svg><p>${plotted ? `${ratings.size} source-verified attributes plotted on a disclosed 0–10 scale.` : 'No comparable, source-verified ratings are available for this continuity. Values are unrated; no axes are inferred from descriptive text.'}</p></div>`;
  }

  function renderGraph({ characters, comics = [], movies = [], teams = [], rootId, relationshipType = 'All relationship types', universe = 'All universes', continuity = 'All continuities', query = '' }) {
    const root = characters.find(person => person.id === rootId);
    if (!root) return '<p class="graph-empty">Choose a character to explore its recorded connections.</p>';
    const nodes = new Map();
    const edges = [];
    const add = (id, name, type, kind, targetId = '', nodeContinuity = '', nodeUniverse = root.universe) => {
      if (query && !`${name} ${type} ${nodeContinuity}`.toLowerCase().includes(query.toLowerCase())) return;
      if (continuity !== 'All continuities' && nodeContinuity !== continuity) return;
      if (kind === 'character') nodeUniverse = characters.find(row => row.id === targetId)?.universe || nodeUniverse;
      if (universe !== 'All universes' && nodeUniverse !== universe) return;
      nodes.set(id, { id, name, type, kind, targetId, continuity: nodeContinuity, universe: nodeUniverse });
      edges.push({ id: `${root.id}-${id}-${type}`, target: id, type });
    };

    for (const relation of root.relationships || []) {
      if (relationshipType !== 'All relationship types' && relation.type !== relationshipType) continue;
      const character = characters.find(person => person.id === relation.characterId || person.name.toLowerCase() === String(relation.name).toLowerCase());
      add(character ? `character:${character.id}` : `entity:${relation.type}:${relation.name}`, relation.name, relation.type, character ? 'character' : 'entity', character?.id || '', relation.continuity || '');
    }
    for (const team of teams.filter(item => (item.members || []).includes(root.id))) {
      if (relationshipType === 'All relationship types' || relationshipType === 'Team membership') add(`team:${team.id}`, team.name, 'Team membership', 'team', '', team.continuity || '', team.universe);
    }
    for (const item of comics.filter(row => (row.characters || []).includes(root.id))) {
      if (relationshipType === 'All relationship types' || relationshipType === 'Appearance') add(`comic:${item.id}`, item.title, 'Comic appearance', 'media', '', item.continuity || '', item.universe);
    }
    for (const item of movies.filter(row => (row.characters || []).includes(root.id))) {
      if (relationshipType === 'All relationship types' || ['Appearance', 'Adaptation'].includes(relationshipType)) add(`screen:${item.id}`, item.title, item.medium === 'Animation' || (item.genres || []).includes('Animation') ? 'Animated appearance' : 'Screen adaptation', 'media', '', item.continuity || '', item.universe);
    }
    const visibleEdges = edges.filter(edge => nodes.has(edge.target));
    const centerX = 450;
    const centerY = 265;
    const radius = 190;
    const list = [...nodes.values()];
    const positions = list.map((node, index) => {
      const angle = -Math.PI / 2 + index * Math.PI * 2 / Math.max(list.length, 1);
      return { ...node, x: centerX + Math.cos(angle) * radius, y: centerY + Math.sin(angle) * radius };
    });
    const byId = new Map(positions.map(node => [node.id, node]));
    const lines = visibleEdges.map(edge => {
      const node = byId.get(edge.target);
      if (!node) return '';
      const mx = (centerX + node.x) / 2;
      const my = (centerY + node.y) / 2;
      return `<line class="graph-edge" x1="${centerX}" y1="${centerY}" x2="${node.x}" y2="${node.y}"></line><text class="graph-edge-label" x="${mx}" y="${my}">${escapeText(edge.type)}</text>`;
    }).join('');
    const nodeMarkup = positions.map(node => `<g class="graph-node ${node.kind === 'character' ? 'is-character' : ''}" ${node.targetId ? `data-open-character="${escapeText(node.targetId)}" tabindex="0" role="button" aria-label="Open ${escapeText(node.name)}"` : ''}><circle cx="${node.x}" cy="${node.y}" r="39"></circle><text x="${node.x}" y="${node.y - 4}" text-anchor="middle">${escapeText(node.name.slice(0, 22))}</text><text class="graph-node-type" x="${node.x}" y="${node.y + 12}" text-anchor="middle">${escapeText(node.type)}</text>${node.targetId ? `<a class="graph-expand" href="#" data-graph-expand="${escapeText(node.targetId)}" aria-label="Expand connections from ${escapeText(node.name)}"><text x="${node.x + 30}" y="${node.y - 27}" text-anchor="middle">+</text></a>` : ''}</g>`).join('');
    return `<div class="graph-canvas"><svg id="relationship-graph-svg" viewBox="0 0 900 530" role="img" aria-label="${escapeText(root.name)} relationship graph"><g id="relationship-graph-layer">${lines}<g class="graph-node is-root"><circle cx="${centerX}" cy="${centerY}" r="51"></circle><text x="${centerX}" y="${centerY - 4}" text-anchor="middle">${escapeText(root.name)}</text><text class="graph-node-type" x="${centerX}" y="${centerY + 13}" text-anchor="middle">${escapeText(root.universe)} · ${escapeText(root.kind)}</text></g>${nodeMarkup}</g></svg></div><p class="graph-caption">${positions.length} connected records · click a character to open its profile, or + to expand from that character. Drag to pan; use the wheel to zoom.</p>`;
  }

  function bindGraphPanZoom(container) {
    const svg = container.querySelector('#relationship-graph-svg');
    const layer = container.querySelector('#relationship-graph-layer');
    if (!svg || !layer) return;
    let scale = 1;
    let x = 0;
    let y = 0;
    let drag = null;
    const update = () => layer.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`);
    svg.addEventListener('wheel', event => {
      event.preventDefault();
      scale = Math.max(0.65, Math.min(1.8, scale + (event.deltaY < 0 ? 0.08 : -0.08)));
      update();
    }, { passive: false });
    svg.addEventListener('pointerdown', event => {
      if (event.target.closest('[data-open-character],[data-graph-expand]')) return;
      drag = { x: event.clientX - x, y: event.clientY - y };
      svg.setPointerCapture(event.pointerId);
    });
    svg.addEventListener('pointermove', event => {
      if (!drag) return;
      x = event.clientX - drag.x;
      y = event.clientY - drag.y;
      update();
    });
    const stop = () => { drag = null; };
    svg.addEventListener('pointerup', stop);
    svg.addEventListener('pointercancel', stop);
    return () => { scale = 1; x = 0; y = 0; update(); };
  }

  window.PanelVerseCharacterIntelligence = { attributeNames, renderRadar, renderGraph, bindGraphPanZoom };
})();
