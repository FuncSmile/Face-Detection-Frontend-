import './style.css';
import { api, buildMediaUrl, getApiConfig, setApiConfig } from './api/client.js';
import { attachFormValidation, installDialogLightDismissFallback } from './utils/formValidation.js';

const state = {
  cameras: [],
  activeCameraId: null,
  sourceFilter: 'all', // 'all' | 'rtsp' | 'webcam'
  logs: [],
  selectedLogId: null,
  pinnedSelection: false,
  stats: null,
  health: null,
  userCache: new Map(),
  currentModalMode: null,
  streamPausedLocally: false,
  lastStreamUrl: '',
};

// DOM Elements
const el = {
  btnSourceRtsp: document.getElementById('btn-source-rtsp'),
  btnSourceWebcam: document.getElementById('btn-source-webcam'),
  cameraSelect: document.getElementById('camera-select'),
  liveStatusBadge: document.getElementById('live-status-badge'),
  liveStatusDot: document.getElementById('live-status-dot'),
  liveStatusText: document.getElementById('live-status-text'),

  videoStage: document.getElementById('video-stage'),
  liveStreamImg: document.getElementById('live-stream-img'),
  streamPlaceholder: document.getElementById('stream-placeholder'),
  streamPlaceholderIcon: document.getElementById('stream-placeholder-icon'),
  streamPlaceholderTitle: document.getElementById('stream-placeholder-title'),
  streamPlaceholderDesc: document.getElementById('stream-placeholder-desc'),
  btnEmptyAddDevice: document.getElementById('btn-empty-add-device'),
  streamLabelTop: document.getElementById('stream-label-top'),
  liveClock: document.getElementById('live-clock'),
  bottomStatusDot: document.getElementById('bottom-status-dot'),
  streamUrlDisplay: document.getElementById('stream-url-display'),

  btnToggleStream: document.getElementById('btn-toggle-stream'),
  iconToggleStream: document.getElementById('icon-toggle-stream'),
  btnSnapshot: document.getElementById('btn-snapshot'),
  btnRestartStream: document.getElementById('btn-restart-stream'),
  btnFullscreen: document.getElementById('btn-fullscreen'),

  telemetryFps: document.getElementById('telemetry-fps'),
  telemetryAiStatus: document.getElementById('telemetry-ai-status'),
  telemetryTotalDetections: document.getElementById('telemetry-total-detections'),
  telemetryKnownBreakdown: document.getElementById('telemetry-known-breakdown'),
  telemetryFaces: document.getElementById('telemetry-faces'),
  telemetryUsersCached: document.getElementById('telemetry-users-cached'),

  logsCountBadge: document.getElementById('logs-count-badge'),
  logsCountText: document.getElementById('logs-count-text'),
  personAvatar: document.getElementById('person-avatar'),
  personAvatarFallback: document.getElementById('person-avatar-fallback'),
  personName: document.getElementById('person-name'),
  personRole: document.getElementById('person-role'),
  personStatusBadge: document.getElementById('person-status-badge'),
  personStatusText: document.getElementById('person-status-text'),
  personConfidence: document.getElementById('person-confidence'),
  personConfidenceBar: document.getElementById('person-confidence-bar'),
  personId: document.getElementById('person-id'),
  personDept: document.getElementById('person-dept'),
  personCam: document.getElementById('person-cam'),
  personTime: document.getElementById('person-time'),
  detectionHistoryList: document.getElementById('detection-history-list'),

  menuManagement: document.getElementById('menu-management'),
  menuOpenUser: document.getElementById('menu-open-user'),
  menuOpenDevice: document.getElementById('menu-open-device'),
  menuOpenSettings: document.getElementById('menu-open-settings'),

  modal: document.getElementById('management-modal'),
  modalTitle: document.getElementById('modal-title'),
  modalBody: document.getElementById('modal-body'),
  modalCloseX: document.getElementById('modal-close-x'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
};

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatClock(date = new Date()) {
  const day = String(date.getDate()).padStart(2, '0');
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const time = date.toLocaleTimeString('id-ID', { hour12: false });
  return `${day} ${month} ${year} • ${time} WIB`;
}

function formatTimeOnly(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return `${date.toLocaleTimeString('id-ID', { hour12: false })} WIB`;
}

function getActiveCamera() {
  return state.cameras.find((cam) => cam.id === state.activeCameraId) || null;
}

function updateSourceButtons() {
  const activeClass =
    'px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary transition-colors duration-state-change ease-state-change cursor-pointer font-label text-label-md';
  const inactiveClass =
    'px-gutter-sm py-gutter-xs rounded-sm bg-transparent text-light-on-surface-variant hover:bg-light-surface-container-high transition-colors duration-state-change ease-state-change cursor-pointer font-label text-label-md';

  const activeCam = getActiveCamera();
  const isWebcam = activeCam ? activeCam.source_type === 'webcam' : state.sourceFilter === 'webcam';
  const isRtsp = activeCam ? activeCam.source_type !== 'webcam' : state.sourceFilter === 'rtsp';

  el.btnSourceRtsp.className = isRtsp ? activeClass : inactiveClass;
  el.btnSourceWebcam.className = isWebcam ? activeClass : inactiveClass;
}

function renderCameraSelect() {
  if (!state.cameras.length) {
    el.cameraSelect.innerHTML = '<option value="">Belum ada kamera</option>';
    el.cameraSelect.disabled = true;
    return;
  }

  el.cameraSelect.disabled = false;
  el.cameraSelect.innerHTML = state.cameras
    .map((cam) => {
      const selected = cam.id === state.activeCameraId ? 'selected' : '';
      const statusLabel = cam.status === 'online' ? '●' : '○';
      return `<option value="${cam.id}" ${selected}>${statusLabel} ${escapeHtml(cam.location_name)} (${escapeHtml(cam.brand)})</option>`;
    })
    .join('');
}

function renderVideoStage() {
  const cam = getActiveCamera();
  updateSourceButtons();
  renderCameraSelect();

  if (!cam) {
    el.liveStatusBadge.className =
      'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-high text-light-on-surface-variant';
    el.liveStatusDot.className = 'w-2 h-2 rounded-full bg-light-outline';
    el.liveStatusText.textContent = 'OFFLINE • 0 KAMERA';

    el.streamLabelTop.textContent = 'TIDAK ADA KAMERA';
    el.streamUrlDisplay.textContent = 'Belum ada perangkat kamera terdaftar';
    el.bottomStatusDot.className = 'w-2.5 h-2.5 rounded-full bg-light-outline shrink-0';

    el.liveStreamImg.classList.add('hidden');
    el.liveStreamImg.removeAttribute('src');
    state.lastStreamUrl = '';

    el.streamPlaceholder.classList.remove('hidden');
    el.streamPlaceholderIcon.textContent = 'videocam_off';
    el.streamPlaceholderTitle.textContent = 'Belum Ada Kamera Terhubung';
    el.streamPlaceholderDesc.textContent =
      'Tambahkan Webcam Lokal atau CCTV RTSP melalui menu pojok kanan bawah untuk memulai pemantauan.';
    el.btnEmptyAddDevice.classList.remove('hidden');

    el.btnToggleStream.disabled = true;
    el.btnSnapshot.disabled = true;
    el.btnRestartStream.disabled = true;

    el.telemetryFps.textContent = '0.0 FPS';
    el.telemetryAiStatus.textContent = 'AI: idle';
    el.telemetryFaces.textContent = '0 Wajah Aktif';
    return;
  }

  el.btnEmptyAddDevice.classList.add('hidden');
  el.btnToggleStream.disabled = false;
  el.btnSnapshot.disabled = !cam.is_active || cam.status !== 'online';
  el.btnRestartStream.disabled = !cam.is_active;

  el.iconToggleStream.textContent = cam.is_active ? 'pause' : 'play_arrow';
  el.streamLabelTop.textContent = `${cam.location_name.toUpperCase()} • ${cam.brand}`;
  el.streamUrlDisplay.textContent = `${cam.is_active ? 'VIDEO LIVE' : 'NONAKTIF'} • ${cam.display_url}`;

  // Status badge & bottom dot
  if (cam.status === 'online' && cam.is_active) {
    el.liveStatusBadge.className =
      'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container';
    el.liveStatusDot.className = 'w-2 h-2 rounded-full bg-success';
    el.liveStatusText.textContent = `LIVE • ${cam.fps.toFixed(1)} FPS`;
    el.bottomStatusDot.className = 'w-2.5 h-2.5 rounded-full bg-success shrink-0';
  } else if (cam.status === 'reconnecting' || cam.status === 'starting') {
    el.liveStatusBadge.className =
      'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container';
    el.liveStatusDot.className = 'w-2 h-2 rounded-full bg-warning';
    el.liveStatusText.textContent = `${cam.status.toUpperCase()}...`;
    el.bottomStatusDot.className = 'w-2.5 h-2.5 rounded-full bg-warning shrink-0';
  } else {
    el.liveStatusBadge.className =
      'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container';
    el.liveStatusDot.className = 'w-2 h-2 rounded-full bg-light-error';
    el.liveStatusText.textContent = cam.is_active ? cam.status.toUpperCase() : 'DIJEDA';
    el.bottomStatusDot.className = 'w-2.5 h-2.5 rounded-full bg-light-error shrink-0';
  }

  // Telemetry
  el.telemetryFps.textContent = `${cam.fps.toFixed(1)} FPS`;
  el.telemetryAiStatus.textContent = `AI: ${cam.ai_status || 'idle'}${cam.ai_error ? ` (${cam.ai_error})` : ''}`;
  el.telemetryFaces.textContent = `${cam.detected_faces || 0} Wajah Aktif`;

  // MJPEG Stream Image
  const canStream = cam.is_active && cam.status === 'online' && !state.streamPausedLocally;
  if (canStream) {
    const streamUrl = buildMediaUrl(cam.stream_url);
    if (state.lastStreamUrl !== streamUrl) {
      state.lastStreamUrl = streamUrl;
      el.liveStreamImg.src = streamUrl;
    }
    el.liveStreamImg.classList.remove('hidden');
    el.streamPlaceholder.classList.add('hidden');
  } else {
    if (state.lastStreamUrl) {
      el.liveStreamImg.removeAttribute('src');
      state.lastStreamUrl = '';
    }
    el.liveStreamImg.classList.add('hidden');
    el.streamPlaceholder.classList.remove('hidden');
    el.streamPlaceholderIcon.textContent = cam.is_active ? 'sync' : 'pause_circle';
    el.streamPlaceholderTitle.textContent = cam.is_active
      ? `Kamera ${cam.status === 'error' ? 'Gagal Terhubung' : 'Sedang Menghubungkan...'}`
      : 'Kamera Dijeda';
    el.streamPlaceholderDesc.textContent =
      cam.last_error ||
      (cam.is_active
        ? 'Menunggu frame pertama dari worker kamera.'
        : 'Klik tombol Putar di bilah bawah untuk mengaktifkan kembali pemrosesan AI.');
  }
}

function renderTelemetryStats() {
  if (state.stats) {
    el.telemetryTotalDetections.textContent = String(state.stats.total_detections ?? 0);
    el.telemetryKnownBreakdown.textContent = `${state.stats.known_detections ?? 0} dikenal • ${state.stats.unknown_detections ?? 0} asing`;
  }
  if (state.health) {
    el.telemetryUsersCached.textContent = `${state.health.users_cached ?? 0} user terdaftar`;
  }
}

async function fetchUserCached(userId) {
  if (!userId) return null;
  if (state.userCache.has(userId)) {
    return state.userCache.get(userId);
  }
  try {
    const user = await api.getUser(userId);
    state.userCache.set(userId, user);
    return user;
  } catch {
    return null;
  }
}

async function renderActivePersonCard() {
  const log = state.logs.find((item) => item.id === state.selectedLogId) || state.logs[0] || null;
  if (!log) {
    el.personName.textContent = 'Belum Ada Deteksi';
    el.personRole.textContent = 'Menunggu wajah terdeteksi...';
    el.personStatusBadge.className =
      'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-high text-light-on-surface-variant shrink-0';
    el.personStatusText.textContent = 'Menunggu';
    el.personConfidence.textContent = '0.0%';
    el.personConfidenceBar.style.width = '0%';
    el.personId.textContent = '—';
    el.personDept.textContent = '—';
    el.personCam.textContent = '—';
    el.personTime.textContent = '—';
    el.personAvatar.classList.add('hidden');
    el.personAvatarFallback.classList.remove('hidden');
    return;
  }

  const user = log.user_id ? await fetchUserCached(log.user_id) : null;
  const pct = Math.max(0, Math.min(100, (log.confidence_score || 0) * 100));

  el.personName.textContent = log.user_name || 'Orang Tidak Dikenal';
  el.personRole.textContent = user?.role_or_status || (log.is_known ? 'Pengguna Terdaftar' : 'Tidak Terdaftar');
  el.personConfidence.textContent = `${pct.toFixed(1)}%`;
  el.personConfidenceBar.style.width = `${pct.toFixed(1)}%`;
  el.personId.textContent = log.user_id ? `USR-${String(log.user_id).padStart(4, '0')}` : 'UNKNOWN';
  el.personDept.textContent = user?.status_tag || (log.is_known ? 'REGISTERED' : 'GUEST');
  el.personCam.textContent = log.camera_location || `CAM-${log.camera_id}`;
  el.personTime.textContent = formatTimeOnly(log.detected_at);

  // Badge style based on event_type
  if (log.event_type === 'BLACKLIST_ALERT') {
    el.personStatusBadge.className =
      'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container shrink-0';
    el.personStatusText.textContent = 'Blacklist Alert';
  } else if (log.event_type === 'UNKNOWN_ALERT' || !log.is_known) {
    el.personStatusBadge.className =
      'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container shrink-0';
    el.personStatusText.textContent = 'Tidak Dikenal';
  } else {
    el.personStatusBadge.className =
      'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container shrink-0';
    el.personStatusText.textContent = 'Terverifikasi';
  }

  // Avatar: prefer snapshot_url, fallback to first enrollment photo
  const avatarPath = log.snapshot_url || user?.embeddings?.[0]?.image_url || '';
  if (avatarPath) {
    el.personAvatar.src = buildMediaUrl(avatarPath);
    el.personAvatar.alt = `Foto ${el.personName.textContent}`;
    el.personAvatar.classList.remove('hidden');
    el.personAvatarFallback.classList.add('hidden');
  } else {
    el.personAvatar.classList.add('hidden');
    el.personAvatarFallback.classList.remove('hidden');
  }
}

function renderDetectionHistory() {
  el.logsCountText.textContent = String(state.logs.length);

  if (!state.logs.length) {
    el.detectionHistoryList.innerHTML =
      '<p class="font-body text-body-sm text-light-on-surface-variant py-gutter-md text-center">Belum ada riwayat deteksi.</p>';
    return;
  }

  el.detectionHistoryList.innerHTML = state.logs
    .map((log) => {
      const isSelected = log.id === state.selectedLogId;
      const pct = ((log.confidence_score || 0) * 100).toFixed(1);
      const name = log.user_name || 'Tidak Dikenal';
      const thumb = log.snapshot_url ? buildMediaUrl(log.snapshot_url) : '';
      const ringClass = isSelected
        ? 'border-light-primary bg-light-surface-container'
        : 'border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-high';

      return `
        <button type="button" data-log-id="${log.id}"
          class="history-item-btn w-full text-left border ${ringClass} rounded-md p-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change cursor-pointer flex items-center justify-between gap-gutter-sm">
          <div class="flex items-center gap-gutter-sm min-w-0">
            <div class="w-10 h-10 rounded-full overflow-hidden border border-light-outline-variant bg-light-surface-container flex items-center justify-center shrink-0">
              ${
                thumb
                  ? `<img src="${escapeHtml(thumb)}" alt="${escapeHtml(name)}" class="w-full h-full object-cover">`
                  : `<span class="material-symbols-outlined text-title-md text-light-on-surface-variant" aria-hidden="true">${log.is_known ? 'person' : 'person_alert'}</span>`
              }
            </div>
            <div class="min-w-0">
              <p class="font-title text-title-md text-light-on-surface truncate">${escapeHtml(name)}</p>
              <p class="font-mono text-mono-sm text-light-on-surface-variant tabular-nums truncate">
                ${escapeHtml(formatTimeOnly(log.detected_at))} • ${pct}%
              </p>
            </div>
          </div>
          <span class="material-symbols-outlined text-title-md text-light-outline shrink-0" aria-hidden="true">chevron_right</span>
        </button>
      `;
    })
    .join('');

  el.detectionHistoryList.querySelectorAll('.history-item-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedLogId = Number(btn.dataset.logId);
      state.pinnedSelection = true;
      renderDetectionHistory();
      renderActivePersonCard();
    });
  });
}

async function refreshDashboardData() {
  try {
    const [healthRes, camerasRes, logsRes, statsRes] = await Promise.all([
      api.getHealth().catch(() => null),
      api.listCameras(),
      api.listLogs({ limit: 15 }),
      api.getStats(24).catch(() => null),
    ]);

    state.health = healthRes;
    state.cameras = camerasRes?.items || [];
    state.stats = statsRes;

    // Select active camera if none or deleted
    if (!state.activeCameraId || !state.cameras.some((c) => c.id === state.activeCameraId)) {
      const onlineCam = state.cameras.find((c) => c.status === 'online') || state.cameras[0] || null;
      state.activeCameraId = onlineCam ? onlineCam.id : null;
    }

    const incomingLogs = logsRes?.items || [];
    const latestId = incomingLogs[0]?.id ?? null;
    const prevLatestId = state.logs[0]?.id ?? null;
    state.logs = incomingLogs;

    if (!state.pinnedSelection || !state.selectedLogId) {
      state.selectedLogId = latestId;
    } else if (latestId && latestId !== prevLatestId) {
      // Automatically jump to newly arrived detection
      state.selectedLogId = latestId;
      state.pinnedSelection = false;
    }

    renderVideoStage();
    renderTelemetryStats();
    renderDetectionHistory();
    await renderActivePersonCard();
  } catch (err) {
    el.liveStatusBadge.className =
      'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container';
    el.liveStatusDot.className = 'w-2 h-2 rounded-full bg-light-error';
    el.liveStatusText.textContent = err.status === 401 ? 'API KEY SALAH' : 'API TERPUTUS';
    el.streamPlaceholderTitle.textContent =
      err.status === 401 ? 'Autentikasi API Gagal (401)' : 'Gagal Terhubung ke Backend API';
    el.streamPlaceholderDesc.textContent = err.message;
  }
}

// ---------------------------------------------------------------------------
// Modal Management (User, Device, Settings)
// ---------------------------------------------------------------------------

function closeModal() {
  if (el.modal.open) {
    el.modal.close();
  }
}

async function openModal(mode) {
  state.currentModalMode = mode;
  // Close popover menu if open
  if (el.menuManagement.matches(':popover-open')) {
    el.menuManagement.hidePopover();
  }

  if (mode === 'user') {
    el.modalTitle.textContent = 'Tambah User & Daftar User';
    await renderUserModal();
  } else if (mode === 'device') {
    el.modalTitle.textContent = 'Tambah Device & Daftar Device';
    await renderDeviceModal();
  } else if (mode === 'settings') {
    el.modalTitle.textContent = 'Pengaturan Koneksi API';
    renderSettingsModal();
  }

  if (!el.modal.open) {
    el.modal.showModal();
  }
}

async function renderUserModal() {
  el.modalBody.innerHTML = `
    <form id="form-register-user" class="flex flex-col gap-gutter-sm" novalidate>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
        <div class="flex flex-col gap-1">
          <label for="user-name" class="font-label text-label-md text-light-on-surface">Nama Lengkap *</label>
          <input id="user-name" name="name" type="text" required minlength="1" maxlength="120"
            placeholder="Contoh: Budi Santoso" data-error="user-name-err"
            class="rounded-md border border-light-outline-variant bg-light-surface text-body-md px-gutter-sm py-gutter-xs">
          <div id="user-name-err" class="field-error-msg">Nama lengkap wajib diisi.</div>
        </div>
        <div class="flex flex-col gap-1">
          <label for="user-role" class="font-label text-label-md text-light-on-surface">Departemen / Peran</label>
          <input id="user-role" name="role_or_status" type="text" maxlength="80" value="Umum"
            placeholder="Contoh: Operasional"
            class="rounded-md border border-light-outline-variant bg-light-surface text-body-md px-gutter-sm py-gutter-xs">
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
        <div class="flex flex-col gap-1">
          <label for="user-status-tag" class="font-label text-label-md text-light-on-surface">Status Tag</label>
          <select id="user-status-tag" name="status_tag"
            class="rounded-md border border-light-outline-variant bg-light-surface text-body-md px-gutter-sm py-gutter-xs">
            <option value="REGISTERED">REGISTERED (Terdaftar)</option>
            <option value="VIP">VIP</option>
            <option value="GUEST">GUEST (Tamu)</option>
            <option value="BLACKLIST">BLACKLIST (Peringatan)</option>
          </select>
        </div>
        <div class="flex flex-col gap-1">
          <label for="user-poses" class="font-label text-label-md text-light-on-surface">Label Pose (opsional)</label>
          <input id="user-poses" name="pose_labels" type="text" value="front,left,right"
            placeholder="front,left,right"
            class="rounded-md border border-light-outline-variant bg-light-surface font-mono text-mono-md px-gutter-sm py-gutter-xs">
        </div>
      </div>

      <div class="flex flex-col gap-1">
        <label for="user-files" class="font-label text-label-md text-light-on-surface">
          Foto Wajah (1–6 foto: depan, kiri, kanan) *
        </label>
        <input id="user-files" name="files" type="file" accept="image/jpeg,image/png,image/webp" multiple required
          data-error="user-files-err"
          class="rounded-md border border-light-outline-variant bg-light-surface text-body-sm p-gutter-xs file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:bg-light-primary file:text-light-on-primary file:font-label file:text-label-md cursor-pointer">
        <div id="user-files-err" class="field-error-msg">Pilih minimal 1 dan maksimal 6 foto wajah yang jelas.</div>
        <div id="user-photo-previews" class="flex flex-wrap gap-gutter-xs mt-1"></div>
      </div>

      <div id="user-form-feedback" class="hidden rounded-md p-gutter-sm text-body-sm"></div>

      <div class="flex items-center gap-gutter-sm pt-1">
        <button type="submit" id="btn-submit-user"
          class="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer disabled:opacity-50">
          Simpan User Baru
        </button>
      </div>
    </form>

    <div class="border-t border-light-outline-variant pt-gutter-md flex flex-col gap-gutter-sm">
      <div class="flex items-center justify-between gap-gutter-sm">
        <p id="user-list-heading" class="font-label text-label-md text-light-on-surface-variant">Daftar User Terdaftar</p>
        <input id="user-search-input" type="search" placeholder="Cari nama / peran..."
          class="rounded-md border border-light-outline-variant bg-light-surface text-body-sm px-gutter-sm py-1 w-48">
      </div>
      <div id="modal-user-list" class="flex flex-col gap-gutter-xs max-h-60 overflow-y-auto">
        <p class="font-body text-body-sm text-light-on-surface-variant">Memuat daftar user...</p>
      </div>
    </div>
  `;

  const form = document.getElementById('form-register-user');
  attachFormValidation(form);

  const filesInput = document.getElementById('user-files');
  const previewContainer = document.getElementById('user-photo-previews');
  filesInput.addEventListener('change', () => {
    previewContainer.innerHTML = '';
    const files = Array.from(filesInput.files || []).slice(0, 6);
    for (const file of files) {
      const url = URL.createObjectURL(file);
      const img = document.createElement('img');
      img.src = url;
      img.alt = file.name;
      img.className = 'w-14 h-14 rounded-md object-cover border border-light-outline-variant';
      img.onload = () => URL.revokeObjectURL(url);
      previewContainer.appendChild(img);
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const files = Array.from(filesInput.files || []);
    if (files.length < 1 || files.length > 6) {
      showFormFeedback('user-form-feedback', 'Jumlah foto harus antara 1 sampai 6 file.', true);
      return;
    }

    const submitBtn = document.getElementById('btn-submit-user');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Memproses Wajah...';
    hideFormFeedback('user-form-feedback');

    try {
      const formData = new FormData();
      formData.append('name', document.getElementById('user-name').value.trim());
      formData.append('role_or_status', document.getElementById('user-role').value.trim() || 'Umum');
      formData.append('status_tag', document.getElementById('user-status-tag').value);
      const poses = document.getElementById('user-poses').value.trim();
      if (poses) formData.append('pose_labels', poses);
      for (const f of files) {
        formData.append('files', f);
      }

      const created = await api.registerUser(formData);
      state.userCache.set(created.id, created);
      showFormFeedback(
        'user-form-feedback',
        `Berhasil mendaftarkan ${created.name} (${created.embedding_count} pose wajah).`,
        false
      );
      form.reset();
      previewContainer.innerHTML = '';
      await loadUsersIntoModal();
      refreshDashboardData();
    } catch (err) {
      showFormFeedback('user-form-feedback', err.message, true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Simpan User Baru';
    }
  });

  const searchInput = document.getElementById('user-search-input');
  let searchTimeout = null;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => loadUsersIntoModal(searchInput.value), 250);
  });

  await loadUsersIntoModal();
}

async function loadUsersIntoModal(search = '') {
  const container = document.getElementById('modal-user-list');
  const heading = document.getElementById('user-list-heading');
  if (!container) return;

  try {
    const res = await api.listUsers({ search, limit: 100 });
    const users = res?.items || [];
    if (heading) heading.textContent = `Daftar User Terdaftar (${res?.total ?? users.length})`;

    if (!users.length) {
      container.innerHTML = '<p class="font-body text-body-sm text-light-on-surface-variant">Belum ada user terdaftar.</p>';
      return;
    }

    container.innerHTML = users
      .map(
        (u) => `
      <div class="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low">
        <div class="min-w-0">
          <p class="font-title text-title-md text-light-on-surface truncate">
            ${escapeHtml(u.name)}
            <span class="font-mono text-mono-sm text-light-on-surface-variant">(USR-${String(u.id).padStart(4, '0')})</span>
          </p>
          <p class="font-body text-body-sm text-light-on-surface-variant truncate">
            ${escapeHtml(u.role_or_status)} • ${escapeHtml(u.status_tag)} • ${u.embedding_count} pose
          </p>
        </div>
        <button type="button" data-delete-user="${u.id}"
          class="btn-delete-user px-gutter-sm py-1 rounded border border-light-outline-variant text-light-error hover:bg-light-error-container font-label text-label-sm cursor-pointer shrink-0">
          Hapus
        </button>
      </div>
    `
      )
      .join('');

    container.querySelectorAll('.btn-delete-user').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const uid = Number(btn.dataset.deleteUser);
        btn.disabled = true;
        btn.textContent = '...';
        try {
          await api.deleteUser(uid);
          state.userCache.delete(uid);
          await loadUsersIntoModal(document.getElementById('user-search-input')?.value || '');
          refreshDashboardData();
        } catch (err) {
          showFormFeedback('user-form-feedback', err.message, true);
          btn.disabled = false;
          btn.textContent = 'Hapus';
        }
      });
    });
  } catch (err) {
    container.innerHTML = `<p class="font-body text-body-sm text-light-error">${escapeHtml(err.message)}</p>`;
  }
}

async function renderDeviceModal() {
  el.modalBody.innerHTML = `
    <form id="form-register-device" class="flex flex-col gap-gutter-sm" novalidate>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
        <div class="flex flex-col gap-1">
          <label for="dev-location" class="font-label text-label-md text-light-on-surface">Nama Perangkat / Lokasi *</label>
          <input id="dev-location" name="location_name" type="text" required minlength="1" maxlength="120"
            placeholder="Contoh: CAM-01 Lobby Utama" data-error="dev-location-err"
            class="rounded-md border border-light-outline-variant bg-light-surface text-body-md px-gutter-sm py-gutter-xs">
          <div id="dev-location-err" class="field-error-msg">Nama lokasi perangkat wajib diisi.</div>
        </div>
        <div class="flex flex-col gap-1">
          <label for="dev-brand" class="font-label text-label-md text-light-on-surface">Tipe / Merek Kamera</label>
          <select id="dev-brand" name="brand"
            class="rounded-md border border-light-outline-variant bg-light-surface text-body-md px-gutter-sm py-gutter-xs">
            <option value="WEBCAM">WEBCAM (Webcam Lokal Laptop/USB)</option>
            <option value="CUSTOM">CUSTOM (URL RTSP Lengkap)</option>
            <option value="HTTP">HTTP (Stream HTTP/MJPEG)</option>
            <option value="IMOU">IMOU CCTV</option>
            <option value="TAPO">TP-Link Tapo CCTV</option>
            <option value="HIKVISION">Hikvision CCTV</option>
            <option value="DAHUA">Dahua CCTV</option>
            <option value="IP_WEBCAM">IP Webcam (HP Android)</option>
            <option value="DROIDCAM">DroidCam (HP)</option>
          </select>
        </div>
      </div>

      <!-- Dynamic connection fields -->
      <div id="dev-fields-webcam" class="flex flex-col gap-1">
        <label for="dev-index" class="font-label text-label-md text-light-on-surface">Device Index Webcam</label>
        <input id="dev-index" type="number" min="0" max="32" value="0"
          class="rounded-md border border-light-outline-variant bg-light-surface font-mono text-mono-md px-gutter-sm py-gutter-xs">
      </div>

      <div id="dev-fields-custom" class="hidden flex-col gap-1">
        <label for="dev-custom-url" class="font-label text-label-md text-light-on-surface">URL RTSP / HTTP *</label>
        <input id="dev-custom-url" type="text" placeholder="rtsp://user:pass@192.168.1.40:554/stream1"
          class="rounded-md border border-light-outline-variant bg-light-surface font-mono text-mono-md px-gutter-sm py-gutter-xs">
      </div>

      <div id="dev-fields-ip" class="hidden grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
        <div class="flex flex-col gap-1">
          <label for="dev-ip" class="font-label text-label-md text-light-on-surface">IP Address *</label>
          <input id="dev-ip" type="text" placeholder="192.168.1.50"
            class="rounded-md border border-light-outline-variant bg-light-surface font-mono text-mono-md px-gutter-sm py-gutter-xs">
        </div>
        <div class="flex flex-col gap-1">
          <label for="dev-port" class="font-label text-label-md text-light-on-surface">Port (opsional)</label>
          <input id="dev-port" type="number" min="1" max="65535" placeholder="554 / 8080"
            class="rounded-md border border-light-outline-variant bg-light-surface font-mono text-mono-md px-gutter-sm py-gutter-xs">
        </div>
        <div class="flex flex-col gap-1">
          <label for="dev-username" class="font-label text-label-md text-light-on-surface">Username</label>
          <input id="dev-username" type="text" placeholder="admin"
            class="rounded-md border border-light-outline-variant bg-light-surface text-body-md px-gutter-sm py-gutter-xs">
        </div>
        <div class="flex flex-col gap-1">
          <label for="dev-password" class="font-label text-label-md text-light-on-surface">Password</label>
          <input id="dev-password" type="password" placeholder="••••••"
            class="rounded-md border border-light-outline-variant bg-light-surface text-body-md px-gutter-sm py-gutter-xs">
        </div>
      </div>

      <div id="dev-test-preview" class="hidden rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-sm flex-col gap-gutter-xs">
        <p id="dev-test-info" class="font-mono text-mono-sm text-light-on-surface"></p>
        <img id="dev-test-img" src="" alt="Preview koneksi kamera" class="w-full max-h-44 object-contain rounded bg-black hidden">
      </div>

      <div id="dev-form-feedback" class="hidden rounded-md p-gutter-sm text-body-sm"></div>

      <div class="flex flex-wrap items-center gap-gutter-sm pt-1">
        <button type="button" id="btn-test-device"
          class="px-gutter-md py-gutter-sm rounded border border-light-primary text-light-primary hover:bg-light-surface-container-low font-label text-label-lg cursor-pointer disabled:opacity-50">
          Test Koneksi
        </button>
        <button type="submit" id="btn-submit-device"
          class="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer disabled:opacity-50">
          Hubungkan Perangkat
        </button>
      </div>
    </form>

    <div class="border-t border-light-outline-variant pt-gutter-md flex flex-col gap-gutter-sm">
      <p id="device-list-heading" class="font-label text-label-md text-light-on-surface-variant">Daftar Perangkat Terdaftar</p>
      <div id="modal-device-list" class="flex flex-col gap-gutter-xs max-h-60 overflow-y-auto">
        <p class="font-body text-body-sm text-light-on-surface-variant">Memuat perangkat...</p>
      </div>
    </div>
  `;

  const form = document.getElementById('form-register-device');
  attachFormValidation(form);

  const brandSelect = document.getElementById('dev-brand');
  const fieldsWebcam = document.getElementById('dev-fields-webcam');
  const fieldsCustom = document.getElementById('dev-fields-custom');
  const fieldsIp = document.getElementById('dev-fields-ip');

  const syncBrandFields = () => {
    const brand = brandSelect.value;
    fieldsWebcam.classList.toggle('hidden', brand !== 'WEBCAM');
    fieldsCustom.classList.toggle('hidden', brand !== 'CUSTOM' && brand !== 'HTTP');
    fieldsCustom.classList.toggle('flex', brand === 'CUSTOM' || brand === 'HTTP');
    const isIp = !['WEBCAM', 'CUSTOM', 'HTTP'].includes(brand);
    fieldsIp.classList.toggle('hidden', !isIp);
    fieldsIp.classList.toggle('grid', isIp);
  };
  brandSelect.addEventListener('change', syncBrandFields);
  syncBrandFields();

  const buildConnectionPayload = () => {
    const brand = brandSelect.value;
    const payload = { brand };
    if (brand === 'WEBCAM') {
      payload.device_index = Number(document.getElementById('dev-index').value || 0);
    } else if (brand === 'CUSTOM' || brand === 'HTTP') {
      payload.custom_rtsp_url = document.getElementById('dev-custom-url').value.trim() || null;
    } else {
      payload.ip_address = document.getElementById('dev-ip').value.trim() || null;
      const portVal = document.getElementById('dev-port').value.trim();
      if (portVal) payload.port = Number(portVal);
      const userVal = document.getElementById('dev-username').value.trim();
      if (userVal) payload.username = userVal;
      const passVal = document.getElementById('dev-password').value;
      if (passVal) payload.password = passVal;
    }
    return payload;
  };

  document.getElementById('btn-test-device').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Menguji...';
    hideFormFeedback('dev-form-feedback');

    const previewBox = document.getElementById('dev-test-preview');
    const previewInfo = document.getElementById('dev-test-info');
    const previewImg = document.getElementById('dev-test-img');

    try {
      const res = await api.testCameraConnection(buildConnectionPayload());
      previewBox.classList.remove('hidden');
      previewBox.classList.add('flex');
      if (res.success) {
        previewInfo.textContent = `✓ Terhubung (${res.latency_ms?.toFixed(0) ?? '?'} ms • ${res.width}x${res.height}) — ${res.resolved_url}`;
        if (res.preview_base64) {
          previewImg.src = `data:${res.preview_mime || 'image/jpeg'};base64,${res.preview_base64}`;
          previewImg.classList.remove('hidden');
        }
      } else {
        previewImg.classList.add('hidden');
        previewInfo.textContent = `✗ Gagal: ${res.message}`;
      }
    } catch (err) {
      showFormFeedback('dev-form-feedback', err.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Test Koneksi';
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const submitBtn = document.getElementById('btn-submit-device');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Menghubungkan...';
    hideFormFeedback('dev-form-feedback');

    try {
      const payload = {
        ...buildConnectionPayload(),
        location_name: document.getElementById('dev-location').value.trim(),
        is_active: true,
      };
      const created = await api.createCamera(payload);
      state.activeCameraId = created.id;
      showFormFeedback('dev-form-feedback', `Perangkat "${created.location_name}" berhasil ditambahkan.`, false);
      form.reset();
      syncBrandFields();
      await loadDevicesIntoModal();
      await refreshDashboardData();
    } catch (err) {
      showFormFeedback('dev-form-feedback', err.message, true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Hubungkan Perangkat';
    }
  });

  await loadDevicesIntoModal();
}

async function loadDevicesIntoModal() {
  const container = document.getElementById('modal-device-list');
  const heading = document.getElementById('device-list-heading');
  if (!container) return;

  try {
    const res = await api.listCameras();
    const cameras = res?.items || [];
    state.cameras = cameras;
    if (heading) heading.textContent = `Daftar Perangkat Terdaftar (${cameras.length})`;

    if (!cameras.length) {
      container.innerHTML = '<p class="font-body text-body-sm text-light-on-surface-variant">Belum ada perangkat kamera.</p>';
      return;
    }

    container.innerHTML = cameras
      .map(
        (cam) => `
      <div class="flex flex-wrap items-center justify-between gap-gutter-sm p-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low">
        <div class="min-w-0 flex-1">
          <p class="font-title text-title-md text-light-on-surface truncate">
            ${escapeHtml(cam.location_name)}
            <span class="font-mono text-mono-sm text-light-primary">[${escapeHtml(cam.status)}]</span>
          </p>
          <p class="font-mono text-mono-sm text-light-on-surface-variant truncate">${escapeHtml(cam.display_url)}</p>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" data-select-cam="${cam.id}"
            class="btn-select-cam px-2 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm cursor-pointer">
            Tampilkan
          </button>
          <button type="button" data-toggle-cam="${cam.id}"
            class="btn-toggle-cam px-2 py-1 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-label-sm cursor-pointer">
            ${cam.is_active ? 'Jeda' : 'Aktifkan'}
          </button>
          <button type="button" data-delete-cam="${cam.id}"
            class="btn-delete-cam px-2 py-1 rounded border border-light-outline-variant text-light-error hover:bg-light-error-container font-label text-label-sm cursor-pointer">
            Hapus
          </button>
        </div>
      </div>
    `
      )
      .join('');

    container.querySelectorAll('.btn-select-cam').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeCameraId = Number(btn.dataset.selectCam);
        state.streamPausedLocally = false;
        renderVideoStage();
        closeModal();
      });
    });

    container.querySelectorAll('.btn-toggle-cam').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const cid = Number(btn.dataset.toggleCam);
        btn.disabled = true;
        try {
          await api.toggleCamera(cid);
          await loadDevicesIntoModal();
          await refreshDashboardData();
        } catch (err) {
          showFormFeedback('dev-form-feedback', err.message, true);
        }
      });
    });

    container.querySelectorAll('.btn-delete-cam').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const cid = Number(btn.dataset.deleteCam);
        btn.disabled = true;
        try {
          await api.deleteCamera(cid);
          if (state.activeCameraId === cid) state.activeCameraId = null;
          await loadDevicesIntoModal();
          await refreshDashboardData();
        } catch (err) {
          showFormFeedback('dev-form-feedback', err.message, true);
        }
      });
    });
  } catch (err) {
    container.innerHTML = `<p class="font-body text-body-sm text-light-error">${escapeHtml(err.message)}</p>`;
  }
}

function renderSettingsModal() {
  const config = getApiConfig();
  el.modalBody.innerHTML = `
    <form id="form-api-settings" class="flex flex-col gap-gutter-sm">
      <div class="flex flex-col gap-1">
        <label for="cfg-base-url" class="font-label text-label-md text-light-on-surface">Backend API Base URL</label>
        <input id="cfg-base-url" type="text" value="${escapeHtml(config.baseUrl)}"
          placeholder="Kosongkan untuk proxy Vite (/api) atau isi http://localhost:8000"
          class="rounded-md border border-light-outline-variant bg-light-surface font-mono text-mono-md px-gutter-sm py-gutter-xs">
        <p class="font-body text-body-sm text-light-on-surface-variant">
          Saat menjalankan dengan <code>npm run dev</code>, kosongkan field ini agar otomatis melalui Vite proxy ke <code>http://127.0.0.1:8000</code>.
        </p>
      </div>

      <div class="flex flex-col gap-1">
        <label for="cfg-api-key" class="font-label text-label-md text-light-on-surface">X-API-Key</label>
        <input id="cfg-api-key" type="password" value="${escapeHtml(config.apiKey)}"
          placeholder="Masukkan API_KEY dari .env backend"
          class="rounded-md border border-light-outline-variant bg-light-surface font-mono text-mono-md px-gutter-sm py-gutter-xs">
      </div>

      <div id="cfg-feedback" class="hidden rounded-md p-gutter-sm text-body-sm"></div>

      <div class="flex items-center gap-gutter-sm pt-1">
        <button type="submit"
          class="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer">
          Simpan &amp; Uji Koneksi
        </button>
      </div>
    </form>
  `;

  document.getElementById('form-api-settings').addEventListener('submit', async (e) => {
    e.preventDefault();
    setApiConfig({
      baseUrl: document.getElementById('cfg-base-url').value,
      apiKey: document.getElementById('cfg-api-key').value,
    });
    try {
      const health = await api.getHealth();
      showFormFeedback(
        'cfg-feedback',
        `Terhubung ke ${health.app} v${health.version} (${health.status}). Face engine: ${health.face_engine}.`,
        false
      );
      state.lastStreamUrl = '';
      await refreshDashboardData();
    } catch (err) {
      showFormFeedback('cfg-feedback', `Gagal terhubung: ${err.message}`, true);
    }
  });
}

function showFormFeedback(elementId, message, isError) {
  const box = document.getElementById(elementId);
  if (!box) return;
  box.textContent = message;
  box.className = isError
    ? 'rounded-md p-gutter-sm text-body-sm bg-light-error-container text-light-on-error-container'
    : 'rounded-md p-gutter-sm text-body-sm bg-success-container text-on-success-container';
}

function hideFormFeedback(elementId) {
  const box = document.getElementById(elementId);
  if (!box) return;
  box.className = 'hidden';
  box.textContent = '';
}

// ---------------------------------------------------------------------------
// Event Listeners & Initialization
// ---------------------------------------------------------------------------

function initEvents() {
  installDialogLightDismissFallback(el.modal);
  el.modalCloseX.addEventListener('click', closeModal);
  el.modalCloseBtn.addEventListener('click', closeModal);
  el.modal.addEventListener('close', () => {
    el.modal.returnValue = '';
  });

  el.menuOpenUser.addEventListener('click', () => openModal('user'));
  el.menuOpenDevice.addEventListener('click', () => openModal('device'));
  el.menuOpenSettings.addEventListener('click', () => openModal('settings'));
  el.btnEmptyAddDevice.addEventListener('click', () => openModal('device'));

  el.btnSourceRtsp.addEventListener('click', () => {
    state.sourceFilter = 'rtsp';
    const match = state.cameras.find((c) => c.source_type !== 'webcam');
    if (match) state.activeCameraId = match.id;
    renderVideoStage();
  });

  el.btnSourceWebcam.addEventListener('click', () => {
    state.sourceFilter = 'webcam';
    const match = state.cameras.find((c) => c.source_type === 'webcam');
    if (match) state.activeCameraId = match.id;
    renderVideoStage();
  });

  el.cameraSelect.addEventListener('change', () => {
    const id = Number(el.cameraSelect.value);
    if (id) {
      state.activeCameraId = id;
      state.streamPausedLocally = false;
      renderVideoStage();
    }
  });

  el.btnToggleStream.addEventListener('click', async () => {
    const cam = getActiveCamera();
    if (!cam) return;
    el.btnToggleStream.disabled = true;
    try {
      await api.toggleCamera(cam.id);
      await refreshDashboardData();
    } finally {
      el.btnToggleStream.disabled = false;
    }
  });

  el.btnRestartStream.addEventListener('click', async () => {
    const cam = getActiveCamera();
    if (!cam) return;
    el.btnRestartStream.disabled = true;
    try {
      await api.restartCamera(cam.id);
      state.lastStreamUrl = '';
      await refreshDashboardData();
    } finally {
      el.btnRestartStream.disabled = false;
    }
  });

  el.btnSnapshot.addEventListener('click', () => {
    const cam = getActiveCamera();
    if (!cam) return;
    const url = buildMediaUrl(cam.snapshot_url);
    const link = document.createElement('a');
    link.href = url;
    link.download = `snapshot-cam-${cam.id}-${Date.now()}.jpg`;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    link.remove();
  });

  el.btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      el.videoStage.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  el.liveStreamImg.addEventListener('error', () => {
    el.liveStreamImg.classList.add('hidden');
    el.streamPlaceholder.classList.remove('hidden');
  });
}

function start() {
  initEvents();

  // Live clock
  el.liveClock.textContent = formatClock();
  setInterval(() => {
    el.liveClock.textContent = formatClock();
  }, 1000);

  // Initial load + 3s polling
  refreshDashboardData();
  setInterval(refreshDashboardData, 3000);
}

start();
