'use strict';

// ===== STATE =====
const state = {
  images: [],
  currentIndex: 0,
  playing: false,
  timer: null,
  query: '',
  page: 1,
  totalResults: 0,
  speed: 3000,
  loading: false,
};

// ===== DOM =====
const $id = id => document.getElementById(id);
const searchInput = $id('searchInput');
const searchBtn = $id('searchBtn');
const mainImg = $id('mainImg');
const imgCounter = $id('imgCounter');
const imgTitle = $id('imgTitle');
const thumbnails = $id('thumbnails');
const playBtn = $id('playBtn');
const playLabel = $id('playLabel');
const playIcon = $id('playIcon');
const prevBtn = $id('prevBtn');
const nextBtn = $id('nextBtn');
const fullscreenBtn = $id('fullscreenBtn');
const speedSlider = $id('speedSlider');
const speedVal = $id('speedVal');
const progressBar = $id('progressBar');
const loadMoreBtn = $id('loadMoreBtn');
const slideshow = $id('slideshow');
const emptyState = $id('emptyState');
const spinner = $id('spinner');
const settingsBtn = $id('settingsBtn');
const settingsModal = $id('settingsModal');
const closeSettings = $id('closeSettings');
const saveSettings = $id('saveSettings');
const clearSettings = $id('clearSettings');
const apiKeyInput = $id('apiKeyInput');
const cseIdInput = $id('cseIdInput');
const toast = $id('toast');
const imageWrap = $id('imageWrap');

// ===== STORAGE =====
const getApiKey = () => localStorage.getItem('g_api_key') || '';
const getCseId = () => localStorage.getItem('g_cse_id') || '';

function loadSettingsToModal() {
  apiKeyInput.value = getApiKey();
  cseIdInput.value = getCseId();
}

// ===== TOAST =====
let toastTimer;
function showToast(msg, duration = 3500) {
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), duration);
}

// ===== SETTINGS MODAL =====
settingsBtn.addEventListener('click', () => {
  loadSettingsToModal();
  settingsModal.classList.remove('hidden');
});

closeSettings.addEventListener('click', () => settingsModal.classList.add('hidden'));

settingsModal.addEventListener('click', e => {
  if (e.target === settingsModal) settingsModal.classList.add('hidden');
});

saveSettings.addEventListener('click', () => {
  const key = apiKeyInput.value.trim();
  const cse = cseIdInput.value.trim();
  if (!key || !cse) {
    showToast('APIキーとCSE IDを両方入力してください');
    return;
  }
  localStorage.setItem('g_api_key', key);
  localStorage.setItem('g_cse_id', cse);
  settingsModal.classList.add('hidden');
  showToast('設定を保存しました');
});

clearSettings.addEventListener('click', () => {
  if (!confirm('API設定をクリアしますか？')) return;
  localStorage.removeItem('g_api_key');
  localStorage.removeItem('g_cse_id');
  apiKeyInput.value = '';
  cseIdInput.value = '';
  showToast('設定をクリアしました');
});

// Password visibility toggle
document.querySelectorAll('.toggle-vis').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target);
    target.type = target.type === 'password' ? 'text' : 'password';
  });
});

// ===== SEARCH =====
async function search(reset = true) {
  const q = searchInput.value.trim();
  if (!q || state.loading) return;

  const apiKey = getApiKey();
  const cseId = getCseId();

  if (!apiKey || !cseId) {
    loadSettingsToModal();
    settingsModal.classList.remove('hidden');
    showToast('まずAPI設定を入力してください');
    return;
  }

  if (reset) {
    stopSlideshow();
    state.images = [];
    state.page = 1;
    state.query = q;
    state.currentIndex = 0;
  }

  state.loading = true;
  searchBtn.textContent = '検索中...';
  searchBtn.disabled = true;

  try {
    const start = (state.page - 1) * 10 + 1;
    const url = `/api/search?q=${encodeURIComponent(q)}&start=${start}`;
    const res = await fetch(url, {
      headers: {
        'x-api-key': apiKey,
        'x-cse-id': cseId,
      },
    });

    const data = await res.json();

    if (!res.ok) {
      const msg = data?.error?.message || data?.error || 'エラーが発生しました';
      showToast('エラー: ' + msg);
      return;
    }

    const items = (data.items || []).map(item => ({
      url: item.link,
      thumb: item.image?.thumbnailLink || item.link,
      title: item.title || '',
      source: item.displayLink || '',
    }));

    state.totalResults = parseInt(data.searchInformation?.totalResults || '0', 10);
    state.images = [...state.images, ...items];

    if (state.images.length === 0) {
      showToast('検索結果が見つかりませんでした');
      return;
    }

    renderSlideshow(reset);
    updateLoadMore();

  } catch (e) {
    showToast('通信エラー: ' + e.message);
  } finally {
    state.loading = false;
    searchBtn.textContent = '検索';
    searchBtn.disabled = false;
  }
}

function updateLoadMore() {
  const canLoadMore = state.images.length < state.totalResults && state.images.length < 90;
  if (canLoadMore) {
    const remaining = Math.min(state.totalResults - state.images.length, 10);
    loadMoreBtn.textContent = `続きを読み込む (+${remaining}枚)`;
    loadMoreBtn.classList.remove('hidden');
  } else {
    loadMoreBtn.classList.add('hidden');
  }
}

// ===== RENDER =====
function renderSlideshow(reset = true) {
  emptyState.classList.add('hidden');
  slideshow.classList.remove('hidden');
  if (reset) showImage(0);
  renderThumbnails();
}

function showImage(index) {
  if (!state.images[index]) return;
  state.currentIndex = index;
  const img = state.images[index];

  mainImg.classList.remove('loaded');
  spinner.classList.remove('hidden');

  const loader = new Image();

  const onLoad = () => {
    mainImg.src = loader.src;
    mainImg.alt = img.title;
    mainImg.classList.add('loaded');
    spinner.classList.add('hidden');
  };

  loader.onload = onLoad;
  loader.onerror = () => {
    // fallback to thumbnail
    if (loader.src !== img.thumb) {
      loader.src = img.thumb;
    } else {
      spinner.classList.add('hidden');
      mainImg.classList.add('loaded');
    }
  };
  loader.src = img.url;

  imgCounter.textContent = `${index + 1} / ${state.images.length}`;
  imgTitle.textContent = img.title;

  // Sync thumbnails
  const thumbEls = thumbnails.querySelectorAll('.thumb');
  thumbEls.forEach((t, i) => t.classList.toggle('active', i === index));
  if (thumbEls[index]) {
    thumbEls[index].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
}

function renderThumbnails() {
  const fragment = document.createDocumentFragment();
  state.images.forEach((img, i) => {
    const div = document.createElement('div');
    div.className = 'thumb' + (i === state.currentIndex ? ' active' : '');
    const image = document.createElement('img');
    image.src = img.thumb;
    image.alt = img.title;
    image.loading = 'lazy';
    div.appendChild(image);
    div.addEventListener('click', () => {
      showImage(i);
      if (state.playing) restartProgress();
    });
    fragment.appendChild(div);
  });
  thumbnails.innerHTML = '';
  thumbnails.appendChild(fragment);
}

// ===== NAVIGATION =====
function goNext() {
  showImage((state.currentIndex + 1) % state.images.length);
}

function goPrev() {
  showImage((state.currentIndex - 1 + state.images.length) % state.images.length);
}

prevBtn.addEventListener('click', () => {
  goPrev();
  if (state.playing) restartTimer();
});

nextBtn.addEventListener('click', () => {
  goNext();
  if (state.playing) restartTimer();
});

// ===== SLIDESHOW CONTROLS =====
function startSlideshow() {
  if (state.images.length === 0) return;
  state.playing = true;
  setPlayingUI(true);
  startProgress();
  state.timer = setInterval(() => {
    goNext();
    restartProgress();
  }, state.speed);
}

function stopSlideshow() {
  state.playing = false;
  setPlayingUI(false);
  clearInterval(state.timer);
  state.timer = null;
  resetProgress();
}

function restartTimer() {
  clearInterval(state.timer);
  restartProgress();
  state.timer = setInterval(() => {
    goNext();
    restartProgress();
  }, state.speed);
}

function setPlayingUI(playing) {
  playBtn.classList.toggle('playing', playing);
  playLabel.textContent = playing ? '一時停止' : '再生';
  playIcon.innerHTML = playing
    ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'
    : '<polygon points="5 3 19 12 5 21 5 3"/>';
}

// ===== PROGRESS BAR =====
function startProgress() {
  progressBar.style.transition = 'none';
  progressBar.style.width = '0%';
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      progressBar.style.transition = `width ${state.speed}ms linear`;
      progressBar.style.width = '100%';
    });
  });
}

function restartProgress() {
  progressBar.style.transition = 'none';
  progressBar.style.width = '0%';
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      progressBar.style.transition = `width ${state.speed}ms linear`;
      progressBar.style.width = '100%';
    });
  });
}

function resetProgress() {
  progressBar.style.transition = 'none';
  progressBar.style.width = '0%';
}

playBtn.addEventListener('click', () => {
  if (state.images.length === 0) return;
  if (state.playing) stopSlideshow();
  else startSlideshow();
});

// ===== SPEED =====
speedSlider.addEventListener('input', () => {
  const s = parseInt(speedSlider.value, 10);
  state.speed = s * 1000;
  speedVal.textContent = `${s}秒`;
  if (state.playing) {
    clearInterval(state.timer);
    restartProgress();
    state.timer = setInterval(() => {
      goNext();
      restartProgress();
    }, state.speed);
  }
});

// ===== LOAD MORE =====
loadMoreBtn.addEventListener('click', () => {
  state.page++;
  search(false);
});

// ===== SEARCH EVENTS =====
searchBtn.addEventListener('click', () => search());
searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') search(); });

// ===== FULLSCREEN =====
fullscreenBtn.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    imageWrap.requestFullscreen().catch(e => showToast('フルスクリーン非対応: ' + e.message));
  } else {
    document.exitFullscreen();
  }
});

document.addEventListener('fullscreenchange', () => {
  const isFs = !!document.fullscreenElement;
  fullscreenBtn.title = isFs ? 'フルスクリーン終了 (Esc)' : 'フルスクリーン (F)';
});

// ===== KEYBOARD =====
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  switch (e.key) {
    case 'ArrowRight':
    case 'ArrowDown':
      e.preventDefault();
      goNext();
      if (state.playing) restartTimer();
      break;
    case 'ArrowLeft':
    case 'ArrowUp':
      e.preventDefault();
      goPrev();
      if (state.playing) restartTimer();
      break;
    case ' ':
      e.preventDefault();
      if (state.images.length > 0) {
        if (state.playing) stopSlideshow(); else startSlideshow();
      }
      break;
    case 'f':
    case 'F':
      fullscreenBtn.click();
      break;
    case 'Escape':
      settingsModal.classList.add('hidden');
      break;
  }
});

// ===== TOUCH / SWIPE =====
let touchStartX = 0;
let touchStartY = 0;

imageWrap.addEventListener('touchstart', e => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });

imageWrap.addEventListener('touchend', e => {
  const dx = touchStartX - e.changedTouches[0].clientX;
  const dy = touchStartY - e.changedTouches[0].clientY;
  if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
    if (dx > 0) goNext(); else goPrev();
    if (state.playing) restartTimer();
  }
}, { passive: true });

// ===== INIT =====
// Show settings modal automatically if keys not set
if (!getApiKey() || !getCseId()) {
  loadSettingsToModal();
  settingsModal.classList.remove('hidden');
}
