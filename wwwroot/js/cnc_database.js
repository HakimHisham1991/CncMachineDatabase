let currentBuilder = '';
let currentModel = '';
let deleteCallback = null;
let database = {};

function isReadonly() {
  return (typeof userRole !== 'undefined') && userRole !== 'admin';
}

function handleAuthError(response) {
  if (response.status === 401) {
    window.location.href = '/Account/Login';
    return true;
  }
  if (response.status === 403) {
    showSaveIndicator('Read-only access — editing not permitted');
    return true;
  }
  return false;
}

function applyReadonlyUI() {
  if (!isReadonly()) return;

  const hideIds = [
    'reload-db-btn', 'reset-all-btn', 'add-builder-btn',
    'add-model-btn', 'delete-model-btn',
    'upload-btn', 'reset-photo-btn', 'reset-data-btn',
    'add-spec-btn', 'add-bulk-specs-btn', 'image-upload'
  ];
  hideIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
}

// ========== DATABASE RELOAD / RESET ==========

function forceReloadDatabase() {
  showDeleteModal(
    'Reload Database from JSON?',
    'This will reload fresh data from the original JSON file and merge with your custom additions. Are you sure?',
    performForceReload
  );
}

async function performForceReload() {
  showSaveIndicator('Reloading from JSON file...');
  try {
    const response = await fetch('/api/data/reload', { method: 'POST' });
    if (handleAuthError(response)) return;
    if (response.ok) {
      database = await response.json();
      initializeFromDatabase();
      showSaveIndicator('Database reloaded from JSON');
    } else {
      showSaveIndicator('Error reloading database');
    }
  } catch (error) {
    console.error('Error reloading:', error);
    showSaveIndicator('Error reloading database');
  }
}

function resetAllToDefault() {
  showDeleteModal(
    'Reset All Data to Default?',
    'This will delete ALL your customizations including custom builders, models, edited specs, and uploaded photos. This action cannot be undone!',
    performResetAll
  );
}

async function performResetAll() {
  showSaveIndicator('Resetting to defaults...');
  try {
    const response = await fetch('/api/data/reset', { method: 'POST' });
    if (handleAuthError(response)) return;
    if (response.ok) {
      database = await response.json();
      initializeFromDatabase();
      showSaveIndicator('All data reset to default');
    } else {
      showSaveIndicator('Error resetting data');
    }
  } catch (error) {
    console.error('Error resetting:', error);
    showSaveIndicator('Error resetting data');
  }
}

async function exportDatabase() {
  try {
    showSaveIndicator('Exporting database...');
    const response = await fetch('/api/data/export');
    if (handleAuthError(response)) return;
    if (!response.ok) throw new Error('Export failed');

    const blob = await response.blob();
    const contentDisposition = response.headers.get('Content-Disposition');
    let fileName = '';
    if (contentDisposition) {
      const match = contentDisposition.match(/filename[^;=\n]*=["']?([^"';\n]*)["']?/);
      if (match && match[1]) fileName = match[1];
    }
    if (!fileName) {
      const now = new Date();
      const ts = now.getFullYear().toString()
        + String(now.getMonth() + 1).padStart(2, '0')
        + String(now.getDate()).padStart(2, '0') + '_'
        + String(now.getHours()).padStart(2, '0')
        + String(now.getMinutes()).padStart(2, '0')
        + String(now.getSeconds()).padStart(2, '0');
      fileName = `user_data_${ts}.json`;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showSaveIndicator(`Exported as ${fileName} (also saved to Data folder)`);
  } catch (error) {
    console.error('Export error:', error);
    showSaveIndicator('Error exporting database');
  }
}

// ========== LOGO / IMAGE HELPERS ==========

function getBuilderLogoPath(builder) {
  const logoMap = {
    'DMG': 'images/logo-dmg.webp',
    'Mazak': 'images/logo-mazak.webp',
    'Fanuc': 'images/logo-fanuc.webp',
    'Ares Seiki': 'images/logo-ares-seiki.webp',
    'Doosan': 'images/logo-doosan.webp',
    'Hartford': 'images/logo-hartford.webp',
    'Hwacheon': 'images/logo-hwacheon.webp',
    'TongTai': 'images/logo-tongtai.webp',
    'UGINT': 'images/logo-ugint.webp',
    'Tornos': 'images/logo-tornos.webp',
    'Victor Taichung': 'images/logo-victor.webp',
    'FFG DMC': 'images/logo-ffg-dmc.webp'
  };

  if (database[builder] && database[builder].logo) return database[builder].logo;
  if (logoMap[builder]) return logoMap[builder];
  return '';
}

function getDefaultImagePath(builder, model) {
  const defaults = {
    Mazak: {
      "VRX i500": "images/vrx-i500.webp",
      "VRX730": "images/vrx730.webp",
      "VCN530C": "images/vcn530c.webp",
      "Integrex i-400": "images/integrex-i400.webp",
      "Variaxis i-800": "images/variaxis-i800.webp"
    },
    DMG: {
      "DMU65": "images/dmu65.webp",
      "DMU95": "images/dmu95.webp",
      "NVX5100": "images/nvx5100.webp",
      "DMU50": "images/dmu50.webp"
    },
    Fanuc: {
      "Robodrill α-D21LiB5": "images/robodrill-d21lib5.webp",
      "Robocut α-C600iB": "images/robocut-c600ib.webp"
    },
    'Ares Seiki': {
      "AF5040": "images/af5040.webp"
    },
    'Doosan': {
      "DNM500HS": "images/dnm500hs.webp",
      "DNM750L": "images/dnm750l.webp",
      "MYNX9500": "images/mynx9500.webp"
    },
    'Hartford': {
      "Aero-426": "images/aero-426.webp"
    },
    'Hwacheon': {
      "Sirius 650": "images/sirius-650.webp"
    },
    'TongTai': {
      "TMV1600": "images/tmv1600.webp"
    },
    'UGINT': {
      "UM 500DH": "images/um-500dh.webp"
    },
    'Tornos': {
      "Swiss DecoT": "images/swiss-decoto.webp"
    },
    'Victor Taichung': {
      "Vturn": "images/vturn.webp"
    },
    'FFG DMC': {
      "DVD5200": "images/dvd5200.webp"
    }
  };

  return defaults[builder]?.[model] || '';
}

// ========== DATA LOADING ==========

async function loadDatabase(skipNavigation = false) {
  try {
    showSaveIndicator('Loading database...');

    const startTime = performance.now();
    const response = await fetch('/api/data');
    if (handleAuthError(response)) return;

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    database = await response.json();

    const loadTime = performance.now() - startTime;
    console.log(`Loaded ${Object.keys(database).length} builders in ${loadTime.toFixed(0)}ms`);

    initializeFromDatabase(skipNavigation);
  } catch (error) {
    console.error('Error loading database:', error);
    initializeWithDefaultBuilders();
  }
}

function initializeFromDatabase(skipNavigation = false) {
  populateBuilders();
  if (!skipNavigation) {
    showBuilders();
  }
  setupModalEvents();
  applyReadonlyUI();

  setTimeout(() => {
    lazyLoadBuilderLogos();
  }, 100);

  setTimeout(() => {
    showSaveIndicator('Database loaded');
  }, 500);
}

// ========== LAZY LOADING ==========

function lazyLoadModelImages() {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.model-model-image[data-src]').forEach(img => {
      img.src = img.dataset.src;
      delete img.dataset.src;
    });
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target;
        if (img && img.dataset.src) {
          img.src = img.dataset.src;
          delete img.dataset.src;
        }
        observer.unobserve(img);
      }
    });
  }, { rootMargin: '100px' });

  document.querySelectorAll('.model-model-image[data-src]').forEach(img => {
    observer.observe(img);
  });
}

function lazyLoadBuilderLogos() {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.builder-logo[data-src]').forEach(img => {
      img.src = img.dataset.src;
      delete img.dataset.src;
    });
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target.querySelector('.builder-logo');
        if (img && img.dataset.src) {
          img.src = img.dataset.src;
          delete img.dataset.src;
        }
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '100px' });

  document.querySelectorAll('.card').forEach(card => {
    observer.observe(card);
  });
}

// ========== FALLBACK ==========

function initializeWithDefaultBuilders() {
  database = {
    Mazak: { models: ["VRX i500", "VRX730", "VCN530C", "Integrex i-400", "Variaxis i-800"], specs: {} },
    DMG: { models: ["DMU65", "DMU95", "NVX5100", "DMU50"], specs: {} },
    Fanuc: { models: ["Robodrill α-D21LiB5", "Robocut α-C600iB"], specs: {} },
    'Ares Seiki': { models: ["AF5040"], specs: {} },
    'Doosan': { models: ["DNM500HS", "DNM750L", "MYNX9500"], specs: {} },
    'Hartford': { models: ["Aero-426"], specs: {} },
    'Hwacheon': { models: ["Sirius 650"], specs: {} },
    'TongTai': { models: ["TMV1600"], specs: {} },
    'UGINT': { models: ["UM 500DH"], specs: {} },
    'Tornos': { models: ["Swiss DecoT"], specs: {} },
    'Victor Taichung': { models: ["Vturn"], specs: {} },
    'FFG DMC': { models: ["DVD5200"], specs: {} }
  };

  initializeFromDatabase();
}

// ========== SAVE ==========

async function saveDatabase() {
  if (isReadonly()) {
    showSaveIndicator('Read-only access — changes not saved');
    return;
  }
  try {
    const response = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(database)
    });

    if (handleAuthError(response)) return;

    if (response.ok) {
      showSaveIndicator('Changes saved');
    } else {
      console.error('Save failed:', response.status);
      showSaveIndicator('Error saving changes');
    }
  } catch (error) {
    console.error('Error saving:', error);
    showSaveIndicator('Error saving changes');
  }
}

// ========== NAVIGATION ==========

function showBuilders() {
  document.getElementById('builders-page').style.display = 'block';
  document.getElementById('models-page').style.display = 'none';
  document.getElementById('detail-page').style.display = 'none';

  if (window.innerWidth <= 768) {
    document.getElementById('sidebar').classList.remove('open');
  }

  populateBuilders();
  setTimeout(lazyLoadBuilderLogos, 100);

  const currentState = history.state;
  if (!currentState || currentState.page !== 'builders') {
    history.pushState({ page: 'builders' }, 'Builders', '#builders');
  }
}

function showModels(builder) {
  currentBuilder = builder;
  document.getElementById('current-builder').textContent = builder;
  document.getElementById('builders-page').style.display = 'none';
  document.getElementById('models-page').style.display = 'block';
  document.getElementById('detail-page').style.display = 'none';

  if (window.innerWidth <= 768) {
    document.getElementById('sidebar').classList.remove('open');
  }

  populateModels(builder);

  const currentState = history.state;
  if (!currentState || currentState.page !== 'models' || currentState.builder !== builder) {
    history.pushState(
      { page: 'models', builder: builder },
      `${builder} Models`,
      `#${encodeURIComponent(builder)}`
    );
  }
}

function showDetail(builder, model) {
  currentBuilder = builder;
  currentModel = model;

  document.getElementById('current-model').textContent = model;
  document.getElementById('builders-page').style.display = 'none';
  document.getElementById('models-page').style.display = 'none';
  document.getElementById('detail-page').style.display = 'block';

  if (window.innerWidth <= 768) {
    document.getElementById('sidebar').classList.remove('open');
  }

  if (!database[builder].specs[model]) {
    database[builder].specs[model] = { image: '', data: {} };
  }
  const specs = database[builder].specs[model];

  const img = document.getElementById('machine-image');
  const imagePath = specs.image || getDefaultImagePath(builder, model);

  if (imagePath) {
    img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZWVlZWVlIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIyMCIgZmlsbD0iIzY2NiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkxvYWRpbmcgaW1hZ2UuLi48L3RleHQ+PC9zdmc+';

    const lazyImage = new Image();
    lazyImage.onload = () => { img.src = imagePath; };
    lazyImage.onerror = () => {
      img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZmVmM2YzIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNiIgZmlsbD0iI2U3NGMzYyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkltYWdlIG5vdCBhdmFpbGFibGU8L3RleHQ+PC9zdmc+';
    };
    lazyImage.src = imagePath;
  } else {
    img.src = '';
  }

  renderSpecsTable(builder, model, specs);
  setupImageUpload(builder, model, img, specs);
  setupResetPhotoButton(builder, model, img, specs);
  setupResetDataButton(builder, model);
  setupDeleteModelButton(builder, model);
  setupAddSpecButton(builder, model);

  applyReadonlyUI();

  const currentState = history.state;
  if (!currentState || currentState.page !== 'detail' ||
      currentState.builder !== builder || currentState.model !== model) {
    history.pushState(
      { page: 'detail', builder: builder, model: model },
      `${builder} - ${model}`,
      `#${encodeURIComponent(builder)}/${encodeURIComponent(model)}`
    );
  }
}

// ========== BUILDER MANAGEMENT ==========

function renumberSidebar() {
  const listItems = document.querySelectorAll('.builder-list li');
  const cards = document.querySelectorAll('.card h3');

  listItems.forEach((li, index) => {
    const numberElement = li.querySelector('.builder-number');
    if (numberElement) numberElement.textContent = `${index + 1}.`;
  });

  cards.forEach((card, index) => {
    const numberElement = card.querySelector('.card-number');
    if (numberElement) numberElement.textContent = `${index + 1}.`;
  });
}

function populateBuilders(onlyNewBuilder = null) {
  const grid = document.getElementById('builders-grid');
  const list = document.getElementById('builder-list');

  if (!grid || !list) return;

  list.innerHTML = '';
  const sortedBuilders = Object.keys(database).sort();

  sortedBuilders.forEach((builder, index) => {
    const number = index + 1;

    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = '#';
    a.innerHTML = `<span class="builder-number">${number}.</span> <span class="builder-name">${builder}</span>`;
    a.onclick = (e) => { e.preventDefault(); showModels(builder); };

    li.appendChild(a);

    if (!isReadonly()) {
      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'delete-builder-btn';
      deleteBtn.innerHTML = '<i class="fas fa-times"></i>';
      deleteBtn.title = 'Delete builder';
      deleteBtn.onclick = (e) => {
        e.stopPropagation();
        e.preventDefault();
        showDeleteModal(
          `Delete "${builder}"?`,
          `This will delete ${builder} and all ${database[builder].models.length} models.`,
          () => deleteBuilder(builder)
        );
      };
      li.appendChild(deleteBtn);
    }

    list.appendChild(li);
  });

  if (onlyNewBuilder) {
    const index = sortedBuilders.indexOf(onlyNewBuilder);
    if (index !== -1) {
      addBuilderCardToGrid(grid, onlyNewBuilder, index + 1);
      renumberBuilderCards();
    }
  } else {
    grid.innerHTML = '';
    sortedBuilders.forEach((builder, index) => {
      addBuilderCardToGrid(grid, builder, index + 1);
    });
  }

  renumberSidebar();

  setTimeout(() => {
    if (onlyNewBuilder) {
      const newCard = document.querySelector(`.card[data-builder="${onlyNewBuilder}"]`);
      if (newCard) lazyLoadSingleBuilderLogo(newCard);
    } else {
      lazyLoadBuilderLogos();
    }
  }, 100);
}

function addBuilderCardToGrid(grid, builder, number) {
  const card = document.createElement('div');
  card.className = 'card';
  card.setAttribute('data-builder', builder);
  card.onclick = () => showModels(builder);

  const logoPath = getBuilderLogoPath(builder);
  const logoContainer = document.createElement('div');
  logoContainer.className = 'logo-area';

  if (logoPath) {
    const logoImg = document.createElement('img');
    logoImg.dataset.src = logoPath;
    logoImg.alt = `${builder} Logo`;
    logoImg.className = 'builder-logo';
    logoImg.loading = 'lazy';
    logoImg.onerror = function() {
      this.style.display = 'none';
      const defaultLogo = document.createElement('div');
      defaultLogo.className = 'default-logo';
      defaultLogo.textContent = builder.charAt(0);
      logoContainer.appendChild(defaultLogo);
    };
    logoContainer.appendChild(logoImg);
  } else {
    const defaultLogo = document.createElement('div');
    defaultLogo.className = 'default-logo';
    defaultLogo.textContent = builder.charAt(0);
    logoContainer.appendChild(defaultLogo);
  }

  card.appendChild(logoContainer);

  const nameElement = document.createElement('h3');
  nameElement.innerHTML = `<span class="card-number" data-builder="${builder}">${number}.</span> ${builder}`;
  card.appendChild(nameElement);

  if (!isReadonly()) {
    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const renameBtn = document.createElement('button');
    renameBtn.className = 'card-action-btn btn-rename';
    renameBtn.innerHTML = '<i class="fas fa-pen"></i>';
    renameBtn.title = 'Rename builder';
    renameBtn.onclick = (e) => { e.stopPropagation(); openRenameBuilderModal(builder); };

    const editImgBtn = document.createElement('button');
    editImgBtn.className = 'card-action-btn btn-edit-img';
    editImgBtn.innerHTML = '<i class="fas fa-image"></i>';
    editImgBtn.title = 'Edit image';
    editImgBtn.onclick = (e) => { e.stopPropagation(); openEditBuilderImageModal(builder); };

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'card-action-btn btn-delete';
    deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
    deleteBtn.title = 'Delete builder';
    deleteBtn.onclick = (e) => {
      e.stopPropagation();
      showDeleteModal(
        `Delete "${builder}"?`,
        `This will delete ${builder} and all ${database[builder].models.length} models.`,
        () => deleteBuilder(builder)
      );
    };

    actions.appendChild(renameBtn);
    actions.appendChild(editImgBtn);
    actions.appendChild(deleteBtn);
    card.appendChild(actions);
  }

  grid.appendChild(card);
}

function renumberBuilderCards() {
  const sortedBuilders = Object.keys(database).sort();
  sortedBuilders.forEach((builder, index) => {
    const numberElement = document.querySelector(`.card-number[data-builder="${builder}"]`);
    if (numberElement) numberElement.textContent = `${index + 1}.`;
  });
}

function lazyLoadSingleBuilderLogo(cardElement) {
  const img = cardElement.querySelector('.builder-logo[data-src]');
  if (img && img.dataset.src) {
    const tempImg = new Image();
    tempImg.onload = () => {
      img.src = img.dataset.src;
      delete img.dataset.src;
    };
    tempImg.onerror = () => {
      img.style.display = 'none';
      const defaultLogo = document.createElement('div');
      defaultLogo.className = 'default-logo';
      defaultLogo.textContent = cardElement.getAttribute('data-builder').charAt(0);
      cardElement.querySelector('.logo-area').appendChild(defaultLogo);
    };
    tempImg.src = img.dataset.src;
  }
}

function addNewBuilder(name, logoUrl = '') {
  if (!name.trim()) {
    alert('Builder name is required');
    return;
  }

  if (database[name]) {
    alert(`Builder "${name}" already exists`);
    return;
  }

  database[name] = {
    models: [],
    specs: {},
    logo: logoUrl.trim()
  };

  saveDatabase();

  const sortedBuilders = Object.keys(database).sort();
  const newIndex = sortedBuilders.indexOf(name);

  populateSidebarList();
  updateGridWithNewBuilder(name, newIndex + 1, newIndex);

  showSaveIndicator(`Builder "${name}" added`);
}

function populateSidebarList() {
  const list = document.getElementById('builder-list');
  list.innerHTML = '';

  const sortedBuilders = Object.keys(database).sort();

  sortedBuilders.forEach((builder, index) => {
    const number = index + 1;

    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = '#';
    a.innerHTML = `<span class="builder-number">${number}.</span> <span class="builder-name">${builder}</span>`;
    a.onclick = (e) => { e.preventDefault(); showModels(builder); };

    li.appendChild(a);

    if (!isReadonly()) {
      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'delete-builder-btn';
      deleteBtn.innerHTML = '<i class="fas fa-times"></i>';
      deleteBtn.title = 'Delete builder';
      deleteBtn.onclick = (e) => {
        e.stopPropagation();
        e.preventDefault();
        showDeleteModal(
          `Delete "${builder}"?`,
          `This will delete ${builder} and all ${database[builder].models.length} models.`,
          () => deleteBuilder(builder)
        );
      };
      li.appendChild(deleteBtn);
    }

    list.appendChild(li);
  });
}

function updateGridWithNewBuilder(builderName, number, insertIndex) {
  const grid = document.getElementById('builders-grid');
  const cards = grid.querySelectorAll('.card');

  const newCard = createBuilderCard(builderName, number);

  if (insertIndex >= cards.length) {
    grid.appendChild(newCard);
  } else {
    const referenceCard = Array.from(cards)[insertIndex];
    grid.insertBefore(newCard, referenceCard);
    updateCardNumbersFromIndex(insertIndex + 1);
  }

  setTimeout(() => {
    const img = newCard.querySelector('.builder-logo[data-src]');
    if (img && img.dataset.src) {
      const tempImg = new Image();
      tempImg.onload = () => {
        img.src = img.dataset.src;
        delete img.dataset.src;
      };
      tempImg.onerror = () => {
        img.style.display = 'none';
        const defaultLogo = document.createElement('div');
        defaultLogo.className = 'default-logo';
        defaultLogo.textContent = builderName.charAt(0);
        newCard.querySelector('.logo-area').appendChild(defaultLogo);
      };
      tempImg.src = img.dataset.src;
    }
  }, 100);
}

function createBuilderCard(builder, number) {
  const card = document.createElement('div');
  card.className = 'card';
  card.setAttribute('data-builder', builder);
  card.onclick = () => showModels(builder);

  const logoPath = getBuilderLogoPath(builder);
  const logoContainer = document.createElement('div');
  logoContainer.className = 'logo-area';

  if (logoPath) {
    const logoImg = document.createElement('img');
    logoImg.dataset.src = logoPath;
    logoImg.alt = `${builder} Logo`;
    logoImg.className = 'builder-logo';
    logoImg.loading = 'lazy';
    logoImg.onerror = function() {
      this.style.display = 'none';
      const defaultLogo = document.createElement('div');
      defaultLogo.className = 'default-logo';
      defaultLogo.textContent = builder.charAt(0);
      logoContainer.appendChild(defaultLogo);
    };
    logoContainer.appendChild(logoImg);
  } else {
    const defaultLogo = document.createElement('div');
    defaultLogo.className = 'default-logo';
    defaultLogo.textContent = builder.charAt(0);
    logoContainer.appendChild(defaultLogo);
  }

  card.appendChild(logoContainer);

  const nameElement = document.createElement('h3');
  nameElement.innerHTML = `<span class="card-number" data-builder="${builder}">${number}.</span> ${builder}`;
  card.appendChild(nameElement);

  if (!isReadonly()) {
    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const renameBtn = document.createElement('button');
    renameBtn.className = 'card-action-btn btn-rename';
    renameBtn.innerHTML = '<i class="fas fa-pen"></i>';
    renameBtn.title = 'Rename builder';
    renameBtn.onclick = (e) => { e.stopPropagation(); openRenameBuilderModal(builder); };

    const editImgBtn = document.createElement('button');
    editImgBtn.className = 'card-action-btn btn-edit-img';
    editImgBtn.innerHTML = '<i class="fas fa-image"></i>';
    editImgBtn.title = 'Edit image';
    editImgBtn.onclick = (e) => { e.stopPropagation(); openEditBuilderImageModal(builder); };

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'card-action-btn btn-delete';
    deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
    deleteBtn.title = 'Delete builder';
    deleteBtn.onclick = (e) => {
      e.stopPropagation();
      showDeleteModal(
        `Delete "${builder}"?`,
        `This will delete ${builder} and all ${database[builder].models.length} models.`,
        () => deleteBuilder(builder)
      );
    };

    actions.appendChild(renameBtn);
    actions.appendChild(editImgBtn);
    actions.appendChild(deleteBtn);
    card.appendChild(actions);
  }

  return card;
}

function updateCardNumbersFromIndex(startIndex) {
  const cards = document.querySelectorAll('.card');
  const sortedBuilders = Object.keys(database).sort();

  for (let i = startIndex; i < cards.length; i++) {
    const card = cards[i];
    const builder = card.getAttribute('data-builder');
    const newIndex = sortedBuilders.indexOf(builder);
    if (newIndex !== -1) {
      const numberElement = card.querySelector('.card-number');
      if (numberElement) numberElement.textContent = `${newIndex + 1}.`;
    }
  }
}

function deleteBuilder(builderName) {
  delete database[builderName];
  saveDatabase();
  populateBuilders();
  showBuilders();
  showSaveIndicator(`Builder "${builderName}" deleted`);
}

let renameBuilderTarget = null;
let editImageBuilderTarget = null;

function openRenameBuilderModal(builder) {
  renameBuilderTarget = builder;
  document.getElementById('rename-builder-old').value = builder;
  document.getElementById('rename-builder-new').value = builder;
  showModal('rename-builder-modal');
  setTimeout(() => {
    const input = document.getElementById('rename-builder-new');
    input.focus();
    input.select();
  }, 100);
}

function renameBuilder() {
  if (!renameBuilderTarget) return;
  const oldName = renameBuilderTarget;
  const newName = document.getElementById('rename-builder-new').value.trim();

  if (!newName) {
    alert('Builder name cannot be empty');
    return;
  }
  if (newName === oldName) {
    hideModal('rename-builder-modal');
    return;
  }
  if (database[newName]) {
    alert(`A builder named "${newName}" already exists`);
    return;
  }

  database[newName] = database[oldName];
  delete database[oldName];

  saveDatabase();
  populateBuilders();
  showBuilders();
  hideModal('rename-builder-modal');
  showSaveIndicator(`Renamed "${oldName}" to "${newName}"`);
  renameBuilderTarget = null;
}

function openEditBuilderImageModal(builder) {
  editImageBuilderTarget = builder;
  document.getElementById('edit-image-builder-name').textContent = builder;

  const currentLogo = getBuilderLogoPath(builder);
  document.getElementById('edit-builder-image-url').value = currentLogo || '';
  document.getElementById('edit-builder-image-file').value = '';

  const preview = document.getElementById('edit-builder-image-preview');
  if (currentLogo) {
    preview.innerHTML = `<img src="${currentLogo}" style="max-width: 200px; max-height: 120px; border-radius: 8px; border: 1px solid #ddd;" alt="Current logo">`;
  } else {
    preview.innerHTML = '<span style="color: #999;">No image set</span>';
  }

  showModal('edit-builder-image-modal');
}

async function saveBuilderImage() {
  if (!editImageBuilderTarget) return;
  const builder = editImageBuilderTarget;
  const fileInput = document.getElementById('edit-builder-image-file');
  const urlInput = document.getElementById('edit-builder-image-url').value.trim();

  let logoPath = urlInput;

  if (fileInput.files && fileInput.files.length > 0) {
    try {
      const formData = new FormData();
      formData.append('file', fileInput.files[0]);
      const response = await fetch('/api/upload', { method: 'POST', body: formData });
      if (handleAuthError(response)) return;
      if (!response.ok) throw new Error('Upload failed');
      const result = await response.json();
      logoPath = result.path;
    } catch (error) {
      console.error('Image upload error:', error);
      alert('Failed to upload image');
      return;
    }
  }

  if (!database[builder]) return;
  database[builder].logo = logoPath || '';

  saveDatabase();
  populateBuilders();
  setTimeout(lazyLoadBuilderLogos, 100);
  hideModal('edit-builder-image-modal');
  showSaveIndicator(`Updated image for "${builder}"`);
  editImageBuilderTarget = null;
}

// ========== MODEL MANAGEMENT ==========

function populateModels(builder) {
  const grid = document.getElementById('models-grid');
  grid.innerHTML = '';

  const models = database[builder].models || [];

  models.forEach(model => {
    const card = document.createElement('div');
    card.className = 'card';
    card.onclick = () => showDetail(builder, model);

    const specs = database[builder].specs[model] || { image: '' };
    const imagePath = specs.image || getDefaultImagePath(builder, model);
    let imgHtml = '';

    if (imagePath) {
      imgHtml = `<img src="" data-src="${imagePath}" alt="${model}" class="model-model-image" loading="lazy">`;
    } else {
      imgHtml = `<div class="model-model-image" style="background: #f8f9fa; display: flex; align-items: center; justify-content: center; color: #666; height: 180px;">No Image</div>`;
    }

    card.innerHTML = `${imgHtml}<h3>${model}</h3>`;

    if (!isReadonly()) {
      const actions = document.createElement('div');
      actions.className = 'card-actions';

      const renameBtn = document.createElement('button');
      renameBtn.className = 'card-action-btn btn-rename';
      renameBtn.innerHTML = '<i class="fas fa-pen"></i>';
      renameBtn.title = 'Rename model';
      renameBtn.onclick = (e) => { e.stopPropagation(); openRenameModelModal(builder, model); };

      const editImgBtn = document.createElement('button');
      editImgBtn.className = 'card-action-btn btn-edit-img';
      editImgBtn.innerHTML = '<i class="fas fa-image"></i>';
      editImgBtn.title = 'Edit image';
      editImgBtn.onclick = (e) => { e.stopPropagation(); openEditModelImageModal(builder, model); };

      const duplicateBtn = document.createElement('button');
      duplicateBtn.className = 'card-action-btn btn-duplicate';
      duplicateBtn.innerHTML = '<i class="fas fa-copy"></i>';
      duplicateBtn.title = 'Duplicate model';
      duplicateBtn.onclick = (e) => { e.stopPropagation(); duplicateModel(builder, model); };

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'card-action-btn btn-delete';
      deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
      deleteBtn.title = 'Delete model';
      deleteBtn.onclick = (e) => {
        e.stopPropagation();
        showDeleteModal(
          `Delete "${model}"?`,
          `This will delete the ${model} model and all its specifications.`,
          () => deleteModel(builder, model)
        );
      };

      actions.appendChild(renameBtn);
      actions.appendChild(editImgBtn);
      actions.appendChild(duplicateBtn);
      actions.appendChild(deleteBtn);
      card.appendChild(actions);
    }

    grid.appendChild(card);
  });

  setTimeout(lazyLoadModelImages, 100);
}

function addNewModel(builder, modelName, imagePath) {
  if (!modelName.trim()) {
    alert('Model name is required');
    return;
  }

  if (!database[builder].models.includes(modelName)) {
    database[builder].models.push(modelName);
    database[builder].models.sort();

    if (!database[builder].specs[modelName]) {
      database[builder].specs[modelName] = {
        image: imagePath || '',
        data: {}
      };
    }

    saveDatabase();
    populateModels(builder);
    showSaveIndicator(`Model "${modelName}" added`);
  } else {
    alert(`Model "${modelName}" already exists`);
  }
}

function deleteModel(builder, modelName) {
  const index = database[builder].models.indexOf(modelName);
  if (index > -1) {
    database[builder].models.splice(index, 1);
  }
  delete database[builder].specs[modelName];

  saveDatabase();
  showModels(builder);
  showSaveIndicator(`Model "${modelName}" deleted`);
}

function duplicateModel(builder, modelName) {
  let copyName = modelName + ' (Copy)';
  let counter = 2;
  while (database[builder].models.includes(copyName)) {
    copyName = modelName + ` (Copy ${counter})`;
    counter++;
  }

  database[builder].models.push(copyName);
  database[builder].models.sort();

  const originalSpecs = database[builder].specs[modelName];
  if (originalSpecs) {
    database[builder].specs[copyName] = {
      image: originalSpecs.image || '',
      data: { ...(originalSpecs.data || {}) }
    };
  } else {
    database[builder].specs[copyName] = { image: '', data: {} };
  }

  saveDatabase();
  populateModels(builder);
  setTimeout(lazyLoadModelImages, 100);
  showSaveIndicator(`Duplicated "${modelName}" as "${copyName}"`);
}

let renameModelTarget = null;
let editModelImageTarget = null;

function openRenameModelModal(builder, model) {
  renameModelTarget = { builder, model };
  document.getElementById('rename-model-old').value = model;
  document.getElementById('rename-model-new').value = model;
  showModal('rename-model-modal');
  setTimeout(() => {
    const input = document.getElementById('rename-model-new');
    input.focus();
    input.select();
  }, 100);
}

function renameModel() {
  if (!renameModelTarget) return;
  const { builder, model: oldName } = renameModelTarget;
  const newName = document.getElementById('rename-model-new').value.trim();

  if (!newName) {
    alert('Model name cannot be empty');
    return;
  }
  if (newName === oldName) {
    hideModal('rename-model-modal');
    return;
  }
  if (database[builder].models.includes(newName)) {
    alert(`A model named "${newName}" already exists in ${builder}`);
    return;
  }

  const idx = database[builder].models.indexOf(oldName);
  if (idx > -1) database[builder].models[idx] = newName;
  database[builder].models.sort();

  if (database[builder].specs[oldName]) {
    database[builder].specs[newName] = database[builder].specs[oldName];
    delete database[builder].specs[oldName];
  }

  saveDatabase();
  populateModels(builder);
  setTimeout(lazyLoadModelImages, 100);
  hideModal('rename-model-modal');
  showSaveIndicator(`Renamed "${oldName}" to "${newName}"`);
  renameModelTarget = null;
}

function openEditModelImageModal(builder, model) {
  editModelImageTarget = { builder, model };
  document.getElementById('edit-model-image-name').textContent = `${builder} - ${model}`;

  const specs = database[builder].specs[model] || {};
  const currentImage = specs.image || getDefaultImagePath(builder, model);
  document.getElementById('edit-model-image-url').value = currentImage || '';
  document.getElementById('edit-model-image-file').value = '';

  const preview = document.getElementById('edit-model-image-preview');
  if (currentImage) {
    preview.innerHTML = `<img src="${currentImage}" style="max-width: 200px; max-height: 150px; border-radius: 8px; border: 1px solid #ddd;" alt="Current image">`;
  } else {
    preview.innerHTML = '<span style="color: #999;">No image set</span>';
  }

  showModal('edit-model-image-modal');
}

async function saveModelImage() {
  if (!editModelImageTarget) return;
  const { builder, model } = editModelImageTarget;
  const fileInput = document.getElementById('edit-model-image-file');
  const urlInput = document.getElementById('edit-model-image-url').value.trim();

  let imagePath = urlInput;

  if (fileInput.files && fileInput.files.length > 0) {
    try {
      const formData = new FormData();
      formData.append('file', fileInput.files[0]);
      const response = await fetch('/api/upload', { method: 'POST', body: formData });
      if (handleAuthError(response)) return;
      if (!response.ok) throw new Error('Upload failed');
      const result = await response.json();
      imagePath = result.path;
    } catch (error) {
      console.error('Image upload error:', error);
      alert('Failed to upload image');
      return;
    }
  }

  if (!database[builder]) return;
  if (!database[builder].specs[model]) {
    database[builder].specs[model] = { image: '', data: {} };
  }
  database[builder].specs[model].image = imagePath || '';

  saveDatabase();
  populateModels(builder);
  setTimeout(lazyLoadModelImages, 100);
  hideModal('edit-model-image-modal');
  showSaveIndicator(`Updated image for "${model}"`);
  editModelImageTarget = null;
}

// ========== SPECIFICATION MANAGEMENT ==========

function renderSpecsTable(builder, model, specs) {
  const table = document.getElementById('specs-table');
  const readonly = isReadonly();
  table.innerHTML = readonly
    ? '<tr><th>Category</th><th>Value / Link</th></tr>'
    : '<tr><th>Category</th><th>Value / Link</th><th>Actions</th></tr>';

  if (!specs.data || Object.keys(specs.data).length === 0) {
    const colspan = readonly ? 2 : 3;
    const tr = document.createElement('tr');
    tr.innerHTML = `<td colspan="${colspan}" style="text-align: center; padding: 40px; color: #999;">No specifications available.</td>`;
    table.appendChild(tr);
    return;
  }

  Object.keys(specs.data).forEach(key => {
    addSpecRow(table, builder, model, key, specs.data[key]);
  });
}

function addSpecRow(table, builder, model, key, value) {
  const tr = document.createElement('tr');
  tr.className = 'spec-row';
  const readonly = isReadonly();

  const categoryCell = document.createElement('td');
  const categoryInput = document.createElement('input');
  categoryInput.type = 'text';
  categoryInput.value = key;
  categoryInput.className = 'category-input';

  if (readonly) {
    categoryInput.readOnly = true;
    categoryInput.style.border = 'none';
    categoryInput.style.background = 'transparent';
    categoryInput.style.cursor = 'default';
  } else {
    categoryInput.placeholder = 'Enter category name...';
    categoryInput.addEventListener('focus', function() {
      if (this.value === 'New Specification' || this.value.startsWith('New Specification ')) {
        this.value = '';
      }
    });
    categoryInput.addEventListener('change', () => {
      if (!categoryInput.value.trim()) {
        alert('Category name cannot be empty');
        categoryInput.value = key;
        return;
      }
      updateSpecKey(builder, model, key, categoryInput.value);
    });
    categoryInput.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') categoryInput.blur();
    });
  }

  categoryCell.appendChild(categoryInput);

  const valueCell = document.createElement('td');
  const valueInput = document.createElement('textarea');
  valueInput.value = value;
  valueInput.className = 'value-input';
  valueInput.rows = 2;

  if (readonly) {
    valueInput.readOnly = true;
    valueInput.style.border = 'none';
    valueInput.style.background = 'transparent';
    valueInput.style.cursor = 'default';
    valueInput.style.resize = 'none';
  } else {
    valueInput.placeholder = 'Enter value or paste link...';
    valueInput.addEventListener('focus', function() {
      if (this.value === 'Enter value here...') this.value = '';
    });
    valueInput.addEventListener('change', () => {
      updateSpecValue(builder, model, key, valueInput.value);
    });
    valueInput.addEventListener('blur', () => {
      updateSpecValue(builder, model, key, valueInput.value);
    });
  }

  valueCell.appendChild(valueInput);

  tr.appendChild(categoryCell);
  tr.appendChild(valueCell);

  if (!readonly) {
    const actionsCell = document.createElement('td');
    const deleteBtn = document.createElement('button');
    deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
    deleteBtn.className = 'table-action-btn delete-row-btn';
    deleteBtn.title = 'Delete this specification';
    deleteBtn.onclick = () => deleteSpec(builder, model, key);
    actionsCell.appendChild(deleteBtn);
    tr.appendChild(actionsCell);
  }

  table.appendChild(tr);
}

function updateSpecKey(builder, model, oldKey, newKey) {
  if (!newKey.trim()) {
    alert('Category name cannot be empty');
    return;
  }

  const specs = database[builder].specs[model];
  if (!specs.data) specs.data = {};

  if (newKey !== oldKey && specs.data[newKey]) {
    alert('A category with this name already exists');
    return;
  }

  specs.data[newKey] = specs.data[oldKey];
  if (newKey !== oldKey) delete specs.data[oldKey];

  saveDatabase();
  renderSpecsTable(builder, model, specs);
}

function updateSpecValue(builder, model, key, value) {
  const specs = database[builder].specs[model];
  if (!specs.data) specs.data = {};
  specs.data[key] = value;
  saveDatabase();
}

function deleteSpec(builder, model, key) {
  if (confirm(`Delete specification "${key}"?`)) {
    const specs = database[builder].specs[model];
    if (specs.data && specs.data[key]) {
      delete specs.data[key];
      saveDatabase();
      renderSpecsTable(builder, model, specs);
    }
  }
}

function addNewSpecification(builder, model) {
  const specs = database[builder].specs[model];
  if (!specs.data) specs.data = {};

  let newKey = '';
  let counter = 1;
  const baseKey = 'New Specification';

  do {
    newKey = counter === 1 ? baseKey : `${baseKey} ${counter}`;
    counter++;
  } while (specs.data[newKey]);

  specs.data[newKey] = '';
  saveDatabase();
  renderSpecsTable(builder, model, specs);

  setTimeout(() => {
    const lastRow = document.querySelector('.spec-row:last-child');
    if (lastRow) {
      const catInput = lastRow.querySelector('.category-input');
      if (catInput) {
        catInput.focus();
        catInput.select();
      }
    }
  }, 50);
}

// ========== BUTTON SETUP ==========

function setupImageUpload(builder, model, img, specs) {
  const uploadBtn = document.getElementById('upload-btn');
  const fileInput = document.getElementById('image-upload');

  uploadBtn.onclick = () => fileInput.click();
  fileInput.onchange = async (e) => {
    if (e.target.files && e.target.files[0]) {
      const formData = new FormData();
      formData.append('file', e.target.files[0]);

      try {
        showSaveIndicator('Uploading image...');
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData
        });

        if (handleAuthError(response)) return;

        if (response.ok) {
          const result = await response.json();
          img.src = result.path;
          specs.image = result.path;
          saveDatabase();
          showSaveIndicator('Image uploaded');
        } else {
          showSaveIndicator('Error uploading image');
        }
      } catch (error) {
        console.error('Upload error:', error);
        showSaveIndicator('Error uploading image');
      }
    }
  };
}

function setupResetPhotoButton(builder, model, img, specs) {
  const resetBtn = document.getElementById('reset-photo-btn');
  resetBtn.onclick = async () => {
    if (!confirm('Reset photo to default image?')) return;
    try {
      const response = await fetch('/api/data/defaults');
      if (!response.ok) throw new Error('Failed to load defaults');
      const defaults = await response.json();
      const defaultImage = defaults[builder]?.specs?.[model]?.image || getDefaultImagePath(builder, model);
      specs.image = defaultImage;
      img.src = defaultImage || '';
      saveDatabase();
      showSaveIndicator('Photo reset to default');
    } catch (error) {
      console.error('Reset photo error:', error);
      const fallback = getDefaultImagePath(builder, model);
      specs.image = fallback;
      img.src = fallback || '';
      saveDatabase();
    }
  };
}

function setupResetDataButton(builder, model) {
  const resetBtn = document.getElementById('reset-data-btn');
  resetBtn.onclick = async () => {
    if (!confirm('Reset specifications to default values?')) return;
    try {
      showSaveIndicator('Restoring default specs...');
      const response = await fetch('/api/data/defaults');
      if (!response.ok) throw new Error('Failed to load defaults');
      const defaults = await response.json();
      const defaultData = defaults[builder]?.specs?.[model]?.data || {};
      database[builder].specs[model].data = { ...defaultData };
      saveDatabase();
      renderSpecsTable(builder, model, database[builder].specs[model]);
      showSaveIndicator('Specifications reset to defaults');
    } catch (error) {
      console.error('Reset specs error:', error);
      showSaveIndicator('Error resetting specs');
    }
  };
}

function setupDeleteModelButton(builder, model) {
  const deleteBtn = document.getElementById('delete-model-btn');
  deleteBtn.onclick = () => {
    showDeleteModal(
      `Delete "${model}"?`,
      `This will permanently delete the ${model} model and all its data.`,
      () => deleteModel(builder, model)
    );
  };
}

function setupAddSpecButton(builder, model) {
  const addBtn = document.getElementById('add-spec-btn');
  addBtn.onclick = () => addNewSpecification(builder, model);

  const bulkBtn = document.getElementById('add-bulk-specs-btn');
  if (bulkBtn) {
    bulkBtn.onclick = () => showBulkAddModal(builder, model);
  }
}

function showBulkAddModal(builder, model) {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.style.display = 'block';
  modal.innerHTML = `
    <div class="modal-header">
      <h3>Add Multiple Specifications</h3>
      <button class="modal-close">&times;</button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label>Enter specifications (one per line, format: Category|Value)</label>
        <textarea id="bulk-specs-input" rows="10" placeholder="Machine Type|5-Axis VMC&#10;Spindle Speed|12,000 RPM&#10;Control System|Mazatrol SmoothX" style="width: 100%; font-family: monospace;"></textarea>
        <p style="font-size: 0.9em; color: #666; margin-top: 5px;">
          Example: <code>Category Name|Value goes here</code>
        </p>
      </div>
    </div>
    <div class="modal-footer">
      <button class="cancel-btn">Cancel</button>
      <button class="save-btn">Add Specifications</button>
    </div>
  `;

  document.body.appendChild(modal);
  document.getElementById('modal-overlay').style.display = 'block';

  const closeModal = () => {
    document.getElementById('modal-overlay').style.display = 'none';
    modal.remove();
  };

  modal.querySelector('.modal-close').onclick = closeModal;
  modal.querySelector('.cancel-btn').onclick = closeModal;

  modal.querySelector('.save-btn').onclick = () => {
    const input = modal.querySelector('#bulk-specs-input');
    const lines = input.value.split('\n').filter(line => line.trim());

    let addedCount = 0;
    lines.forEach(line => {
      const parts = line.split('|').map(part => part.trim());
      if (parts.length >= 2) {
        const key = parts[0];
        const value = parts.slice(1).join('|');

        const specs = database[builder].specs[model];
        if (!specs.data) specs.data = {};

        if (!specs.data[key]) {
          specs.data[key] = value;
          addedCount++;
        }
      }
    });

    if (addedCount > 0) {
      saveDatabase();
      renderSpecsTable(builder, model, database[builder].specs[model]);
      showSaveIndicator(`Added ${addedCount} specification(s)`);
    } else {
      alert('No valid specifications were added. Check your format.');
    }

    closeModal();
  };
}

// ========== MODAL FUNCTIONS ==========

function setupModalEvents() {
  const addBuilderBtn = document.getElementById('add-builder-btn');
  if (addBuilderBtn) {
    addBuilderBtn.onclick = () => {
      document.getElementById('builder-name').value = '';
      document.getElementById('builder-logo').value = '';
      showModal('add-builder-modal');
    };
  }

  const addBuilderSaveBtn = document.querySelector('#add-builder-modal .save-btn');
  if (addBuilderSaveBtn) {
    addBuilderSaveBtn.onclick = () => {
      const name = document.getElementById('builder-name').value.trim();
      const logo = document.getElementById('builder-logo').value.trim();
      addNewBuilder(name, logo);
      hideModal('add-builder-modal');
    };
  }

  const addModelBtn = document.getElementById('add-model-btn');
  if (addModelBtn) {
    addModelBtn.onclick = () => {
      document.getElementById('model-name').value = '';
      document.getElementById('default-image').value = 'images/';
      showModal('add-model-modal');
    };
  }

  const addModelSaveBtn = document.querySelector('#add-model-modal .save-btn');
  if (addModelSaveBtn) {
    addModelSaveBtn.onclick = () => {
      const name = document.getElementById('model-name').value.trim();
      const image = document.getElementById('default-image').value.trim();
      addNewModel(currentBuilder, name, image);
      hideModal('add-model-modal');
    };
  }

  const renameBuilderSaveBtn = document.querySelector('#rename-builder-modal .save-btn');
  if (renameBuilderSaveBtn) {
    renameBuilderSaveBtn.onclick = () => renameBuilder();
  }

  const renameBuilderInput = document.getElementById('rename-builder-new');
  if (renameBuilderInput) {
    renameBuilderInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') renameBuilder();
    });
  }

  const editBuilderImageSaveBtn = document.querySelector('#edit-builder-image-modal .save-btn');
  if (editBuilderImageSaveBtn) {
    editBuilderImageSaveBtn.onclick = () => saveBuilderImage();
  }

  const editBuilderImageFile = document.getElementById('edit-builder-image-file');
  if (editBuilderImageFile) {
    editBuilderImageFile.addEventListener('change', (e) => {
      const preview = document.getElementById('edit-builder-image-preview');
      if (e.target.files && e.target.files[0]) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          preview.innerHTML = `<img src="${ev.target.result}" style="max-width: 200px; max-height: 120px; border-radius: 8px; border: 1px solid #ddd;" alt="Preview">`;
        };
        reader.readAsDataURL(e.target.files[0]);
      }
    });
  }

  const renameModelSaveBtn = document.querySelector('#rename-model-modal .save-btn');
  if (renameModelSaveBtn) {
    renameModelSaveBtn.onclick = () => renameModel();
  }

  const renameModelInput = document.getElementById('rename-model-new');
  if (renameModelInput) {
    renameModelInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') renameModel();
    });
  }

  const editModelImageSaveBtn = document.querySelector('#edit-model-image-modal .save-btn');
  if (editModelImageSaveBtn) {
    editModelImageSaveBtn.onclick = () => saveModelImage();
  }

  const editModelImageFile = document.getElementById('edit-model-image-file');
  if (editModelImageFile) {
    editModelImageFile.addEventListener('change', (e) => {
      const preview = document.getElementById('edit-model-image-preview');
      if (e.target.files && e.target.files[0]) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          preview.innerHTML = `<img src="${ev.target.result}" style="max-width: 200px; max-height: 150px; border-radius: 8px; border: 1px solid #ddd;" alt="Preview">`;
        };
        reader.readAsDataURL(e.target.files[0]);
      }
    });
  }

  document.querySelectorAll('.modal-close, .cancel-btn').forEach(btn => {
    btn.onclick = (e) => {
      const modal = e.target.closest('.modal');
      if (modal) hideModal(modal.id);
    };
  });

  const modalOverlay = document.getElementById('modal-overlay');
  if (modalOverlay) {
    modalOverlay.onclick = () => hideAllModals();
  }
}

function showModal(modalId) {
  const overlay = document.getElementById('modal-overlay');
  const modal = document.getElementById(modalId);
  if (overlay) overlay.style.display = 'block';
  if (modal) modal.style.display = 'block';
}

function hideModal(modalId) {
  const overlay = document.getElementById('modal-overlay');
  const modal = document.getElementById(modalId);
  if (overlay) overlay.style.display = 'none';
  if (modal) modal.style.display = 'none';
}

function hideAllModals() {
  const overlay = document.getElementById('modal-overlay');
  if (overlay) overlay.style.display = 'none';
  document.querySelectorAll('.modal').forEach(modal => {
    modal.style.display = 'none';
  });
}

function showDeleteModal(title, message, callback) {
  const deleteTitle = document.getElementById('delete-title');
  const deleteMessage = document.getElementById('delete-message');

  if (deleteTitle) deleteTitle.textContent = title;
  if (deleteMessage) deleteMessage.innerHTML = message;

  deleteCallback = callback;

  const deleteBtn = document.querySelector('#delete-modal .delete-confirm-btn');
  if (deleteBtn) {
    deleteBtn.onclick = () => {
      if (deleteCallback) deleteCallback();
      hideModal('delete-modal');
    };
  }

  showModal('delete-modal');
}

// ========== SAVE INDICATOR ==========

function showSaveIndicator(message) {
  const indicator = document.getElementById('save-indicator');
  if (!indicator) return;

  indicator.innerHTML = `<i class="fas fa-check"></i> ${message}`;
  indicator.classList.add('show');

  setTimeout(() => {
    indicator.classList.remove('show');
  }, 3000);
}

// ========== EVENT LISTENERS ==========

const backToBuildersBtn = document.getElementById('back-to-builders');
if (backToBuildersBtn) {
  backToBuildersBtn.onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    showBuilders();
  };
}

const backToModelsBtn = document.getElementById('back-to-models');
if (backToModelsBtn) {
  backToModelsBtn.onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    showModels(currentBuilder);
  };
}

const mobileToggleBtn = document.getElementById('mobile-toggle');
if (mobileToggleBtn) {
  mobileToggleBtn.addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });
}

const toggleBtn = document.getElementById('toggle-btn');
if (toggleBtn) {
  toggleBtn.addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
  });
}

document.addEventListener('keydown', function(e) {
  if (document.getElementById('detail-page').style.display !== 'block') return;

  if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
    e.preventDefault();
    addNewSpecification(currentBuilder, currentModel);
  }

  if (e.key === 'Escape') {
    const activeElement = document.activeElement;
    if (activeElement.classList.contains('category-input') ||
        activeElement.classList.contains('value-input')) {
      activeElement.blur();
    }
  }
});

window.addEventListener('popstate', function(event) {
  if (event.state) {
    switch(event.state.page) {
      case 'builders':
        showBuilders();
        break;
      case 'models':
        if (event.state.builder) showModels(event.state.builder);
        else showBuilders();
        break;
      case 'detail':
        if (event.state.builder && event.state.model) showDetail(event.state.builder, event.state.model);
        else if (event.state.builder) showModels(event.state.builder);
        else showBuilders();
        break;
      default:
        showBuilders();
    }
  } else {
    showBuilders();
  }
});

document.addEventListener('DOMContentLoaded', async function() {
  const reloadDbBtn = document.getElementById('reload-db-btn');
  if (reloadDbBtn) reloadDbBtn.addEventListener('click', forceReloadDatabase);

  const resetAllBtn = document.getElementById('reset-all-btn');
  if (resetAllBtn) resetAllBtn.addEventListener('click', resetAllToDefault);

  const exportDbBtn = document.getElementById('export-db-btn');
  if (exportDbBtn) exportDbBtn.addEventListener('click', exportDatabase);

  const savedHash = window.location.hash;
  const hasDeepLink = savedHash && savedHash !== '' && savedHash !== '#' && savedHash !== '#builders';

  await loadDatabase(hasDeepLink);

  if (hasDeepLink) {
    const parts = savedHash.slice(1).split('/');
    let navigated = false;

    if (parts.length === 2) {
      const builder = decodeURIComponent(parts[0]);
      const model = decodeURIComponent(parts[1]);

      if (database[builder] && database[builder].models &&
          database[builder].models.includes(model)) {
        showDetail(builder, model);
        navigated = true;
      } else if (database[builder]) {
        showModels(builder);
        navigated = true;
      }
    } else if (parts.length === 1) {
      const builder = decodeURIComponent(parts[0]);
      if (database[builder]) {
        showModels(builder);
        navigated = true;
      }
    }

    if (!navigated) {
      showBuilders();
    }
  }
});
