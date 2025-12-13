const defaultState = {
  profiles: [
    createProfile('Archer', 'Ranger'),
    createProfile('Charlie', 'Mage'),
    createProfile('Beckham', 'Warrior')
  ],
  chores: [
    createChore('Tidy Room', 'Strength', 25, 6, 'Pick up clothes, make bed, and clear the floor.'),
    createChore('Reading Time', 'Focus', 30, 8, 'Read 15 minutes and share a fun fact.'),
    createChore('Help Cook Dinner', 'Creativity', 45, 12, 'Chop, stir, or set the table.'),
    createChore('Be Kind', 'Kindness', 20, 5, 'Do something thoughtful for someone else.')
  ],
  shop: [
    { id: crypto.randomUUID(), name: 'Extra Screen Time', cost: 25, description: '15 extra minutes.' },
    { id: crypto.randomUUID(), name: 'Choose Dessert', cost: 30, description: 'Pick tonight\'s treat.' },
    { id: crypto.randomUUID(), name: 'Stay Up Late', cost: 45, description: 'Bedtime +30 minutes.' }
  ],
  raids: [
    createRaid('Laundry Dragon', 180, 120, 60)
  ],
  inventory: {}
};

function createProfile(name, charClass) {
  return {
    id: crypto.randomUUID(),
    name,
    class: charClass,
    gold: 0,
    generalXP: 0,
    categories: {
      Strength: 0,
      Creativity: 0,
      Focus: 0,
      Kindness: 0
    },
    talents: []
  };
}

function createChore(title, category, xp, gold, description) {
  return { id: crypto.randomUUID(), title, category, xp, gold, description };
}

function createRaid(name, health, xpReward, goldReward) {
  return { id: crypto.randomUUID(), name, maxHealth: health, health, xpReward, goldReward, contributors: [] };
}

const classTalents = {
  Warrior: [
    { id: 'w-1', title: 'Shield Wall', description: '+10% bonus XP on Strength chores.' },
    { id: 'w-2', title: 'Battle Ready', description: '+5 gold whenever a Strength chore is completed.' }
  ],
  Rogue: [
    { id: 'r-1', title: 'Quick Hands', description: '+10% bonus XP on Kindness chores.' },
    { id: 'r-2', title: 'Treasure Sense', description: 'Shop items cost 5 gold less (min 1).' }
  ],
  Mage: [
    { id: 'm-1', title: 'Spark of Genius', description: '+10% bonus XP on Focus chores.' },
    { id: 'm-2', title: 'Arcane Scholar', description: '+10% general XP from any chore.' }
  ],
  Ranger: [
    { id: 'ra-1', title: 'Forest Friend', description: '+10% bonus XP on Creativity chores.' },
    { id: 'ra-2', title: 'Swift Step', description: '+2 gold on any chore completion.' }
  ],
  Cleric: [
    { id: 'c-1', title: 'Inspiring Aura', description: '+5% XP to everyone on raid completion.' },
    { id: 'c-2', title: 'Healing Light', description: 'Heal 10 raid health when applying progress (cannot exceed max).' }
  ]
};

let state = loadState();
let activeProfileId = state.profiles[0]?.id ?? null;

function loadState() {
  try {
    const raw = localStorage.getItem('choreQuestState');
    if (!raw) return structuredClone(defaultState);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(defaultState),
      ...parsed,
      profiles: parsed.profiles?.length ? parsed.profiles : structuredClone(defaultState.profiles),
      chores: parsed.chores?.length ? parsed.chores : structuredClone(defaultState.chores),
      shop: parsed.shop?.length ? parsed.shop : structuredClone(defaultState.shop),
      raids: parsed.raids?.length ? parsed.raids : structuredClone(defaultState.raids),
      inventory: parsed.inventory || {}
    };
  } catch (error) {
    console.error('Failed to load state', error);
    return structuredClone(defaultState);
  }
}

function saveState() {
  localStorage.setItem('choreQuestState', JSON.stringify(state));
}

function xpToLevel(xp) {
  return Math.floor(xp / 100) + 1;
}

function talentPoints(profile) {
  return Math.floor(profile.generalXP / 200);
}

function renderProfiles() {
  const select = document.getElementById('activeProfile');
  select.innerHTML = '';
  state.profiles.forEach((p) => {
    const option = document.createElement('option');
    option.value = p.id;
    option.textContent = `${p.name} (${p.class})`;
    select.append(option);
  });
  if (activeProfileId && !state.profiles.find((p) => p.id === activeProfileId)) {
    activeProfileId = state.profiles[0]?.id ?? null;
  }
  select.value = activeProfileId;
  select.onchange = (e) => {
    activeProfileId = e.target.value;
    renderAll();
  };

  const container = document.getElementById('profileStats');
  container.innerHTML = '';
  const profile = state.profiles.find((p) => p.id === activeProfileId);
  if (!profile) return;

  const statGrid = document.createElement('div');
  statGrid.className = 'stat-grid';

  const info = document.createElement('div');
  info.className = 'stat';
  info.innerHTML = `
    <div class="item__title">${profile.name}</div>
    <div class="small-text">Class: ${profile.class}</div>
    <div class="small-text">Gold: ${profile.gold}</div>
    <div class="small-text">General Level: ${xpToLevel(profile.generalXP)} (${profile.generalXP} XP)</div>
  `;
  statGrid.append(info);

  Object.entries(profile.categories).forEach(([category, xp]) => {
    const block = document.createElement('div');
    block.className = 'stat';
    block.innerHTML = `
      <div class="item__title">${category}</div>
      <div class="small-text">Level ${xpToLevel(xp)} · ${xp} XP</div>
    `;
    statGrid.append(block);
  });

  const talents = document.createElement('div');
  talents.className = 'stat';
  talents.innerHTML = '<div class="item__title">Inventory</div>';
  const inventoryList = document.createElement('div');
  inventoryList.className = 'inventory';
  (state.inventory[profile.id] || []).forEach((item) => {
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = item.name;
    inventoryList.append(badge);
  });
  talents.append(inventoryList);

  statGrid.append(talents);
  container.append(statGrid);
}

function applyTalents(profile, baseXP, chore) {
  let finalXP = baseXP;
  let extraGold = 0;
  profile.talents.forEach((talentId) => {
    switch (talentId) {
      case 'w-1':
        if (chore.category === 'Strength') finalXP = Math.round(finalXP * 1.1);
        break;
      case 'w-2':
        if (chore.category === 'Strength') extraGold += 5;
        break;
      case 'r-1':
        if (chore.category === 'Kindness') finalXP = Math.round(finalXP * 1.1);
        break;
      case 'r-2':
        extraGold += -5;
        break;
      case 'm-1':
        if (chore.category === 'Focus') finalXP = Math.round(finalXP * 1.1);
        break;
      case 'm-2':
        finalXP = Math.round(finalXP * 1.1);
        break;
      case 'ra-1':
        if (chore.category === 'Creativity') finalXP = Math.round(finalXP * 1.1);
        break;
      case 'ra-2':
        extraGold += 2;
        break;
      case 'c-2':
        chore._heal = 10;
        break;
      default:
        break;
    }
  });
  return { xp: finalXP, extraGold };
}

function completeChore(profileId, choreId) {
  const profile = state.profiles.find((p) => p.id === profileId);
  const chore = state.chores.find((c) => c.id === choreId);
  if (!profile || !chore) return;

  const { xp, extraGold } = applyTalents(profile, chore.xp, chore);
  profile.generalXP += xp;
  profile.categories[chore.category] = (profile.categories[chore.category] || 0) + xp;
  profile.gold += chore.gold + extraGold;
  saveState();
  renderAll();
}

function renderChores() {
  const list = document.getElementById('choreList');
  list.innerHTML = '';
  const template = document.getElementById('choreTemplate');

  state.chores.forEach((chore) => {
    const node = template.content.cloneNode(true);
    node.querySelector('.item__title').textContent = chore.title;
    node.querySelector('.item__meta').textContent = `${chore.category} · ${chore.xp} XP · ${chore.gold} gold`;
    node.querySelector('.item__description').textContent = chore.description || '';
    node.querySelector('button').onclick = () => completeChore(activeProfileId, chore.id);
    list.append(node);
  });
}

function renderShop() {
  const list = document.getElementById('shopList');
  list.innerHTML = '';
  const template = document.getElementById('shopTemplate');
  const profile = state.profiles.find((p) => p.id === activeProfileId);
  if (!profile) return;

  state.shop.forEach((item) => {
    const node = template.content.cloneNode(true);
    const cost = profile.talents.includes('r-2') ? Math.max(1, item.cost - 5) : item.cost;
    node.querySelector('.item__title').textContent = `${item.name} — ${cost} gold`;
    node.querySelector('.item__description').textContent = item.description || '';
    const btn = node.querySelector('button');
    btn.disabled = profile.gold < cost;
    btn.onclick = () => {
      if (profile.gold < cost) return;
      profile.gold -= cost;
      state.inventory[profile.id] = state.inventory[profile.id] || [];
      state.inventory[profile.id].push({ name: item.name, id: crypto.randomUUID() });
      saveState();
      renderAll();
    };
    list.append(node);
  });
}

function renderTalents() {
  const pane = document.getElementById('talentPane');
  pane.innerHTML = '';
  const profile = state.profiles.find((p) => p.id === activeProfileId);
  if (!profile) return;

  const available = classTalents[profile.class] || [];
  const allowed = talentPoints(profile);
  const spent = profile.talents.length;
  const remaining = Math.max(0, allowed - spent);

  const summary = document.createElement('div');
  summary.className = 'small-text';
  summary.textContent = `Talent points: ${spent}/${allowed}. ${remaining > 0 ? `${remaining} unspent.` : ''}`;
  pane.append(summary);

  available.forEach((talent) => {
    const block = document.createElement('div');
    block.className = 'talent';
    block.innerHTML = `
      <div class="talent__title">${talent.title}</div>
      <div class="talent__class">${profile.class}</div>
      <div class="item__description">${talent.description}</div>
    `;
    const btn = document.createElement('button');
    btn.className = 'button button--small';
    const hasTalent = profile.talents.includes(talent.id);
    btn.textContent = hasTalent ? 'Chosen' : 'Select';
    btn.disabled = hasTalent || remaining <= 0;
    btn.onclick = () => {
      if (profile.talents.includes(talent.id) || profile.talents.length >= allowed) return;
      profile.talents.push(talent.id);
      saveState();
      renderAll();
    };
    block.append(btn);
    pane.append(block);
  });
}

function renderRaid() {
  const pane = document.getElementById('raidPane');
  pane.innerHTML = '';
  const template = document.getElementById('raidTemplate');
  const profileOptions = state.profiles.map((p) => ({ id: p.id, label: p.name }));

  state.raids.forEach((raid) => {
    const node = template.content.cloneNode(true);
    node.querySelector('.raid__name').textContent = raid.name;
    node.querySelector('.raid__status').textContent = `Health: ${raid.health}/${raid.maxHealth}`;
    const bar = node.querySelector('.progress span');
    bar.style.width = `${Math.max(0, (raid.health / raid.maxHealth) * 100)}%`;

    const select = node.querySelector('.raid__profile');
    profileOptions.forEach((p) => {
      const option = document.createElement('option');
      option.value = p.id;
      option.textContent = p.label;
      select.append(option);
    });

    const damageInput = node.querySelector('.raid__damage');
    const applyButton = node.querySelector('.raid__apply');
    applyButton.onclick = () => {
      const participantId = select.value;
      const damage = Math.max(1, Number(damageInput.value) || 0);
      applyRaidProgress(raid.id, participantId, damage);
    };

    pane.append(node);
  });
}

function applyRaidProgress(raidId, participantId, damage) {
  const raid = state.raids.find((r) => r.id === raidId);
  const participant = state.profiles.find((p) => p.id === participantId);
  if (!raid || !participant) return;

  const healBonus = participant.talents.includes('c-2') ? 10 : 0;
  if (healBonus) {
    raid.health = Math.min(raid.maxHealth, raid.health + healBonus);
  }

  raid.health = Math.max(0, raid.health - damage);
  if (!raid.contributors.includes(participantId)) {
    raid.contributors.push(participantId);
  }

  if (raid.health === 0) {
    const participants = raid.contributors.map((id) => state.profiles.find((p) => p.id === id)).filter(Boolean);
    const clericAura = participants.some((p) => p.talents.includes('c-1')) ? 1.05 : 1;
    participants.forEach((p) => {
      const xpGain = Math.round(raid.xpReward * clericAura);
      p.generalXP += xpGain;
      Object.keys(p.categories).forEach((cat) => (p.categories[cat] += Math.round(xpGain / 4)));
      p.gold += raid.goldReward;
    });
    raid.contributors = [];
    raid.health = raid.maxHealth;
  }

  saveState();
  renderAll();
}

function renderAdmin() {
  const profileList = document.getElementById('profileAdminList');
  profileList.innerHTML = state.profiles
    .map((p) => `<div>${p.name} (${p.class}) <button data-id="${p.id}" class="button button--small button--ghost">Remove</button></div>`)
    .join('');
  profileList.querySelectorAll('button').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.getAttribute('data-id');
      state.profiles = state.profiles.filter((p) => p.id !== id);
      delete state.inventory[id];
      if (activeProfileId === id) activeProfileId = state.profiles[0]?.id ?? null;
      saveState();
      renderAll();
    };
  });

  const choreList = document.getElementById('choreAdminList');
  choreList.innerHTML = state.chores
    .map((c) => `<div>${c.title} (${c.category}) <button data-id="${c.id}" class="button button--small button--ghost">Remove</button></div>`)
    .join('');
  choreList.querySelectorAll('button').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.getAttribute('data-id');
      state.chores = state.chores.filter((c) => c.id !== id);
      saveState();
      renderAll();
    };
  });

  const shopList = document.getElementById('shopAdminList');
  shopList.innerHTML = state.shop
    .map((i) => `<div>${i.name} (${i.cost}g) <button data-id="${i.id}" class="button button--small button--ghost">Remove</button></div>`)
    .join('');
  shopList.querySelectorAll('button').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.getAttribute('data-id');
      state.shop = state.shop.filter((i) => i.id !== id);
      saveState();
      renderAll();
    };
  });

  const raidList = document.getElementById('raidAdminList');
  raidList.innerHTML = state.raids
    .map(
      (r) =>
        `<div>${r.name} (${r.health}/${r.maxHealth}) <button data-id="${r.id}" class="button button--small button--ghost">Remove</button></div>`
    )
    .join('');
  raidList.querySelectorAll('button').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.getAttribute('data-id');
      state.raids = state.raids.filter((r) => r.id !== id);
      saveState();
      renderAll();
    };
  });
}

function registerForms() {
  document.getElementById('profileForm').onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const name = data.get('name');
    const charClass = data.get('class');
    if (!name) return;
    state.profiles.push(createProfile(name, charClass));
    activeProfileId = state.profiles[state.profiles.length - 1].id;
    e.target.reset();
    saveState();
    renderAll();
  };

  document.getElementById('choreForm').onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    state.chores.push(
      createChore(
        data.get('title'),
        data.get('category'),
        Number(data.get('xp')),
        Number(data.get('gold')),
        data.get('description')
      )
    );
    e.target.reset();
    saveState();
    renderAll();
  };

  document.getElementById('shopForm').onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    state.shop.push({ id: crypto.randomUUID(), name: data.get('name'), cost: Number(data.get('cost')), description: data.get('description') });
    e.target.reset();
    saveState();
    renderAll();
  };

  document.getElementById('raidForm').onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    state.raids.push(
      createRaid(data.get('name'), Number(data.get('health')), Number(data.get('xp')), Number(data.get('gold')))
    );
    e.target.reset();
    saveState();
    renderAll();
  };

  document.getElementById('exportData').onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'chore-quest-save.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  document.getElementById('importData').onchange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      const parsed = JSON.parse(text);
      state = { ...state, ...parsed };
      activeProfileId = state.profiles[0]?.id ?? null;
      saveState();
      renderAll();
    } catch (error) {
      alert('Could not import save file.');
    }
  };
}

function renderAll() {
  renderProfiles();
  renderChores();
  renderShop();
  renderTalents();
  renderRaid();
  renderAdmin();
}

registerForms();
renderAll();
