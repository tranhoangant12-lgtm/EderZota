/**
 * EderZota — Main Application Controller
 * Features:
 * - Azota-style Exam Portal, 2-Column Exam Workspace, Review & Print/PDF
 * - Admin Portal with PIN Gate, Exam CRUD, JSON Backup/Import, CSV Score Export
 * - Word (.docx) Upload & Auto-Detection + Real .docx Sample Generator
 * - Google Gemini AI Auto-Solver (Batch & Per-Question)
 * - Zero emojis (Font Awesome 6 + Custom Nano Banana Icons)
 */

(function () {
  const KEYS = window.EDERZOTA_STORAGE_KEYS;
  const ADMIN_SESSION_KEY = 'ederzota_admin_unlocked_v2';

  // =========================================================================
  // Application State
  // =========================================================================
  const state = {
    exams: [],
    history: [],
    activeView: 'lobby',
    activeAdminTab: 'exams',
    isAdminUnlocked: sessionStorage.getItem(ADMIN_SESSION_KEY) === '1',

    // Lobby filters
    searchQuery: '',
    subjectFilter: 'all',
    modalTargetExamId: null,

    // Active Exam Session
    session: {
      exam: null,
      mode: 'taking', // 'taking' | 'review' | 'solution'
      questions: [],
      answers: {},
      flagged: {},
      studentName: 'Thí sinh tự do',
      studentClass: '',
      instantCheck: false,
      remainingSeconds: 0,
      elapsedSeconds: 0,
      timerId: null,
      reviewFilter: 'all',
      showExplanations: true,
      resultStats: null
    },

    // Admin Editor Draft
    editor: {
      editingExamId: null,
      questions: [],
      isSolving: false,
      lastPdfFile: null,
      filter: 'all',
      compact: false
    },

    // UI Preferences
    ui: {
      autoNext: localStorage.getItem('ederzota_auto_next') === '1',
      fontScaleIdx: Math.min(3, Math.max(0, parseInt(localStorage.getItem('ederzota_font_idx') || '1', 10) || 1))
    }
  };

  // =========================================================================
  // Utilities
  // =========================================================================
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatRichText(str) {
    if (window.EderZotaDocx && typeof window.EderZotaDocx.formatFormulaHtml === 'function') {
      return window.EderZotaDocx.formatFormulaHtml(str);
    }
    return escapeHtml(str);
  }

  function cloneDeep(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function formatTime(totalSec) {
    const sec = Math.max(0, Math.floor(totalSec || 0));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function formatDateTime(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch (_) {
      return '';
    }
  }

  let toastTimer = null;
  function showToast(message, iconClass = 'fa-solid fa-circle-info') {
    const el = $('toast');
    if (!el) return;
    el.innerHTML = `<i class="${iconClass}"></i><span>${escapeHtml(message)}</span>`;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, 3400);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // =========================================================================
  // Persistence (LocalStorage)
  // =========================================================================
  function loadStorage() {
    try {
      const savedExams = JSON.parse(localStorage.getItem(KEYS.EXAMS) || 'null');
      const cleanedSaved = Array.isArray(savedExams)
        ? savedExams.filter((e) => e && typeof e === 'object' && Array.isArray(e.questions))
        : [];
      if (cleanedSaved.length > 0) {
        state.exams = cleanedSaved;
      } else {
        state.exams = cloneDeep(window.EDERZOTA_DEFAULT_EXAMS || []).filter(
          (e) => e && typeof e === 'object' && Array.isArray(e.questions)
        );
        saveExams();
      }
    } catch (_) {
      state.exams = cloneDeep(window.EDERZOTA_DEFAULT_EXAMS || []).filter(
        (e) => e && typeof e === 'object' && Array.isArray(e.questions)
      );
    }

    try {
      const savedHistory = JSON.parse(localStorage.getItem(KEYS.HISTORY) || '[]');
      state.history = Array.isArray(savedHistory) ? savedHistory : [];
    } catch (_) {
      state.history = [];
    }
  }

  function saveExams() {
    localStorage.setItem(KEYS.EXAMS, JSON.stringify(state.exams));
  }

  function saveHistory() {
    localStorage.setItem(KEYS.HISTORY, JSON.stringify(state.history));
  }

  function getAdminPin() {
    return localStorage.getItem(KEYS.ADMIN_PIN) || '1234';
  }

  function countExamCoverage(exam) {
    const qs = exam.questions || [];
    const total = qs.length;
    const withAnswer = qs.filter((q) => Boolean(q.answer)).length;
    const withExplanation = qs.filter((q) => Boolean(q.explanation)).length;
    return {
      total,
      withAnswer,
      missingAnswer: total - withAnswer,
      withExplanation,
      missingExplanation: total - withExplanation
    };
  }

  // =========================================================================
  // Multi-Device Cloud Sync & Exam Share Link Helpers
  // =========================================================================
  function mergeCloudExamsIntoState(cloudExams) {
    if (!Array.isArray(cloudExams) || !cloudExams.length) return 0;
    let changed = 0;

    cloudExams.forEach((cloudExam) => {
      if (!cloudExam || !cloudExam.id || !Array.isArray(cloudExam.questions)) return;
      const existingIdx = state.exams.findIndex((e) => e.id === cloudExam.id);
      if (existingIdx === -1) {
        state.exams.unshift({ ...cloudExam, syncedFromCloud: true });
        changed++;
      } else {
        const localTs = Date.parse(state.exams[existingIdx].updatedAt || state.exams[existingIdx].createdAt || 0) || 0;
        const cloudTs = Date.parse(cloudExam.updatedAt || cloudExam.createdAt || 0) || 0;
        if (cloudTs > localTs) {
          state.exams[existingIdx] = { ...cloudExam, syncedFromCloud: true };
          changed++;
        }
      }
    });

    if (changed > 0) {
      saveExams();
    }
    return changed;
  }

  async function syncFromCloud({ silent = false, triggerBtn = null } = {}) {
    if (!window.EderZotaCloud) return;
    let origHtml = '';
    if (triggerBtn) {
      origHtml = triggerBtn.innerHTML;
      triggerBtn.disabled = true;
      triggerBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Đang đồng bộ...</span>`;
    }

    try {
      const res = await window.EderZotaCloud.fetchCloudExams();
      if (res.ok) {
        const addedOrUpdated = mergeCloudExamsIntoState(res.exams);
        if (state.activeView === 'lobby') renderLobby();
        if (state.activeView === 'admin' && state.activeAdminTab === 'exams') renderAdminExamsTab();
        if (!silent) {
          showToast(
            addedOrUpdated > 0
              ? `Đã đồng bộ ${addedOrUpdated} đề thi mới từ Cloud!`
              : `Kho đề thi đã là bản mới nhất (${res.exams.length} đề trên Cloud).`,
            'fa-solid fa-cloud-arrow-down'
          );
        }
      } else if (!silent) {
        showToast(res.error || 'Chưa tải được dữ liệu từ Cloud.', 'fa-solid fa-triangle-exclamation');
      }
    } finally {
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.innerHTML = origHtml;
      }
    }
  }

  async function syncToCloud({ commitMessage, triggerBtn = null, silentIfUnconfigured = false } = {}) {
    if (!window.EderZotaCloud) return false;
    if (!window.EderZotaCloud.isWriteConfigured()) {
      if (!silentIfUnconfigured) {
        showToast('Chưa cài GitHub Token. Hãy vào Cài đặt -> Đồng bộ Cloud GitHub hoặc dùng nút "Chia sẻ link".', 'fa-solid fa-cloud');
        switchView('admin', { adminTab: 'settings' });
      }
      return false;
    }

    let origHtml = '';
    if (triggerBtn) {
      origHtml = triggerBtn.innerHTML;
      triggerBtn.disabled = true;
      triggerBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Đang đẩy lên GitHub...</span>`;
    }

    try {
      const res = await window.EderZotaCloud.pushExamsToCloud(state.exams, commitMessage);
      showToast(
        `Đã đồng bộ ${res.count} đề thi lên GitHub Cloud! Các máy khác sẽ tự thấy ngay.`,
        'fa-solid fa-cloud-arrow-up'
      );
      if (state.activeView === 'admin' && state.activeAdminTab === 'exams') {
        renderAdminCloudBanner();
      }
      return true;
    } catch (err) {
      showToast(err.message || 'Lỗi đồng bộ lên GitHub Cloud.', 'fa-solid fa-triangle-exclamation');
      return false;
    } finally {
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.innerHTML = origHtml;
      }
    }
  }

  async function handleShareExamLink(examId) {
    const exam = state.exams.find((e) => e.id === examId);
    if (!exam || !window.EderZotaCloud) return;
    try {
      const shareUrl = await window.EderZotaCloud.buildShareLink(exam);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast(`Đã sao chép link chia sẻ "${exam.title}"! Gửi link này sang máy 2 để mở ngay.`, 'fa-solid fa-share-nodes');
      } else {
        window.prompt('Sao chép đường dẫn chia sẻ đề thi này gửi sang máy khác:', shareUrl);
      }
    } catch (_) {
      const shareUrl = await window.EderZotaCloud.buildShareLink(exam);
      window.prompt('Sao chép đường dẫn chia sẻ đề thi này gửi sang máy khác:', shareUrl);
    }
  }

  function renderAdminCloudBanner() {
    const banner = $('adminCloudBanner');
    const titleEl = $('adminCloudTitle');
    const descEl = $('adminCloudDesc');
    if (!banner || !window.EderZotaCloud) return;

    const cfg = window.EderZotaCloud.getConfig();
    if (window.EderZotaCloud.isWriteConfigured()) {
      banner.classList.add('connected');
      titleEl.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>Đồng bộ GitHub Cloud: Đang bật (${escapeHtml(cfg.owner)}/${escapeHtml(cfg.repo)})</span>`;
      descEl.textContent =
        'Mọi đề thi bạn tạo, chỉnh sửa hoặc xóa sẽ tự động cập nhật vào exams-cloud.json để máy 2 và học sinh thấy ngay.';
    } else {
      banner.classList.remove('connected');
      titleEl.innerHTML = `<i class="fa-solid fa-cloud"></i><span>Chưa bật Đồng bộ GitHub Cloud (đề mới chỉ lưu trên máy này)</span>`;
      descEl.textContent =
        'Để máy 2 tự động thấy đề mới tạo: bấm "Cấu hình" nhập GitHub Token 1 lần, hoặc bấm nút "Chia sẻ link" ở từng đề gửi trực tiếp sang máy 2.';
    }
  }

  // =========================================================================
  // AI Status Indicators & Navigation
  // =========================================================================
  function updateAiStatusIndicators() {
    const status = window.EderZotaAI.getDisplayStatus
      ? window.EderZotaAI.getDisplayStatus()
      : {
          configured: window.EderZotaAI.isConfigured(),
          sidebarText: window.EderZotaAI.isConfigured()
            ? `AI: Sẵn sàng (${window.EderZotaAI.getModel()})`
            : 'AI: Chưa cài API Key',
          topbarText: window.EderZotaAI.isConfigured() ? 'AI: Sẵn sàng' : 'Cài đặt AI'
        };

    const sideBox = $('sidebarAiStatus');
    const sideText = $('sidebarAiStatusText');
    const topBtn = $('topbarAiBadge');
    const topText = $('topbarAiBadgeText');

    if (status.configured) {
      sideBox.classList.add('connected');
      sideText.textContent = status.sidebarText;
      topBtn.classList.add('ready');
      topText.textContent = status.topbarText;
    } else {
      sideBox.classList.remove('connected');
      sideText.textContent = status.sidebarText;
      topBtn.classList.remove('ready');
      topText.textContent = status.topbarText;
    }

    const histBadge = $('navHistoryCount');
    if (state.history.length > 0) {
      histBadge.textContent = String(state.history.length);
      histBadge.classList.remove('hidden');
    } else {
      histBadge.classList.add('hidden');
    }
  }

  function closeMobileNav() {
    $('appSidebar').classList.remove('open');
  }

  function switchView(viewName, options = {}) {
    if (state.activeView === 'exam' && viewName !== 'exam') {
      stopExamTimer();
    }

    state.activeView = viewName;
    closeMobileNav();

    // Hide all view sections
    ['lobbyView', 'historyView', 'examView', 'adminView'].forEach((id) => {
      $(id).classList.add('hidden');
    });

    // Update topbar chrome
    const isExam = viewName === 'exam';
    $('pageCrumb').classList.toggle('hidden', isExam);
    $('topbarExamStatus').classList.toggle('hidden', !isExam);
    $('topbarAdminBtn').classList.toggle('hidden', isExam);
    $('topbarAiBadge').classList.toggle('hidden', isExam);
    $('topbarBackHomeBtn').classList.toggle('hidden', !isExam);
    $('topbarSubmitBtn').classList.toggle('hidden', !(isExam && state.session.mode === 'taking'));

    // Update active sidebar nav items
    document.querySelectorAll('.nav-item').forEach((btn) => {
      const targetNav = btn.dataset.nav;
      const targetTab = btn.dataset.adminTab;
      let isActive = false;
      if (viewName === 'admin' && targetNav === 'admin') {
        const desiredTab = options.adminTab || state.activeAdminTab;
        isActive = targetTab === desiredTab;
      } else {
        isActive = targetNav === viewName;
      }
      btn.classList.toggle('active', isActive);
    });

    if (viewName === 'lobby') {
      $('lobbyView').classList.remove('hidden');
      $('crumbTitle').textContent = 'Kho đề thi trực tuyến';
      $('crumbSub').textContent = 'Chọn đề thi thử, nhập mã đề hoặc xem lời giải chi tiết';
      renderLobby();
    } else if (viewName === 'history') {
      $('historyView').classList.remove('hidden');
      $('crumbTitle').textContent = 'Lịch sử làm bài';
      $('crumbSub').textContent = 'Theo dõi tiến độ và điểm số các lượt thi đã hoàn thành';
      renderHistoryView();
    } else if (viewName === 'exam') {
      $('examView').classList.remove('hidden');
    } else if (viewName === 'admin') {
      $('adminView').classList.remove('hidden');
      $('crumbTitle').textContent = 'Khu vực Quản trị Admin';
      $('crumbSub').textContent = 'Quản lý đề thi, nhập file Word (.docx), PDF (.pdf) và giải đề bằng Gemini AI';
      if (options.adminTab) {
        state.activeAdminTab = options.adminTab;
      }
      renderAdminView();
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
    setTimeout(updateScrollDock, 60);
  }

  // =========================================================================
  // Floating Quick-Scroll Dock & Exam Comfort Controls
  // =========================================================================
  const FONT_SCALES = [
    { cls: 'font-sm', label: '90%' },
    { cls: '', label: '100%' },
    { cls: 'font-lg', label: '115%' },
    { cls: 'font-xl', label: '130%' }
  ];

  function applyExamFontScale() {
    const container = $('questionsContainer');
    const resetBtn = $('fontResetBtn');
    const scale = FONT_SCALES[state.ui.fontScaleIdx] || FONT_SCALES[1];
    if (container) {
      container.classList.remove('font-sm', 'font-lg', 'font-xl');
      if (scale.cls) container.classList.add(scale.cls);
    }
    if (resetBtn) {
      resetBtn.textContent = scale.label;
    }
    localStorage.setItem('ederzota_font_idx', String(state.ui.fontScaleIdx));
  }

  function updateScrollDock() {
    const dock = $('scrollDock');
    if (!dock) return;

    const docEl = document.documentElement;
    const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
    const isLongPage = maxScroll > 200;

    dock.classList.toggle('hidden', !isLongPage);
    if (!isLongPage) return;

    const pct = maxScroll > 0 ? Math.min(100, Math.max(0, Math.round((window.scrollY / maxScroll) * 100))) : 0;
    $('scrollDockPct').textContent = `${pct}%`;

    const isTakingExam = state.activeView === 'exam' && state.session.mode === 'taking';
    $('jumpNextUnansweredBtn').classList.toggle('hidden', !isTakingExam);
  }

  function jumpToNextUnansweredQuestion() {
    const qs = state.session.questions || [];
    if (!qs.length) return;

    // Find first unanswered question below current viewport top, otherwise wrap to first unanswered
    let firstUnanswered = null;
    let nextBelow = null;

    for (const q of qs) {
      if (state.session.answers[q.id]) continue;
      if (!firstUnanswered) firstUnanswered = q;
      const el = document.getElementById(`qcard-${q.id}`);
      if (el && el.getBoundingClientRect().top > 110) {
        nextBelow = q;
        break;
      }
    }

    const targetQ = nextBelow || firstUnanswered;
    if (!targetQ) {
      showToast('Tuyệt vời! Bạn đã chọn đáp án cho tất cả các câu hỏi.', 'fa-solid fa-circle-check');
      return;
    }

    const card = document.getElementById(`qcard-${targetQ.id}`);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // =========================================================================
  // VIEW 1: LOBBY / KHO ĐỀ THI
  // =========================================================================
  function renderLobby() {
    const totalQuestions = state.exams.reduce((sum, e) => sum + (e.questions?.length || 0), 0);
    $('heroExamCount').textContent = String(state.exams.length);
    $('heroQuestionCount').textContent = String(totalQuestions);

    // Subject pills
    const subjects = ['all', ...Array.from(new Set(state.exams.map((e) => e.subject || 'Tổng hợp')))];
    if (!subjects.includes(state.subjectFilter)) state.subjectFilter = 'all';

    $('subjectFilterPills').innerHTML = subjects
      .map(
        (subj) => `
        <button type="button" class="subject-pill ${state.subjectFilter === subj ? 'active' : ''}" data-subject="${escapeHtml(subj)}">
          ${subj === 'all' ? 'Tất cả môn' : escapeHtml(subj)}
        </button>`
      )
      .join('');

    // Filter exams
    const q = state.searchQuery.trim().toLowerCase();
    const filtered = state.exams.filter((exam) => {
      const matchSubj = state.subjectFilter === 'all' || (exam.subject || 'Tổng hợp') === state.subjectFilter;
      const matchText =
        !q ||
        (exam.title || '').toLowerCase().includes(q) ||
        (exam.code || '').toLowerCase().includes(q) ||
        (exam.subject || '').toLowerCase().includes(q);
      return matchSubj && matchText;
    });

    const grid = $('examGridContainer');
    if (!filtered.length) {
      grid.innerHTML = `
        <div class="card empty-state" style="grid-column: 1 / -1;">
          <i class="fa-regular fa-folder-open"></i>
          <h4>Không tìm thấy đề thi phù hợp</h4>
          <p>Thử tìm bằng từ khóa khác hoặc vào mục Quản trị Admin để tải lên đề từ file Word.</p>
        </div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((exam) => {
        const cov = countExamCoverage(exam);
        const attempts = state.history.filter((h) => h.examId === exam.id).length;
        const statusBadge =
          cov.missingAnswer === 0
            ? `<span class="badge badge-green"><i class="fa-solid fa-circle-check"></i> Đủ đáp án</span>`
            : `<span class="badge badge-amber"><i class="fa-solid fa-wand-magic-sparkles"></i> Thiếu ${cov.missingAnswer} đáp án</span>`;

        return `
          <article class="exam-card">
            <div class="badge-row">
              <span class="badge badge-blue"><i class="fa-solid fa-hashtag"></i> Mã đề ${escapeHtml(exam.code || '001')}</span>
              <span class="badge badge-soft">${escapeHtml(exam.subject || 'Tổng hợp')}</span>
              ${statusBadge}
            </div>
            <h3 class="exam-card-title">${escapeHtml(exam.title)}</h3>
            <p class="exam-card-desc">${escapeHtml(exam.description || 'Đề trắc nghiệm trực tuyến chuẩn EderZota.')}</p>
            <div class="exam-card-meta">
              <span><i class="fa-solid fa-list-ol"></i> ${cov.total} câu hỏi</span>
              <span><i class="fa-regular fa-clock"></i> ${exam.durationMinutes || 20} phút</span>
              <span><i class="fa-solid fa-users"></i> ${attempts} lượt thi</span>
            </div>
            <div class="exam-card-actions">
              <button type="button" class="btn btn-primary" data-action="open-start" data-exam-id="${escapeHtml(exam.id)}">
                <i class="fa-solid fa-play"></i>
                <span>Vào thi</span>
              </button>
              <button type="button" class="btn btn-outline" data-action="open-solution" data-exam-id="${escapeHtml(exam.id)}">
                <i class="fa-solid fa-book-open-reader"></i>
                <span>Xem đáp án</span>
              </button>
              <button type="button" class="btn btn-outline btn-icon-only" data-action="share-exam" data-exam-id="${escapeHtml(exam.id)}" title="Sao chép link chia sẻ đề sang máy khác">
                <i class="fa-solid fa-share-nodes"></i>
              </button>
            </div>
          </article>`;
      })
      .join('');
  }

  function openStartExamModal(examId) {
    const exam = state.exams.find((e) => e.id === examId);
    if (!exam) return;
    state.modalTargetExamId = exam.id;
    const cov = countExamCoverage(exam);

    $('startModalCode').textContent = `Mã đề ${exam.code || '001'}`;
    $('startModalTitle').textContent = exam.title;
    $('startModalMeta').innerHTML = `
      <span><i class="fa-solid fa-book text-blue"></i> ${escapeHtml(exam.subject || 'Tổng hợp')}</span>
      <span><i class="fa-solid fa-list-ol text-blue"></i> ${cov.total} câu hỏi</span>
      <span><i class="fa-regular fa-clock text-blue"></i> ${exam.durationMinutes || 20} phút</span>
      <span><i class="fa-solid fa-check-double text-blue"></i> ${cov.withAnswer}/${cov.total} câu có đáp án</span>
    `;
    $('startExamModal').classList.remove('hidden');
  }

  function closeStartExamModal() {
    $('startExamModal').classList.add('hidden');
  }

  // =========================================================================
  // VIEW 2: HISTORY / LỊCH SỬ LÀM BÀI
  // =========================================================================
  function renderHistoryView() {
    const total = state.history.length;
    const scores = state.history.map((h) => Number(h.score) || 0);
    const avg = total ? (scores.reduce((a, b) => a + b, 0) / total).toFixed(1) : '0.0';
    const best = total ? Math.max(...scores).toFixed(1) : '0.0';

    $('histTotalCount').textContent = String(total);
    $('histAvgScore').textContent = avg;
    $('histBestScore').textContent = best;

    const wrap = $('historyTableWrap');
    if (!total) {
      wrap.innerHTML = `
        <div class="empty-state">
          <i class="fa-regular fa-clock"></i>
          <h4>Chưa có lịch sử làm bài</h4>
          <p>Hãy chọn một đề thi ở Kho đề thi và hoàn thành bài làm để xem thống kê tại đây.</p>
        </div>`;
      return;
    }

    wrap.innerHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Đề thi</th>
              <th>Thí sinh</th>
              <th>Điểm hệ 10</th>
              <th>Chi tiết</th>
              <th>Thời gian làm</th>
              <th>Ngày nộp</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${state.history
              .map(
                (item) => `
              <tr>
                <td>
                  <strong>${escapeHtml(item.examTitle)}</strong><br/>
                  <span class="badge badge-soft">Mã đề ${escapeHtml(item.examCode || '')}</span>
                </td>
                <td>
                  ${escapeHtml(item.studentName || 'Thí sinh tự do')}
                  ${item.studentClass ? `<br/><small style="color:var(--text-muted)">${escapeHtml(item.studentClass)}</small>` : ''}
                </td>
                <td><strong style="color:var(--primary-700);font-size:1rem">${Number(item.score).toFixed(2)}</strong></td>
                <td>
                  <span class="stat-chip stat-correct">${item.correct} đúng</span>
                  <span class="stat-chip stat-wrong">${item.wrong} sai</span>
                </td>
                <td>${formatTime(item.durationSeconds)}</td>
                <td>${escapeHtml(formatDateTime(item.createdAt))}</td>
                <td>
                  <button type="button" class="btn btn-outline btn-xs" data-history-retake="${escapeHtml(item.examId)}">
                    <i class="fa-solid fa-rotate-right"></i> Làm lại
                  </button>
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>`;
  }

  // =========================================================================
  // VIEW 3: EXAM TAKING, REVIEW & SOLUTIONS (AZOTA 2-COLUMN)
  // =========================================================================
  function stopExamTimer() {
    if (state.session.timerId) {
      clearInterval(state.session.timerId);
      state.session.timerId = null;
    }
  }

  function startExamSession(examId, mode = 'taking', config = {}) {
    const exam = state.exams.find((e) => e.id === examId);
    if (!exam || !exam.questions?.length) {
      showToast('Đề thi chưa có câu hỏi nào.', 'fa-solid fa-triangle-exclamation');
      return;
    }

    stopExamTimer();

    let questions = cloneDeep(exam.questions);
    if (mode === 'taking' && config.shuffle) {
      for (let i = questions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [questions[i], questions[j]] = [questions[j], questions[i]];
      }
    }

    state.session = {
      exam,
      mode,
      questions,
      answers: {},
      flagged: {},
      studentName: (config.studentName || '').trim() || 'Thí sinh tự do',
      studentClass: (config.studentClass || '').trim(),
      instantCheck: Boolean(config.instantCheck),
      remainingSeconds: (exam.durationMinutes || 20) * 60,
      elapsedSeconds: 0,
      timerId: null,
      reviewFilter: 'all',
      showExplanations: true,
      resultStats: null
    };

    switchView('exam');
    renderExamSession();

    if (mode === 'taking') {
      state.session.timerId = setInterval(() => {
        state.session.remainingSeconds--;
        state.session.elapsedSeconds++;
        updateTimerUI();
        if (state.session.remainingSeconds <= 0) {
          stopExamTimer();
          showToast('Đã hết thời gian làm bài. Hệ thống tự động nộp bài!', 'fa-solid fa-hourglass-end');
          submitExam();
        }
      }, 1000);
    }
  }

  function updateTimerUI() {
    const text = formatTime(state.session.remainingSeconds);
    const isLow = state.session.remainingSeconds <= 120;
    $('topbarTimerText').textContent = text;
    $('sidebarTimerDisplay').textContent = text;
    $('topbarTimerPill').classList.toggle('warning', isLow);
    $('sidebarTimerDisplay').classList.toggle('warning', isLow);
  }

  function updateExamProgressUI() {
    const total = state.session.questions.length;
    const answered = Object.keys(state.session.answers).length;
    const flagged = Object.values(state.session.flagged).filter(Boolean).length;
    const pct = total ? Math.round((answered / total) * 100) : 0;

    $('topbarProgressPill').textContent = `${answered}/${total}`;
    $('sidebarAnsweredCount').textContent = `${answered}/${total}`;
    $('sidebarFlaggedCount').textContent = `Xem lại: ${flagged}`;
    $('sidebarProgressFill').style.width = `${pct}%`;
    $('mobileProgressText').textContent = `${answered}/${total}`;
  }

  function computeExamResults() {
    const qs = state.session.questions;
    let correct = 0;
    let wrong = 0;
    let empty = 0;
    let ungraded = 0;

    qs.forEach((q) => {
      const picked = state.session.answers[q.id];
      if (!q.answer) {
        ungraded++;
        if (!picked) empty++;
        return;
      }
      if (!picked) {
        empty++;
      } else if (picked === q.answer) {
        correct++;
      } else {
        wrong++;
      }
    });

    const gradedTotal = qs.length - ungraded;
    const score = gradedTotal > 0 ? (correct / gradedTotal) * 10 : 0;
    return {
      total: qs.length,
      gradedTotal,
      ungraded,
      correct,
      wrong,
      empty,
      score: Number(score.toFixed(2))
    };
  }

  function renderExamSession() {
    const s = state.session;
    const exam = s.exam;
    const isTaking = s.mode === 'taking';
    const isReview = s.mode === 'review';
    const isSolution = s.mode === 'solution';

    $('topbarExamTitle').textContent = exam.title;
    $('sheetTitle').textContent = exam.title;
    $('sheetCodeBox').textContent = `Mã đề ${exam.code || '001'}`;
    $('sheetSubtitle').textContent = isTaking
      ? 'Chọn 01 đáp án đúng nhất cho mỗi câu hỏi dưới đây.'
      : isSolution
      ? 'Chế độ xem đáp án chuẩn và lời giải chi tiết. Bạn có thể nhờ Gemini AI giải thích thêm từng câu.'
      : 'Xem lại chi tiết kết quả bài làm và lời giải cho từng câu hỏi.';

    $('sidebarStudentName').textContent = s.studentClass
      ? `${s.studentName} (${s.studentClass})`
      : s.studentName;

    $('topbarTimerPill').classList.toggle('hidden', !isTaking);
    $('topbarSubmitBtn').classList.toggle('hidden', !isTaking);
    $('sidebarTimerBox').classList.toggle('hidden', !isTaking);
    $('sidebarSubmitBtn').classList.toggle('hidden', !isTaking);
    $('sidebarSwitchToExamBtn').classList.toggle('hidden', !isSolution);
    $('mobileBottomBar').classList.toggle('hidden', !isTaking);

    // Result Banner & Review Toolbar
    $('resultBanner').classList.toggle('hidden', isTaking);
    $('reviewToolbar').classList.toggle('hidden', isTaking);

    if (!isTaking) {
      const cov = countExamCoverage({ questions: s.questions });
      const aiMissingBtn = $('resultSolveMissingAiBtn');
      aiMissingBtn.classList.toggle('hidden', cov.missingAnswer === 0 && cov.missingExplanation === 0);

      if (isReview) {
        const res = computeExamResults();
        s.resultStats = res;
        $('resultScoreText').textContent = res.gradedTotal > 0 ? res.score.toFixed(1) : '--';
        $('resultScoreLabel').textContent = res.ungraded > 0 ? `Trên ${res.gradedTotal} câu có đáp án` : 'Điểm hệ 10';
        $('resultModeBadge').textContent = 'Kết quả bài làm';
        $('resultStudentBadge').textContent = s.studentClass ? `${s.studentName} · ${s.studentClass}` : s.studentName;
        $('resultHeading').textContent =
          res.ungraded === res.total
            ? 'Đề thi chưa có sẵn đáp án — Dùng Gemini AI để chấm điểm!'
            : res.score >= 8
            ? 'Hoàn thành xuất sắc!'
            : res.score >= 5
            ? 'Hoàn thành bài thi!'
            : 'Cần ôn tập thêm!';
        $('statCorrect').textContent = String(res.correct);
        $('statWrong').textContent = String(res.wrong);
        $('statEmpty').textContent = String(res.empty);
        $('statTime').textContent = formatTime(s.elapsedSeconds);
        $('resultStats').classList.remove('hidden');
      } else if (isSolution) {
        $('resultScoreText').textContent = `${cov.withAnswer}/${cov.total}`;
        $('resultScoreLabel').textContent = 'Câu có đáp án';
        $('resultModeBadge').textContent = 'Đáp án & Lời giải';
        $('resultStudentBadge').textContent = exam.subject || 'Tổng hợp';
        $('resultHeading').textContent =
          cov.missingAnswer > 0
            ? `Còn ${cov.missingAnswer} câu chưa có đáp án — Nhấn Gemini AI để giải ngay`
            : 'Toàn bộ đáp án chuẩn & Lời giải chi tiết';
        $('resultStats').classList.add('hidden');
      }
    }

    $('toggleAllExplanations').checked = s.showExplanations;
    $('autoNextWrap').classList.toggle('hidden', !isTaking);
    $('autoNextQuestionCheck').checked = state.ui.autoNext;
    applyExamFontScale();

    // Update filter pills visibility
    document.querySelectorAll('#reviewFilterPills .filter-pill').forEach((btn) => {
      const f = btn.dataset.filter;
      btn.classList.toggle('active', f === s.reviewFilter);
      if (isSolution && f !== 'all') {
        btn.classList.add('hidden');
      } else {
        btn.classList.remove('hidden');
      }
    });

    updateTimerUI();
    updateExamProgressUI();
    renderQuestionsList();
    renderPalette();
    setTimeout(updateScrollDock, 60);
  }

  function renderQuestionsList() {
    const s = state.session;
    const container = $('questionsContainer');
    const isTaking = s.mode === 'taking';
    const isReview = s.mode === 'review';
    const isSolution = s.mode === 'solution';

    const html = s.questions
      .map((q, idx) => {
        const picked = s.answers[q.id];
        const hasAnswer = Boolean(q.answer);
        const reveal = isReview || isSolution || (isTaking && s.instantCheck && Boolean(picked));

        // Review filter check
        if (isReview && s.reviewFilter !== 'all') {
          if (s.reviewFilter === 'correct' && !(hasAnswer && picked === q.answer)) return '';
          if (s.reviewFilter === 'wrong' && !(hasAnswer && picked && picked !== q.answer)) return '';
          if (s.reviewFilter === 'unanswered' && Boolean(picked)) return '';
        }

        let cardStateClass = '';
        let statusTag = '';
        if (reveal) {
          if (!hasAnswer) {
            statusTag = `<span class="badge badge-amber"><i class="fa-solid fa-circle-question"></i> Chưa có đáp án</span>`;
          } else if (isSolution) {
            statusTag = `<span class="badge badge-green"><i class="fa-solid fa-check"></i> Đáp án: ${escapeHtml(q.answer)}</span>`;
          } else if (picked === q.answer) {
            cardStateClass = 'state-correct';
            statusTag = `<span class="badge badge-green"><i class="fa-solid fa-check"></i> Chính xác</span>`;
          } else if (picked) {
            cardStateClass = 'state-wrong';
            statusTag = `<span class="badge" style="background:var(--danger-bg);color:var(--danger);border:1px solid var(--danger-border)"><i class="fa-solid fa-xmark"></i> Sai · Đúng: ${escapeHtml(q.answer)}</span>`;
          } else {
            statusTag = `<span class="badge badge-soft">Chưa chọn · Đúng: ${escapeHtml(q.answer)}</span>`;
          }
        }

        const isFlagged = Boolean(s.flagged[q.id]);

        const optionsHtml = q.options
          .map((opt) => {
            const cls = ['option-btn'];
            if (picked === opt.key) cls.push('selected');
            if (reveal && hasAnswer) {
              if (opt.key === q.answer) cls.push('is-correct');
              else if (picked === opt.key && opt.key !== q.answer) cls.push('is-wrong');
            }
            const disabledAttr = !isTaking ? 'disabled' : '';
            return `
              <button type="button" class="${cls.join(' ')}" data-q-id="${escapeHtml(q.id)}" data-opt-key="${escapeHtml(opt.key)}" ${disabledAttr}>
                <span class="option-key">${escapeHtml(opt.key)}</span>
                <span class="option-text">${formatRichText(opt.text)}</span>
              </button>`;
          })
          .join('');

        let explanationHtml = '';
        if (reveal && s.showExplanations) {
          if (q.explanation) {
            const aiClass = q.solvedByAI ? 'ai-generated' : '';
            const titleIcon = q.solvedByAI ? 'fa-solid fa-wand-magic-sparkles' : 'fa-solid fa-lightbulb';
            const titleLabel = q.solvedByAI ? 'Lời giải chi tiết (Gemini AI)' : 'Lời giải chi tiết';
            explanationHtml = `
              <div class="explanation-box ${aiClass}">
                <div class="explanation-head">
                  <span class="explanation-title"><i class="${titleIcon}"></i> ${titleLabel}</span>
                  ${q.standard ? `<span class="badge badge-soft">${formatRichText(q.standard)}</span>` : ''}
                </div>
                <p class="explanation-body">${formatRichText(q.explanation)}</p>
              </div>`;
          } else {
            explanationHtml = `
              <div class="explanation-box">
                <div class="explanation-head">
                  <span class="explanation-title"><i class="fa-solid fa-circle-info"></i> Chưa có lời giải chi tiết</span>
                </div>
                <p class="explanation-body">Câu hỏi này chưa có sẵn lời giải trong tệp đề. Nhấn nút bên dưới để Gemini AI tự động giải thích.</p>
              </div>`;
          }
        }

        const aiActionBtn =
          reveal
            ? `
            <div class="question-ai-footer">
              <button type="button" class="btn btn-outline btn-xs" data-solve-single-q="${escapeHtml(q.id)}">
                <i class="fa-solid fa-wand-magic-sparkles"></i>
                <span>${q.answer && q.explanation ? 'Nhờ Gemini giải thích lại' : 'Nhờ Gemini AI giải câu này'}</span>
              </button>
            </div>`
            : '';

        return `
          <article class="question-card ${cardStateClass}" id="qcard-${escapeHtml(q.id)}">
            <div class="question-head">
              <div class="question-num-wrap">
                <span class="question-label">${escapeHtml(q.label || `Câu ${idx + 1}`)}</span>
                ${statusTag}
              </div>
              ${
                isTaking
                  ? `<button type="button" class="flag-btn ${isFlagged ? 'flagged' : ''}" data-flag-q="${escapeHtml(q.id)}">
                      <i class="${isFlagged ? 'fa-solid' : 'fa-regular'} fa-flag"></i>
                      <span>${isFlagged ? 'Đã đánh dấu' : 'Xem lại'}</span>
                    </button>`
                  : ''
              }
            </div>
            <p class="question-text">${formatRichText(q.text)}</p>
            <div class="options-list">${optionsHtml}</div>
            ${explanationHtml}
            ${aiActionBtn}
          </article>`;
      })
      .join('');

    container.innerHTML =
      html ||
      `<div class="card empty-state"><i class="fa-solid fa-filter"></i><h4>Không có câu hỏi nào khớp bộ lọc này</h4></div>`;
  }

  function renderPalette() {
    const s = state.session;
    const isTaking = s.mode === 'taking';
    const isReview = s.mode === 'review';

    $('paletteGrid').innerHTML = s.questions
      .map((q, idx) => {
        const picked = s.answers[q.id];
        const cls = ['palette-cell'];
        if (isTaking) {
          if (picked) cls.push('done');
          if (s.flagged[q.id]) cls.push('flagged');
        } else if (isReview) {
          if (q.answer && picked === q.answer) cls.push('correct');
          else if (q.answer && picked) cls.push('wrong');
        } else {
          if (q.answer) cls.push('correct');
        }
        return `<button type="button" class="${cls.join(' ')}" data-jump-q="${escapeHtml(q.id)}">${idx + 1}</button>`;
      })
      .join('');
  }

  function openConfirmSubmitModal() {
    const total = state.session.questions.length;
    const answered = Object.keys(state.session.answers).length;
    const left = total - answered;
    $('confirmModalBody').textContent =
      left > 0
        ? `Bạn đã trả lời ${answered}/${total} câu hỏi (còn ${left} câu chưa chọn). Bạn có chắc chắn muốn nộp bài ngay bây giờ không?`
        : `Bạn đã hoàn thành toàn bộ ${total}/${total} câu hỏi. Xác nhận nộp bài để xem điểm ngay?`;
    $('confirmSubmitModal').classList.remove('hidden');
  }

  function submitExam() {
    stopExamTimer();
    $('confirmSubmitModal').classList.add('hidden');
    state.session.mode = 'review';

    const res = computeExamResults();
    state.session.resultStats = res;

    // Save to history
    state.history.unshift({
      id: `sub-${Date.now()}`,
      examId: state.session.exam.id,
      examTitle: state.session.exam.title,
      examCode: state.session.exam.code,
      subject: state.session.exam.subject,
      studentName: state.session.studentName,
      studentClass: state.session.studentClass,
      score: res.score,
      correct: res.correct,
      wrong: res.wrong,
      empty: res.empty,
      total: res.total,
      durationSeconds: state.session.elapsedSeconds,
      createdAt: new Date().toISOString()
    });
    if (state.history.length > 200) state.history.length = 200;
    saveHistory();
    updateAiStatusIndicators();

    renderExamSession();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Đã nộp bài! Điểm của bạn: ${res.score.toFixed(2)}/10`, 'fa-solid fa-circle-check');
  }

  async function handleSolveSingleInExamView(qId, triggerBtn) {
    if (!window.EderZotaAI.isConfigured()) {
      showToast('Vui lòng nhập Gemini API Key trong Admin -> Cài đặt Gemini AI trước.', 'fa-solid fa-key');
      return;
    }

    const q = state.session.questions.find((item) => item.id === qId);
    if (!q) return;

    const origHtml = triggerBtn.innerHTML;
    triggerBtn.disabled = true;
    triggerBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Gemini AI đang giải...</span>`;

    try {
      const solved = await window.EderZotaAI.solveSingleQuestion(q, {
        subject: state.session.exam.subject || 'Tổng hợp'
      });

      q.answer = solved.answer || q.answer;
      q.standard = solved.standard || q.standard;
      q.explanation = solved.explanation || q.explanation;
      q.solvedByAI = true;

      // Also persist back to saved exam in localStorage
      const storedExam = state.exams.find((e) => e.id === state.session.exam.id);
      if (storedExam) {
        const storedQ = storedExam.questions.find((item) => item.id === qId);
        if (storedQ) {
          storedQ.answer = q.answer;
          storedQ.standard = q.standard;
          storedQ.explanation = q.explanation;
          storedQ.solvedByAI = true;
          saveExams();
        }
      }

      renderExamSession();
      updateAiStatusIndicators();
      const modelTag = solved.modelName ? ` · ${solved.modelName}` : '';
      showToast(
        `AI đã giải xong ${q.label || 'câu hỏi'} (Đáp án: ${q.answer}${modelTag})`,
        'fa-solid fa-wand-magic-sparkles'
      );
    } catch (err) {
      showToast(err.message || 'Lỗi gọi Gemini AI', 'fa-solid fa-triangle-exclamation');
      triggerBtn.disabled = false;
      triggerBtn.innerHTML = origHtml;
    }
  }

  async function handleSolveMissingInExamView() {
    if (!window.EderZotaAI.isConfigured()) {
      showToast('Vui lòng cài đặt Gemini API Key trong mục Admin -> Cài đặt Gemini AI.', 'fa-solid fa-key');
      switchView('admin', { adminTab: 'settings' });
      return;
    }

    const btn = $('resultSolveMissingAiBtn');
    const origHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Đang nhờ Gemini AI giải đề...</span>`;

    try {
      const { updatedCount, usedModels } = await window.EderZotaAI.solveQuestions(state.session.questions, {
        subject: state.session.exam.subject || 'Tổng hợp',
        mode: 'missing',
        onProgress: (p) => {
          btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>${escapeHtml(p.message)}</span>`;
        }
      });

      // Persist updates back to stored exam
      const storedExam = state.exams.find((e) => e.id === state.session.exam.id);
      if (storedExam) {
        state.session.questions.forEach((sq) => {
          const target = storedExam.questions.find((item) => item.id === sq.id);
          if (target) {
            target.answer = sq.answer;
            target.standard = sq.standard;
            target.explanation = sq.explanation;
            target.solvedByAI = sq.solvedByAI;
          }
        });
        saveExams();
      }

      renderExamSession();
      updateAiStatusIndicators();
      const modelInfo = usedModels && usedModels.length ? ` (${usedModels.join(', ')})` : '';
      showToast(`AI đã giải và cập nhật ${updatedCount} câu hỏi${modelInfo}!`, 'fa-solid fa-wand-magic-sparkles');
    } catch (err) {
      showToast(err.message || 'Không thể giải bằng Gemini AI', 'fa-solid fa-triangle-exclamation');
    } finally {
      btn.disabled = false;
      btn.innerHTML = origHtml;
    }
  }

  // =========================================================================
  // VIEW 4: ADMIN PORTAL
  // =========================================================================
  function renderAdminView() {
    $('adminGateView').classList.toggle('hidden', state.isAdminUnlocked);
    $('adminWorkspace').classList.toggle('hidden', !state.isAdminUnlocked);

    if (!state.isAdminUnlocked) {
      $('adminPinInput').value = '';
      $('adminLoginError').classList.add('hidden');
      return;
    }

    switchAdminTab(state.activeAdminTab);
  }

  function switchAdminTab(tabName) {
    state.activeAdminTab = tabName;

    document.querySelectorAll('#adminTabs .admin-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.nav-item[data-nav="admin"]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.adminTab === tabName);
    });

    $('adminTabExams').classList.toggle('hidden', tabName !== 'exams');
    $('adminTabEditor').classList.toggle('hidden', tabName !== 'editor');
    $('adminTabResults').classList.toggle('hidden', tabName !== 'results');
    $('adminTabSettings').classList.toggle('hidden', tabName !== 'settings');

    if (tabName === 'exams') renderAdminExamsTab();
    else if (tabName === 'editor') renderEditorQuestions();
    else if (tabName === 'results') renderAdminResultsTab();
    else if (tabName === 'settings') renderAdminSettingsTab();
  }

  // --- ADMIN TAB 1: EXAMS LIST ---
  function renderAdminExamsTab() {
    renderAdminCloudBanner();
    const totalQuestions = state.exams.reduce((sum, e) => sum + (e.questions?.length || 0), 0);
    const totalMissing = state.exams.reduce((sum, e) => sum + countExamCoverage(e).missingAnswer, 0);

    $('adminStatExams').textContent = String(state.exams.length);
    $('adminStatQuestions').textContent = String(totalQuestions);
    $('adminStatMissing').textContent = String(totalMissing);
    $('adminStatSubmissions').textContent = String(state.history.length);

    const wrap = $('adminExamsTableWrap');
    if (!state.exams.length) {
      wrap.innerHTML = `
        <div class="empty-state">
          <i class="fa-regular fa-file-word"></i>
          <h4>Chưa có đề thi nào</h4>
          <p>Nhấn "Tạo đề mới từ Word" để bắt đầu số hóa ngân hàng đề.</p>
        </div>`;
      return;
    }

    wrap.innerHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Tên đề thi &amp; Mã đề</th>
              <th>Môn học</th>
              <th>Số câu / Thời gian</th>
              <th>Trạng thái đáp án</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${state.exams
              .map((exam) => {
                const cov = countExamCoverage(exam);
                const covBadge =
                  cov.missingAnswer === 0
                    ? `<span class="badge badge-green"><i class="fa-solid fa-check"></i> ${cov.withAnswer}/${cov.total} có đáp án</span>`
                    : `<span class="badge badge-amber"><i class="fa-solid fa-triangle-exclamation"></i> Thiếu ${cov.missingAnswer}/${cov.total} đáp án</span>`;
                const aiSolveBtn =
                  cov.missingAnswer > 0 || cov.missingExplanation > 0
                    ? `<button type="button" class="btn btn-ai btn-xs" data-admin-ai-solve="${escapeHtml(exam.id)}">
                        <i class="fa-solid fa-wand-magic-sparkles"></i> AI giải đề
                      </button>`
                    : '';

                return `
                  <tr>
                    <td>
                      <strong>${escapeHtml(exam.title)}</strong><br/>
                      <span class="badge badge-blue">Mã đề ${escapeHtml(exam.code || '001')}</span>
                    </td>
                    <td>${escapeHtml(exam.subject || 'Tổng hợp')}</td>
                    <td>${cov.total} câu · ${exam.durationMinutes || 20} phút</td>
                    <td>${covBadge}</td>
                    <td>
                      <div class="table-actions">
                        ${aiSolveBtn}
                        <button type="button" class="btn btn-outline btn-xs" data-admin-share="${escapeHtml(exam.id)}" title="Sao chép link chia sẻ sang máy khác">
                          <i class="fa-solid fa-share-nodes"></i> Chia sẻ link
                        </button>
                        <button type="button" class="btn btn-outline btn-xs" data-admin-edit="${escapeHtml(exam.id)}">
                          <i class="fa-solid fa-pen-to-square"></i> Sửa
                        </button>
                        <button type="button" class="btn btn-ghost btn-xs" data-admin-export="${escapeHtml(exam.id)}" title="Xuất file JSON">
                          <i class="fa-solid fa-download"></i>
                        </button>
                        <button type="button" class="btn btn-danger-ghost btn-xs" data-admin-delete="${escapeHtml(exam.id)}" title="Xóa đề">
                          <i class="fa-regular fa-trash-can"></i>
                        </button>
                      </div>
                    </td>
                  </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>`;
  }

  async function solveExamDirectlyFromAdminList(examId, btn) {
    if (!window.EderZotaAI.isConfigured()) {
      showToast('Chưa có Gemini API Key. Đang mở trang Cài đặt Gemini AI...', 'fa-solid fa-key');
      switchAdminTab('settings');
      return;
    }

    const exam = state.exams.find((e) => e.id === examId);
    if (!exam) return;

    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang giải...`;

    try {
      const { updatedCount, usedModels } = await window.EderZotaAI.solveQuestions(exam.questions, {
        subject: exam.subject || 'Tổng hợp',
        mode: 'missing'
      });
      saveExams();
      renderAdminExamsTab();
      updateAiStatusIndicators();
      const modelInfo = usedModels && usedModels.length ? ` (${usedModels.join(', ')})` : '';
      showToast(`AI đã giải xong ${updatedCount} câu cho "${exam.title}"${modelInfo}!`, 'fa-solid fa-wand-magic-sparkles');
      syncToCloud({ commitMessage: `AI giải đề: ${exam.title}`, silentIfUnconfigured: true });
    } catch (err) {
      showToast(err.message || 'Lỗi khi gọi Gemini AI', 'fa-solid fa-triangle-exclamation');
      btn.disabled = false;
      btn.innerHTML = orig;
    }
  }

  // --- ADMIN TAB 2: WORD UPLOAD + GEMINI AI + QUESTION EDITOR ---
  function resetEditorForm() {
    state.editor.editingExamId = null;
    state.editor.questions = [];
    state.editor.lastPdfFile = null;
    state.editor.filter = 'all';
    state.editor.compact = false;
    $('editorHeading').textContent = 'Tạo đề thi mới từ File Word (.docx), PDF (.pdf) & Gemini AI';
    $('saveExamBtnText').textContent = 'Lưu & Xuất bản đề thi';
    $('edExamTitle').value = '';
    $('edExamCode').value = String(Math.floor(100 + Math.random() * 899));
    $('edExamDuration').value = '20';
    $('edExamSubject').value = 'Tổng hợp';
    $('edExamDesc').value = '';
    $('edRawText').value = '';
    $('uploadedFileInfo').classList.add('hidden');
    $('extractPdfWithAiBtn').classList.add('hidden');
    $('editorFormError').classList.add('hidden');
    $('wordFileInput').value = '';
    renderEditorQuestions();
  }

  function loadExamIntoEditor(examId) {
    const exam = state.exams.find((e) => e.id === examId);
    if (!exam) return;

    state.editor.editingExamId = exam.id;
    state.editor.questions = cloneDeep(exam.questions || []);

    $('editorHeading').textContent = `Chỉnh sửa đề thi: ${exam.title}`;
    $('saveExamBtnText').textContent = 'Lưu thay đổi đề thi';
    $('edExamTitle').value = exam.title || '';
    $('edExamCode').value = exam.code || '';
    $('edExamDuration').value = String(exam.durationMinutes || 20);
    $('edExamSubject').value = exam.subject || 'Tổng hợp';
    $('edExamDesc').value = exam.description || '';
    $('uploadedFileInfo').classList.add('hidden');
    $('editorFormError').classList.add('hidden');

    switchAdminTab('editor');
  }

  function renderEditorQuestions() {
    const qs = state.editor.questions;
    const total = qs.length;
    const missingAns = qs.filter((q) => !q.answer).length;
    const missingExp = qs.filter((q) => !q.explanation).length;
    const missingAny = qs.filter((q) => !q.answer || !q.explanation).length;

    const summaryEl = $('editorSummaryText');
    const subEl = $('editorAiSubText');
    const solveMissingBtn = $('solveMissingAiBtn');
    const solveAllBtn = $('solveAllAiBtn');

    if (total === 0) {
      summaryEl.textContent = 'Chưa có câu hỏi nào. Hãy tải file Word (.docx), PDF (.pdf), dán văn bản hoặc thêm câu hỏi thủ công.';
      subEl.textContent = 'Nếu file Word / PDF chưa có đáp án, Gemini AI sẽ tự động phân tích và giải chi tiết giúp bạn.';
      solveMissingBtn.disabled = true;
      solveAllBtn.disabled = true;
    } else {
      summaryEl.textContent = `Đã nhận diện ${total} câu hỏi · ${total - missingAns} câu có đáp án · ${missingAns} câu CHƯA có đáp án`;
      subEl.textContent =
        missingAny > 0
          ? `Phát hiện ${missingAns} câu thiếu đáp án và ${missingExp} câu thiếu lời giải. Nhấn nút bên phải để Gemini AI tự động hoàn thiện.`
          : 'Tất cả câu hỏi đã có đáp án và lời giải chi tiết. Bạn vẫn có thể nhấn AI để kiểm tra hoặc giải lại.';
      solveMissingBtn.disabled = state.editor.isSolving || missingAny === 0;
      solveAllBtn.disabled = state.editor.isSolving;
      solveMissingBtn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i><span>Gemini AI giải câu thiếu (${missingAny} câu)</span>`;
    }

    const listEl = $('editorQuestionsList');
    const toolsBar = $('editorToolsBar');
    const stickyCount = $('editorStickyCount');
    if (stickyCount) {
      stickyCount.textContent = `${total} câu hỏi (${total - missingAns} có đáp án)`;
    }
    if (toolsBar) {
      toolsBar.classList.toggle('hidden', total === 0);
      document.querySelectorAll('#editorFilterPills .filter-pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.edFilter === state.editor.filter);
      });
      const compactBtn = $('editorToggleCompactBtn');
      if (compactBtn) {
        compactBtn.innerHTML = state.editor.compact
          ? `<i class="fa-solid fa-expand"></i><span>Mở rộng tất cả</span>`
          : `<i class="fa-solid fa-compress"></i><span>Thu gọn danh sách</span>`;
      }
    }

    if (total === 0) {
      listEl.innerHTML = `
        <div class="empty-state" style="border:1px dashed var(--border-strong);border-radius:14px;">
          <i class="fa-regular fa-file-lines"></i>
          <h4>Chưa có câu hỏi để xem trước</h4>
          <p>Tải lên file Word (.docx) hoặc PDF (.pdf) ở Bước 2, hoặc tải đề mẫu để trải nghiệm ngay.</p>
        </div>`;
      setTimeout(updateScrollDock, 60);
      return;
    }

    const filteredEntries = qs
      .map((q, idx) => ({ q, idx }))
      .filter(({ q }) => {
        if (state.editor.filter === 'missing') return !q.answer;
        if (state.editor.filter === 'answered') return Boolean(q.answer);
        return true;
      });

    if (!filteredEntries.length) {
      listEl.innerHTML = `
        <div class="empty-state" style="border:1px dashed var(--border-strong);border-radius:14px;">
          <i class="fa-solid fa-filter"></i>
          <h4>Không có câu hỏi nào thuộc bộ lọc này</h4>
          <p>Chọn "Tất cả" để xem toàn bộ danh sách câu hỏi.</p>
        </div>`;
      setTimeout(updateScrollDock, 60);
      return;
    }

    listEl.innerHTML = filteredEntries
      .map(({ q, idx }) => {
        const missingCls = !q.answer ? 'missing-answer' : '';
        const compactCls = state.editor.compact ? 'compact' : '';
        const statusBadge = q.answer
          ? `<span class="badge badge-green"><i class="fa-solid fa-check"></i> Đáp án đúng: ${escapeHtml(q.answer)}</span>`
          : `<span class="badge badge-amber"><i class="fa-solid fa-circle-exclamation"></i> Chưa có đáp án</span>`;
        const aiBadge = q.solvedByAI
          ? `<span class="badge badge-ai"><i class="fa-solid fa-wand-magic-sparkles"></i> Giải bởi Gemini AI</span>`
          : '';

        const optsHtml = (q.options || [])
          .map(
            (opt, oIdx) => `
            <div class="ed-opt-row ${q.answer === opt.key ? 'is-answer' : ''}">
              <button type="button" class="ed-opt-radio" data-ed-set-ans="${idx}:${escapeHtml(opt.key)}" title="Chọn ${escapeHtml(opt.key)} làm đáp án đúng">
                ${escapeHtml(opt.key)}
              </button>
              <input
                type="text"
                class="ed-opt-input"
                value="${escapeHtml(opt.text)}"
                data-ed-opt="${idx}:${oIdx}"
                placeholder="Nội dung đáp án ${escapeHtml(opt.key)}"
              />
            </div>`
          )
          .join('');

        return `
          <div class="ed-q-card ${missingCls} ${compactCls}" data-ed-index="${idx}">
            <div class="ed-q-head">
              <div class="ed-q-title-row">
                <span class="question-label">${escapeHtml(q.label || `Câu ${idx + 1}`)}</span>
                ${statusBadge}
                ${aiBadge}
              </div>
              <div class="action-group">
                <button type="button" class="btn btn-outline btn-xs" data-ed-ai-one="${idx}">
                  <i class="fa-solid fa-wand-magic-sparkles"></i> AI giải câu này
                </button>
                <button type="button" class="btn btn-danger-ghost btn-xs" data-ed-del="${idx}" title="Xóa câu hỏi">
                  <i class="fa-regular fa-trash-can"></i>
                </button>
              </div>
            </div>

            <div class="form-group">
              <textarea rows="${state.editor.compact ? '1' : '2'}" data-ed-field="${idx}:text" placeholder="Nhập nội dung câu hỏi...">${escapeHtml(q.text)}</textarea>
            </div>

            <div class="ed-q-options-grid">${optsHtml}</div>

            <div class="ed-q-meta-grid">
              <div class="form-group">
                <label>Căn cứ / Kiến thức (tùy chọn)</label>
                <input type="text" value="${escapeHtml(q.standard || '')}" data-ed-field="${idx}:standard" placeholder="VD: TCVN 7285, Định luật Ôm..." />
              </div>
              <div class="form-group">
                <label>Lời giải chi tiết</label>
                <input type="text" value="${escapeHtml(q.explanation || '')}" data-ed-field="${idx}:explanation" placeholder="Để trống và bấm Gemini AI để tự viết lời giải..." />
              </div>
            </div>
          </div>`;
      })
      .join('');

    setTimeout(updateScrollDock, 60);
  }

  async function handlePdfVisionExtraction(file) {
    if (!file) return;
    if (!window.EderZotaAI.isConfigured()) {
      showToast('Tệp PDF này cần Gemini AI đọc hình ảnh (OCR). Vui lòng nhập Gemini API Key trong Cài đặt trước.', 'fa-solid fa-key');
      switchAdminTab('settings');
      return;
    }

    state.editor.isSolving = true;
    renderEditorQuestions();

    const progressBox = $('aiProgressBox');
    const progressMsg = $('aiProgressMsg');
    const progressPct = $('aiProgressPct');
    const progressBar = $('aiProgressBar');
    const badgeEl = $('uploadedFileInfo');

    progressBox.classList.remove('hidden');
    progressMsg.textContent = 'Đang gửi tệp PDF lên Gemini Vision AI...';
    progressPct.textContent = '20%';
    progressBar.style.width = '20%';

    try {
      const subject = $('edExamSubject').value.trim() || 'Tổng hợp';
      const questions = await window.EderZotaAI.extractAndSolveFromPdfFile(file, {
        subject,
        onProgress: ({ current, total, message }) => {
          const pct = total ? Math.round((current / total) * 100) : 50;
          progressMsg.textContent = message;
          progressPct.textContent = `${pct}%`;
          progressBar.style.width = `${pct}%`;
        }
      });

      state.editor.questions = questions;
      if (!$('edExamTitle').value.trim()) {
        $('edExamTitle').value = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
      }
      const withAns = questions.filter((q) => Boolean(q.answer)).length;
      badgeEl.classList.remove('hidden');
      badgeEl.innerHTML = `<i class="fa-solid fa-file-pdf"></i> ${escapeHtml(file.name)} — Gemini Vision đã trích xuất &amp; giải ${questions.length} câu (${withAns} có đáp án)`;
      showToast(`Gemini Vision AI đã đọc và giải ${questions.length} câu hỏi từ PDF!`, 'fa-solid fa-wand-magic-sparkles');
    } catch (err) {
      showToast(err.message || 'Lỗi khi nhờ Gemini Vision AI đọc PDF', 'fa-solid fa-triangle-exclamation');
    } finally {
      state.editor.isSolving = false;
      setTimeout(() => progressBox.classList.add('hidden'), 900);
      renderEditorQuestions();
    }
  }

  async function handleWordFileUpload(file) {
    if (!file) return;
    const isPdf = file.name.toLowerCase().endsWith('.pdf');
    state.editor.lastPdfFile = isPdf ? file : null;
    $('extractPdfWithAiBtn').classList.toggle('hidden', !isPdf);

    const badgeEl = $('uploadedFileInfo');
    badgeEl.classList.remove('hidden');
    badgeEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang đọc tệp ${escapeHtml(file.name)}...`;

    try {
      const parsed = await window.EderZotaDocx.parseUploadedFile(file, {
        onProgress: ({ message }) => {
          badgeEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${escapeHtml(message)}`;
        }
      });

      // Handle scanned / image-based PDF (no text questions extracted by PDF.js)
      if (isPdf && (!parsed.questions.length || parsed.isScannedPdf)) {
        if (!$('edExamTitle').value.trim()) {
          $('edExamTitle').value = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
        }
        badgeEl.innerHTML = `<i class="fa-solid fa-file-pdf"></i> ${escapeHtml(file.name)} (${parsed.pageCount || 1} trang) — Phát hiện PDF dạng scan/hình ảnh, dùng Gemini Vision AI để đọc.`;
        if ($('autoSolveOnUploadCheck').checked && window.EderZotaAI.isConfigured()) {
          await handlePdfVisionExtraction(file);
        } else {
          showToast(
            'PDF này là dạng ảnh scan hoặc định dạng đặc biệt. Hãy cài Gemini API Key rồi bấm "Đọc & Giải PDF bằng Gemini Vision AI".',
            'fa-solid fa-file-pdf'
          );
        }
        return;
      }

      if (!parsed.questions.length) {
        badgeEl.classList.add('hidden');
        showToast('Không nhận diện được câu hỏi trắc nghiệm nào trong tệp này. Hãy kiểm tra định dạng Câu 1 / A. B. C. D.', 'fa-solid fa-triangle-exclamation');
        return;
      }

      state.editor.questions = parsed.questions;

      // Auto-fill title from file name if empty
      if (!$('edExamTitle').value.trim()) {
        $('edExamTitle').value = file.name.replace(/\.(docx|pdf|txt)$/i, '').replace(/[_-]+/g, ' ');
      }

      const fileIcon = isPdf ? 'fa-solid fa-file-pdf' : 'fa-solid fa-file-circle-check';
      const pageMeta = isPdf && parsed.pageCount ? ` (${parsed.pageCount} trang)` : '';
      badgeEl.innerHTML = `<i class="${fileIcon}"></i> ${escapeHtml(file.name)}${pageMeta} — Nhận diện ${parsed.stats.total} câu (${parsed.stats.withAnswer} có sẵn đáp án, ${parsed.stats.missingAnswer} thiếu đáp án)`;
      renderEditorQuestions();

      showToast(`Đã đọc xong ${parsed.stats.total} câu hỏi từ ${file.name}!`, fileIcon);

      // Auto-trigger Gemini AI if enabled and questions are missing answers
      const autoSolve = $('autoSolveOnUploadCheck').checked;
      if (autoSolve && (parsed.stats.missingAnswer > 0 || parsed.stats.missingExplanation > 0)) {
        if (window.EderZotaAI.isConfigured()) {
          await runEditorAiSolver('missing');
        } else {
          showToast(
            `Có ${parsed.stats.missingAnswer} câu chưa có đáp án. Vào "Cài đặt Gemini AI" để nhập API Key và tự giải!`,
            'fa-solid fa-wand-magic-sparkles'
          );
        }
      }
    } catch (err) {
      badgeEl.classList.add('hidden');
      showToast(err.message || 'Lỗi khi đọc tệp tải lên', 'fa-solid fa-triangle-exclamation');
    }
  }

  async function runEditorAiSolver(mode = 'missing') {
    if (!state.editor.questions.length) return;
    if (!window.EderZotaAI.isConfigured()) {
      showToast('Bạn chưa nhập Gemini API Key! Đang chuyển sang tab Cài đặt Gemini AI.', 'fa-solid fa-key');
      switchAdminTab('settings');
      return;
    }

    state.editor.isSolving = true;
    renderEditorQuestions();

    const progressBox = $('aiProgressBox');
    const progressMsg = $('aiProgressMsg');
    const progressPct = $('aiProgressPct');
    const progressBar = $('aiProgressBar');

    progressBox.classList.remove('hidden');
    progressMsg.textContent = 'Đang gửi câu hỏi tới Google Gemini AI...';
    progressPct.textContent = '10%';
    progressBar.style.width = '10%';

    try {
      const subject = $('edExamSubject').value.trim() || 'Tổng hợp';
      const { updatedCount, usedModels } = await window.EderZotaAI.solveQuestions(state.editor.questions, {
        subject,
        mode,
        onProgress: ({ current, total, message }) => {
          const pct = total ? Math.max(12, Math.round((current / total) * 100)) : 100;
          progressMsg.textContent = message;
          progressPct.textContent = `${pct}%`;
          progressBar.style.width = `${pct}%`;
        }
      });

      progressBar.style.width = '100%';
      progressPct.textContent = '100%';
      updateAiStatusIndicators();
      const modelInfo = usedModels && usedModels.length ? ` (${usedModels.join(', ')})` : '';
      showToast(`AI đã giải thành công ${updatedCount} câu hỏi${modelInfo}!`, 'fa-solid fa-wand-magic-sparkles');
    } catch (err) {
      showToast(err.message || 'Lỗi khi gọi Gemini AI', 'fa-solid fa-triangle-exclamation');
    } finally {
      state.editor.isSolving = false;
      setTimeout(() => progressBox.classList.add('hidden'), 900);
      renderEditorQuestions();
    }
  }

  async function runEditorAiSingleQuestion(index, btn) {
    if (!window.EderZotaAI.isConfigured()) {
      showToast('Vui lòng cấu hình Gemini API Key trong tab Cài đặt Gemini AI trước.', 'fa-solid fa-key');
      switchAdminTab('settings');
      return;
    }
    const q = state.editor.questions[index];
    if (!q) return;

    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang giải...`;

    try {
      const solved = await window.EderZotaAI.solveSingleQuestion(q, {
        subject: $('edExamSubject').value.trim() || 'Tổng hợp'
      });
      q.answer = solved.answer || q.answer;
      q.standard = solved.standard || q.standard;
      q.explanation = solved.explanation || q.explanation;
      q.solvedByAI = true;
      renderEditorQuestions();
      updateAiStatusIndicators();
      const modelTag = solved.modelName ? ` · ${solved.modelName}` : '';
      showToast(`Đã giải xong ${q.label || `Câu ${index + 1}`} — Đáp án ${q.answer}${modelTag}`, 'fa-solid fa-wand-magic-sparkles');
    } catch (err) {
      showToast(err.message || 'Lỗi gọi Gemini AI', 'fa-solid fa-triangle-exclamation');
      btn.disabled = false;
      btn.innerHTML = orig;
    }
  }

  function saveExamFromEditor() {
    const errEl = $('editorFormError');
    errEl.classList.add('hidden');

    const title = $('edExamTitle').value.trim();
    const code = $('edExamCode').value.trim() || '101';
    const durationMinutes = Math.max(1, parseInt($('edExamDuration').value, 10) || 20);
    const subject = $('edExamSubject').value.trim() || 'Tổng hợp';
    const description = $('edExamDesc').value.trim() || `Đề trắc nghiệm ${subject} gồm ${state.editor.questions.length} câu hỏi.`;

    if (!title) {
      errEl.textContent = 'Vui lòng nhập Tên đề thi trước khi lưu.';
      errEl.classList.remove('hidden');
      return;
    }

    const validQuestions = state.editor.questions.filter(
      (q) => (q.text || '').trim() && Array.isArray(q.options) && q.options.length >= 2
    );

    if (!validQuestions.length) {
      errEl.textContent = 'Đề thi cần ít nhất 01 câu hỏi hợp lệ (có nội dung và tối thiểu 2 lựa chọn).';
      errEl.classList.remove('hidden');
      return;
    }

    // Re-index labels cleanly if empty
    validQuestions.forEach((q, idx) => {
      if (!q.label) q.label = `Câu ${idx + 1}`;
      if (!q.id) q.id = `q-${Date.now()}-${idx + 1}`;
    });

    if (state.editor.editingExamId) {
      const targetIdx = state.exams.findIndex((e) => e.id === state.editor.editingExamId);
      if (targetIdx !== -1) {
        state.exams[targetIdx] = {
          ...state.exams[targetIdx],
          title,
          code,
          subject,
          durationMinutes,
          description,
          questions: cloneDeep(validQuestions),
          updatedAt: new Date().toISOString()
        };
      }
      showToast(`Đã cập nhật đề thi "${title}"!`, 'fa-solid fa-circle-check');
    } else {
      state.exams.unshift({
        id: `exam-${Date.now()}`,
        title,
        code,
        subject,
        durationMinutes,
        description,
        sourceType: 'admin',
        createdAt: new Date().toISOString(),
        questions: cloneDeep(validQuestions)
      });
      showToast(`Đã tạo và xuất bản đề thi "${title}" (${validQuestions.length} câu)!`, 'fa-solid fa-circle-check');
    }

    saveExams();
    resetEditorForm();
    switchAdminTab('exams');

    if (window.EderZotaCloud?.isWriteConfigured()) {
      syncToCloud({
        commitMessage: `EderZota: xuất bản đề thi "${title}" (Mã ${code})`,
        silentIfUnconfigured: true
      });
    } else {
      showToast(
        'Đã lưu trên máy này. Để máy khác thấy ngay: bấm "Chia sẻ link" hoặc bật Đồng bộ GitHub Cloud trong Cài đặt!',
        'fa-solid fa-cloud'
      );
    }
  }

  // --- ADMIN TAB 3: RESULTS & CSV EXPORT ---
  function renderAdminResultsTab() {
    const select = $('resultsExamFilter');
    const prevVal = select.value || 'all';
    select.innerHTML =
      `<option value="all">Tất cả đề thi (${state.history.length})</option>` +
      state.exams
        .map((e) => `<option value="${escapeHtml(e.id)}">${escapeHtml(e.title)} (Mã ${escapeHtml(e.code || '')})</option>`)
        .join('');
    if (Array.from(select.options).some((o) => o.value === prevVal)) {
      select.value = prevVal;
    }

    const filterExamId = select.value;
    const rows =
      filterExamId === 'all' ? state.history : state.history.filter((h) => h.examId === filterExamId);

    const wrap = $('adminResultsTableWrap');
    if (!rows.length) {
      wrap.innerHTML = `
        <div class="empty-state">
          <i class="fa-solid fa-chart-column"></i>
          <h4>Chưa có dữ liệu nộp bài</h4>
          <p>Kết quả bài làm của thí sinh sẽ tự động xuất hiện tại đây.</p>
        </div>`;
      return;
    }

    wrap.innerHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Họ tên thí sinh</th>
              <th>Lớp / MSSV</th>
              <th>Đề thi</th>
              <th>Điểm (10)</th>
              <th>Đúng / Sai / Trống</th>
              <th>Thời gian</th>
              <th>Thời điểm nộp</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td><strong>${escapeHtml(r.studentName)}</strong></td>
                <td>${escapeHtml(r.studentClass || '—')}</td>
                <td>${escapeHtml(r.examTitle)}</td>
                <td><strong style="color:var(--primary-700)">${Number(r.score).toFixed(2)}</strong></td>
                <td>${r.correct} / ${r.wrong} / ${r.empty}</td>
                <td>${formatTime(r.durationSeconds)}</td>
                <td>${escapeHtml(formatDateTime(r.createdAt))}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>`;
  }

  function exportResultsToCsv() {
    const filterExamId = $('resultsExamFilter').value;
    const rows =
      filterExamId === 'all' ? state.history : state.history.filter((h) => h.examId === filterExamId);
    if (!rows.length) {
      showToast('Không có dữ liệu bảng điểm để xuất CSV.', 'fa-solid fa-circle-info');
      return;
    }

    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['STT', 'Ho ten', 'Lop/MSSV', 'De thi', 'Ma de', 'Diem he 10', 'So cau dung', 'So cau sai', 'Chua lam', 'Thoi gian', 'Ngay nop'];
    const lines = [header.map(esc).join(',')];

    rows.forEach((r, idx) => {
      lines.push(
        [
          idx + 1,
          r.studentName,
          r.studentClass || '',
          r.examTitle,
          r.examCode || '',
          Number(r.score).toFixed(2),
          r.correct,
          r.wrong,
          r.empty,
          formatTime(r.durationSeconds),
          formatDateTime(r.createdAt)
        ]
          .map(esc)
          .join(',')
      );
    });

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, `EderZota_BangDiem_${Date.now()}.csv`);
    showToast('Đã xuất tệp bảng điểm CSV!', 'fa-solid fa-file-csv');
  }

  // --- ADMIN TAB 4: SETTINGS & AI ---
  function syncAutoModelControlUi() {
    const autoCheck = $('aiAutoModelToggle');
    const select = $('geminiModelSelect');
    const hint = $('modelSelectHint');
    if (!autoCheck || !select) return;

    const isAuto = autoCheck.checked;
    if (isAuto) {
      select.value = window.EderZotaAI.AUTO_MODEL_ID;
      select.disabled = true;
      if (hint) {
        hint.textContent =
          'Đang bật chế độ Auto: hệ thống tự chọn model mạnh nhất phù hợp từng đề và tự chuyển dự phòng khi gặp giới hạn 429/503.';
      }
    } else {
      select.disabled = false;
      if (select.value === window.EderZotaAI.AUTO_MODEL_ID) {
        const firstManual = window.EderZotaAI.MODELS.find((m) => m.id !== window.EderZotaAI.AUTO_MODEL_ID);
        if (firstManual) select.value = firstManual.id;
      }
      if (hint) {
        hint.textContent =
          'Chế độ thủ công: hệ thống ưu tiên model bạn chọn và vẫn tự động dự phòng nếu model đó quá tải.';
      }
    }
  }

  function renderAdminSettingsTab() {
    const select = $('geminiModelSelect');
    const groups = [
      { key: 'auto', label: 'Tự động thông minh (Auto)' },
      { key: 'gemini', label: 'Google Gemini (Free · Hỗ trợ PDF)' },
      { key: 'groq', label: 'Groq Cloud (Free · Siêu nhanh)' },
      { key: 'openrouter', label: 'OpenRouter (:free · Dự phòng)' }
    ];

    select.innerHTML = groups
      .map((g) => {
        const items = window.EderZotaAI.MODELS.filter((m) => m.provider === g.key);
        if (!items.length) return '';
        const opts = items
          .map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.label)}</option>`)
          .join('');
        return `<optgroup label="${escapeHtml(g.label)}">${opts}</optgroup>`;
      })
      .join('');

    $('geminiApiKeyInput').value = window.EderZotaAI.getProviderKey('gemini');
    if ($('groqApiKeyInput')) $('groqApiKeyInput').value = window.EderZotaAI.getProviderKey('groq');
    if ($('openrouterApiKeyInput')) $('openrouterApiKeyInput').value = window.EderZotaAI.getProviderKey('openrouter');

    const savedModel = window.EderZotaAI.getModel();
    select.value = savedModel;
    if ($('aiAutoModelToggle')) {
      $('aiAutoModelToggle').checked = savedModel === window.EderZotaAI.AUTO_MODEL_ID;
      syncAutoModelControlUi();
    }
    $('geminiTestStatus').classList.add('hidden');

    if (window.EderZotaCloud) {
      const cfg = window.EderZotaCloud.getConfig();
      $('ghOwnerInput').value = cfg.owner;
      $('ghRepoInput').value = cfg.repo;
      $('ghBranchInput').value = cfg.branch;
      $('ghFileInput').value = cfg.file;
      $('ghTokenInput').value = cfg.token;
      $('cloudTestStatus').classList.add('hidden');
    }
  }

  // =========================================================================
  // Event Binding
  // =========================================================================
  function bindEvents() {
    // Sidebar Navigation
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.nav;
        const adminTab = btn.dataset.adminTab;
        if (target === 'admin') {
          if (adminTab === 'editor' && !state.editor.editingExamId && state.editor.questions.length === 0) {
            resetEditorForm();
          }
          switchView('admin', { adminTab: adminTab || 'exams' });
        } else {
          switchView(target);
        }
      });
    });

    $('brandHomeBtn').addEventListener('click', () => switchView('lobby'));
    $('openNavBtn').addEventListener('click', () => $('appSidebar').classList.add('open'));
    $('closeNavBtn').addEventListener('click', closeMobileNav);
    $('navOverlay').addEventListener('click', closeMobileNav);

    $('sidebarQuickUploadBtn').addEventListener('click', () => {
      resetEditorForm();
      switchView('admin', { adminTab: 'editor' });
    });

    $('topbarAiBadge').addEventListener('click', () => switchView('admin', { adminTab: 'settings' }));
    $('topbarAdminBtn').addEventListener('click', () => switchView('admin', { adminTab: 'exams' }));
    $('topbarBackHomeBtn').addEventListener('click', () => switchView('lobby'));
    $('heroGoAdminWordBtn').addEventListener('click', () => {
      resetEditorForm();
      switchView('admin', { adminTab: 'editor' });
    });

    // Lobby Search, Subject Filter, Quick Code Join
    $('examSearchInput').addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderLobby();
    });

    $('subjectFilterPills').addEventListener('click', (e) => {
      const pill = e.target.closest('.subject-pill');
      if (!pill) return;
      state.subjectFilter = pill.dataset.subject;
      renderLobby();
    });

    $('joinCodeForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const code = $('quickExamCodeInput').value.trim().toLowerCase();
      if (!code) {
        showToast('Vui lòng nhập mã đề thi (VD: 135 hoặc 202).', 'fa-solid fa-circle-info');
        return;
      }
      const match = state.exams.find(
        (ex) => (ex.code || '').toLowerCase() === code || ex.id.toLowerCase() === code
      );
      if (!match) {
        showToast(`Không tìm thấy đề thi có mã "${code}".`, 'fa-solid fa-triangle-exclamation');
        return;
      }
      openStartExamModal(match.id);
    });

    $('examGridContainer').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const examId = btn.dataset.examId;
      if (btn.dataset.action === 'open-start') {
        openStartExamModal(examId);
      } else if (btn.dataset.action === 'open-solution') {
        startExamSession(examId, 'solution');
      } else if (btn.dataset.action === 'share-exam') {
        handleShareExamLink(examId);
      }
    });

    $('lobbySyncCloudBtn').addEventListener('click', (e) => {
      syncFromCloud({ silent: false, triggerBtn: e.currentTarget });
    });

    // Start Exam Modal
    $('closeStartModalBtn').addEventListener('click', closeStartExamModal);
    $('startExamModal').addEventListener('click', (e) => {
      if (e.target === $('startExamModal')) closeStartExamModal();
    });

    $('startModalViewSolutionBtn').addEventListener('click', () => {
      const examId = state.modalTargetExamId;
      closeStartExamModal();
      if (examId) startExamSession(examId, 'solution');
    });

    $('startExamForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const examId = state.modalTargetExamId;
      closeStartExamModal();
      if (!examId) return;
      startExamSession(examId, 'taking', {
        studentName: $('studentNameInput').value,
        studentClass: $('studentClassInput').value,
        shuffle: $('shuffleQuestionsCheck').checked,
        instantCheck: $('instantCheckMode').checked
      });
    });

    // History View
    $('clearHistoryBtn').addEventListener('click', () => {
      if (!state.history.length) return;
      if (!confirm('Xóa toàn bộ lịch sử làm bài trên trình duyệt này?')) return;
      state.history = [];
      saveHistory();
      updateAiStatusIndicators();
      renderHistoryView();
      showToast('Đã xóa lịch sử làm bài.', 'fa-regular fa-trash-can');
    });

    $('historyTableWrap').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-history-retake]');
      if (!btn) return;
      openStartExamModal(btn.dataset.historyRetake);
    });

    // Exam Taking & Review Events
    $('questionsContainer').addEventListener('click', (e) => {
      const optBtn = e.target.closest('.option-btn');
      if (optBtn && state.session.mode === 'taking') {
        const qId = optBtn.dataset.qId;
        const optKey = optBtn.dataset.optKey;
        const wasUnanswered = !state.session.answers[qId];
        state.session.answers[qId] = optKey;
        updateExamProgressUI();
        renderQuestionsList();
        renderPalette();

        // Auto-scroll gently to next question when enabled (and not instant-check mode)
        if (state.ui.autoNext && !state.session.instantCheck && wasUnanswered) {
          const curIdx = state.session.questions.findIndex((item) => item.id === qId);
          const nextQ = state.session.questions[curIdx + 1];
          if (nextQ) {
            setTimeout(() => {
              const nextEl = document.getElementById(`qcard-${nextQ.id}`);
              if (nextEl) nextEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 220);
          }
        }
        return;
      }

      const flagBtn = e.target.closest('[data-flag-q]');
      if (flagBtn && state.session.mode === 'taking') {
        const qId = flagBtn.dataset.flagQ;
        state.session.flagged[qId] = !state.session.flagged[qId];
        updateExamProgressUI();
        renderQuestionsList();
        renderPalette();
        return;
      }

      const aiSingleBtn = e.target.closest('[data-solve-single-q]');
      if (aiSingleBtn) {
        handleSolveSingleInExamView(aiSingleBtn.dataset.solveSingleQ, aiSingleBtn);
      }
    });

    $('paletteGrid').addEventListener('click', (e) => {
      const cell = e.target.closest('[data-jump-q]');
      if (!cell) return;
      const target = document.getElementById(`qcard-${cell.dataset.jumpQ}`);
      if (target) {
        $('examSidebar').classList.remove('open');
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    $('openPaletteBtn').addEventListener('click', () => $('examSidebar').classList.add('open'));
    $('closePaletteBtn').addEventListener('click', () => $('examSidebar').classList.remove('open'));
    $('sidebarBackdrop').addEventListener('click', () => $('examSidebar').classList.remove('open'));

    ['topbarSubmitBtn', 'sidebarSubmitBtn', 'mobileSubmitBtn'].forEach((id) => {
      $(id).addEventListener('click', openConfirmSubmitModal);
    });

    $('cancelSubmitBtn').addEventListener('click', () => $('confirmSubmitModal').classList.add('hidden'));
    $('confirmSubmitBtn').addEventListener('click', submitExam);

    $('sidebarSwitchToExamBtn').addEventListener('click', () => {
      if (state.session.exam) openStartExamModal(state.session.exam.id);
    });

    $('retryExamBtn').addEventListener('click', () => {
      if (state.session.exam) {
        startExamSession(state.session.exam.id, 'taking', {
          studentName: state.session.studentName,
          studentClass: state.session.studentClass,
          instantCheck: state.session.instantCheck
        });
      }
    });

    $('printExamBtn').addEventListener('click', () => window.print());
    $('resultBackHomeBtn').addEventListener('click', () => switchView('lobby'));
    $('resultSolveMissingAiBtn').addEventListener('click', handleSolveMissingInExamView);

    $('reviewFilterPills').addEventListener('click', (e) => {
      const pill = e.target.closest('.filter-pill');
      if (!pill) return;
      state.session.reviewFilter = pill.dataset.filter;
      renderExamSession();
    });

    $('toggleAllExplanations').addEventListener('change', (e) => {
      state.session.showExplanations = e.target.checked;
      renderQuestionsList();
    });

    // Exam Comfort Controls (Auto-Next & Font Scale)
    $('autoNextQuestionCheck').addEventListener('change', (e) => {
      state.ui.autoNext = e.target.checked;
      localStorage.setItem('ederzota_auto_next', state.ui.autoNext ? '1' : '0');
    });

    $('fontDecreaseBtn').addEventListener('click', () => {
      state.ui.fontScaleIdx = Math.max(0, state.ui.fontScaleIdx - 1);
      applyExamFontScale();
    });
    $('fontResetBtn').addEventListener('click', () => {
      state.ui.fontScaleIdx = 1;
      applyExamFontScale();
    });
    $('fontIncreaseBtn').addEventListener('click', () => {
      state.ui.fontScaleIdx = Math.min(FONT_SCALES.length - 1, state.ui.fontScaleIdx + 1);
      applyExamFontScale();
    });

    // Long-Exam Editor Filters & Compact Toggle
    $('editorFilterPills').addEventListener('click', (e) => {
      const pill = e.target.closest('[data-ed-filter]');
      if (!pill) return;
      state.editor.filter = pill.dataset.edFilter;
      renderEditorQuestions();
    });

    $('editorToggleCompactBtn').addEventListener('click', () => {
      state.editor.compact = !state.editor.compact;
      renderEditorQuestions();
    });

    // Floating Quick-Scroll Dock Events
    $('scrollTopBtn').addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    $('scrollBottomBtn').addEventListener('click', () => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
    });
    $('jumpNextUnansweredBtn').addEventListener('click', jumpToNextUnansweredQuestion);

    window.addEventListener('scroll', updateScrollDock, { passive: true });
    window.addEventListener('resize', updateScrollDock, { passive: true });

    // Admin Login Gate
    $('adminLoginForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const inputPin = $('adminPinInput').value.trim();
      if (inputPin === getAdminPin()) {
        state.isAdminUnlocked = true;
        sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
        renderAdminView();
        showToast('Đã đăng nhập khu vực Quản trị Admin.', 'fa-solid fa-shield-halved');
      } else {
        $('adminLoginError').textContent = 'Mã PIN không chính xác. Mã PIN mặc định là 1234.';
        $('adminLoginError').classList.remove('hidden');
      }
    });

    $('lockAdminBtn').addEventListener('click', () => {
      state.isAdminUnlocked = false;
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      renderAdminView();
      showToast('Đã khóa phiên Quản trị Admin.', 'fa-solid fa-lock');
    });

    // Admin Tabs
    $('adminTabs').addEventListener('click', (e) => {
      const tab = e.target.closest('.admin-tab');
      if (!tab) return;
      switchAdminTab(tab.dataset.tab);
    });

    // Admin Tab 1: Exams Table Actions & Cloud Sync Buttons
    $('adminPullCloudBtn').addEventListener('click', (e) => {
      syncFromCloud({ silent: false, triggerBtn: e.currentTarget });
    });

    $('adminPushCloudBtn').addEventListener('click', (e) => {
      syncToCloud({ triggerBtn: e.currentTarget });
    });

    $('adminOpenCloudSettingsBtn').addEventListener('click', () => {
      switchAdminTab('settings');
    });

    $('adminNewExamBtn').addEventListener('click', () => {
      resetEditorForm();
      switchAdminTab('editor');
    });

    $('adminExamsTableWrap').addEventListener('click', (e) => {
      const aiBtn = e.target.closest('[data-admin-ai-solve]');
      if (aiBtn) {
        solveExamDirectlyFromAdminList(aiBtn.dataset.adminAiSolve, aiBtn);
        return;
      }

      const shareBtn = e.target.closest('[data-admin-share]');
      if (shareBtn) {
        handleShareExamLink(shareBtn.dataset.adminShare);
        return;
      }

      const editBtn = e.target.closest('[data-admin-edit]');
      if (editBtn) {
        loadExamIntoEditor(editBtn.dataset.adminEdit);
        return;
      }

      const expBtn = e.target.closest('[data-admin-export]');
      if (expBtn) {
        const exam = state.exams.find((ex) => ex.id === expBtn.dataset.adminExport);
        if (!exam) return;
        const blob = new Blob([JSON.stringify(exam, null, 2)], { type: 'application/json' });
        downloadBlob(blob, `EderZota_De_${exam.code || exam.id}.json`);
        showToast('Đã xuất tệp JSON cho đề thi.', 'fa-solid fa-download');
        return;
      }

      const delBtn = e.target.closest('[data-admin-delete]');
      if (delBtn) {
        const exam = state.exams.find((ex) => ex.id === delBtn.dataset.adminDelete);
        if (!exam) return;
        if (!confirm(`Xóa đề thi "${exam.title}" khỏi hệ thống?`)) return;
        state.exams = state.exams.filter((ex) => ex.id !== exam.id);
        saveExams();
        renderAdminExamsTab();
        showToast('Đã xóa đề thi.', 'fa-regular fa-trash-can');
        syncToCloud({ commitMessage: `EderZota: xóa đề thi "${exam.title}"`, silentIfUnconfigured: true });
      }
    });

    $('importJsonInput').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        const incoming = Array.isArray(parsed) ? parsed : [parsed];
        let added = 0;
        incoming.forEach((item) => {
          if (item && item.title && Array.isArray(item.questions) && item.questions.length) {
            state.exams.unshift({
              ...item,
              id: `imp-${Date.now()}-${Math.floor(Math.random() * 999)}`
            });
            added++;
          }
        });
        if (!added) throw new Error('Tệp JSON không chứa dữ liệu đề thi hợp lệ.');
        saveExams();
        renderAdminExamsTab();
        showToast(`Đã nhập thành công ${added} đề thi từ tệp JSON.`, 'fa-solid fa-file-import');
      } catch (err) {
        showToast(err.message || 'Lỗi đọc tệp JSON.', 'fa-solid fa-triangle-exclamation');
      }
    });

    $('restoreDefaultExamsBtn').addEventListener('click', () => {
      const defaults = cloneDeep(window.EDERZOTA_DEFAULT_EXAMS || []);
      let restored = 0;
      defaults.forEach((def) => {
        if (!state.exams.some((ex) => ex.id === def.id)) {
          state.exams.push(def);
          restored++;
        }
      });
      saveExams();
      renderAdminExamsTab();
      showToast(
        restored > 0 ? `Đã khôi phục ${restored} đề thi mẫu.` : 'Tất cả đề thi mẫu đã có sẵn trong hệ thống.',
        'fa-solid fa-rotate-left'
      );
    });

    // Admin Tab 2: Import Source Tabs (Word vs Text)
    $('importSourceTabs').addEventListener('click', (e) => {
      const tab = e.target.closest('.source-tab');
      if (!tab) return;
      const src = tab.dataset.source;
      document.querySelectorAll('#importSourceTabs .source-tab').forEach((t) => {
        t.classList.toggle('active', t.dataset.source === src);
      });
      $('sourceWordPanel').classList.toggle('hidden', src !== 'word');
      $('sourceTextPanel').classList.toggle('hidden', src !== 'text');
    });

    // Word Dropzone
    const dropzone = $('wordDropzone');
    const fileInput = $('wordFileInput');

    $('browseWordBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      fileInput.click();
    });
    $('extractPdfWithAiBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      if (state.editor.lastPdfFile) {
        handlePdfVisionExtraction(state.editor.lastPdfFile);
      }
    });
    dropzone.addEventListener('click', () => fileInput.click());

    ['dragenter', 'dragover'].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
      });
    });
    dropzone.addEventListener('drop', (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) handleWordFileUpload(file);
    });
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleWordFileUpload(file);
    });

    // Download Sample .docx Files
    $('dlSampleUnsolvedBtn').addEventListener('click', async () => {
      try {
        const blob = await window.EderZotaDocx.generateSampleDocxBlob('unsolved');
        downloadBlob(blob, 'EderZota_DeMau_ChuaCoDapAn_TestAI.docx');
        showToast('Đã tải file Word mẫu (chưa có đáp án). Hãy tải lên lại để thử Gemini AI!', 'fa-solid fa-file-word');
      } catch (err) {
        showToast(err.message, 'fa-solid fa-triangle-exclamation');
      }
    });

    $('dlSampleSolvedBtn').addEventListener('click', async () => {
      try {
        const blob = await window.EderZotaDocx.generateSampleDocxBlob('solved');
        downloadBlob(blob, 'EderZota_DeMau_CoDapAnGachChan.docx');
        showToast('Đã tải file Word mẫu chuẩn Azota (có gạch chân đáp án).', 'fa-solid fa-file-word');
      } catch (err) {
        showToast(err.message, 'fa-solid fa-triangle-exclamation');
      }
    });

    // Parse Raw Text
    $('parseRawTextBtn').addEventListener('click', () => {
      const raw = $('edRawText').value;
      const parsed = window.EderZotaDocx.parseRawText(raw);
      if (!parsed.questions.length) {
        showToast('Không nhận diện được câu hỏi nào. Dùng định dạng Câu 1: ... / A. B. C. D.', 'fa-solid fa-triangle-exclamation');
        return;
      }
      state.editor.questions = parsed.questions;
      renderEditorQuestions();
      showToast(`Đã phân tích ${parsed.stats.total} câu hỏi từ văn bản!`, 'fa-solid fa-bolt');
    });

    // Manual Add Question & Editor Delegation
    $('addManualQuestionBtn').addEventListener('click', () => {
      const nextNum = state.editor.questions.length + 1;
      state.editor.questions.push({
        id: `q-${Date.now()}-${nextNum}`,
        label: `Câu ${nextNum}`,
        text: '',
        options: [
          { key: 'A', text: '' },
          { key: 'B', text: '' },
          { key: 'C', text: '' },
          { key: 'D', text: '' }
        ],
        answer: '',
        standard: '',
        explanation: '',
        solvedByAI: false
      });
      renderEditorQuestions();
    });

    $('editorQuestionsList').addEventListener('input', (e) => {
      const target = e.target;
      if (target.dataset.edField) {
        const [idxStr, field] = target.dataset.edField.split(':');
        const q = state.editor.questions[Number(idxStr)];
        if (q) q[field] = target.value;
      } else if (target.dataset.edOpt) {
        const [idxStr, oIdxStr] = target.dataset.edOpt.split(':');
        const q = state.editor.questions[Number(idxStr)];
        if (q && q.options[Number(oIdxStr)]) {
          q.options[Number(oIdxStr)].text = target.value;
        }
      }
    });

    $('editorQuestionsList').addEventListener('click', (e) => {
      const ansBtn = e.target.closest('[data-ed-set-ans]');
      if (ansBtn) {
        const [idxStr, key] = ansBtn.dataset.edSetAns.split(':');
        const q = state.editor.questions[Number(idxStr)];
        if (q) {
          q.answer = q.answer === key ? '' : key;
          renderEditorQuestions();
        }
        return;
      }

      const delBtn = e.target.closest('[data-ed-del]');
      if (delBtn) {
        state.editor.questions.splice(Number(delBtn.dataset.edDel), 1);
        renderEditorQuestions();
        return;
      }

      const aiOneBtn = e.target.closest('[data-ed-ai-one]');
      if (aiOneBtn) {
        runEditorAiSingleQuestion(Number(aiOneBtn.dataset.edAiOne), aiOneBtn);
      }
    });

    $('solveMissingAiBtn').addEventListener('click', () => runEditorAiSolver('missing'));
    $('solveAllAiBtn').addEventListener('click', () => runEditorAiSolver('all'));
    $('editorResetBtn').addEventListener('click', resetEditorForm);
    $('editorCancelBtn').addEventListener('click', () => switchAdminTab('exams'));
    $('saveExamBtn').addEventListener('click', saveExamFromEditor);

    // Admin Tab 3: Results
    $('resultsExamFilter').addEventListener('change', renderAdminResultsTab);
    $('exportCsvBtn').addEventListener('click', exportResultsToCsv);

    // Admin Tab 4: Settings
    function bindPasswordToggle(btnId, inputId) {
      const btn = $(btnId);
      const inp = $(inputId);
      if (!btn || !inp) return;
      btn.addEventListener('click', () => {
        const icon = btn.querySelector('i');
        if (inp.type === 'password') {
          inp.type = 'text';
          if (icon) icon.className = 'fa-regular fa-eye-slash';
        } else {
          inp.type = 'password';
          if (icon) icon.className = 'fa-regular fa-eye';
        }
      });
    }

    bindPasswordToggle('toggleApiKeyVisBtn', 'geminiApiKeyInput');
    bindPasswordToggle('toggleGroqKeyVisBtn', 'groqApiKeyInput');
    bindPasswordToggle('toggleOpenRouterKeyVisBtn', 'openrouterApiKeyInput');

    if ($('aiAutoModelToggle')) {
      $('aiAutoModelToggle').addEventListener('change', () => {
        syncAutoModelControlUi();
      });
    }

    $('geminiModelSelect').addEventListener('change', () => {
      if ($('aiAutoModelToggle')) {
        $('aiAutoModelToggle').checked = $('geminiModelSelect').value === window.EderZotaAI.AUTO_MODEL_ID;
        syncAutoModelControlUi();
      }
    });

    function collectSettingsKeys() {
      return {
        gemini: ($('geminiApiKeyInput')?.value || '').trim(),
        groq: ($('groqApiKeyInput')?.value || '').trim(),
        openrouter: ($('openrouterApiKeyInput')?.value || '').trim()
      };
    }

    function resolveSelectedSettingsModel() {
      if ($('aiAutoModelToggle')?.checked) {
        return window.EderZotaAI.AUTO_MODEL_ID;
      }
      return $('geminiModelSelect').value || window.EderZotaAI.AUTO_MODEL_ID;
    }

    $('geminiSettingsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const keys = collectSettingsKeys();
      window.EderZotaAI.setProviderKey('gemini', keys.gemini);
      window.EderZotaAI.setProviderKey('groq', keys.groq);
      window.EderZotaAI.setProviderKey('openrouter', keys.openrouter);
      window.EderZotaAI.setModel(resolveSelectedSettingsModel());
      updateAiStatusIndicators();
      const modeText = window.EderZotaAI.isAutoMode() ? 'Chế độ Auto chọn model' : 'Cấu hình AI';
      showToast(`Đã lưu ${modeText} trên trình duyệt!`, 'fa-solid fa-circle-check');
    });

    $('clearGeminiKeyBtn').addEventListener('click', () => {
      window.EderZotaAI.setProviderKey('gemini', '');
      window.EderZotaAI.setProviderKey('groq', '');
      window.EderZotaAI.setProviderKey('openrouter', '');
      $('geminiApiKeyInput').value = '';
      if ($('groqApiKeyInput')) $('groqApiKeyInput').value = '';
      if ($('openrouterApiKeyInput')) $('openrouterApiKeyInput').value = '';
      $('geminiTestStatus').classList.add('hidden');
      updateAiStatusIndicators();
      showToast('Đã xóa toàn bộ API Key khỏi trình duyệt.', 'fa-regular fa-trash-can');
    });

    $('testGeminiBtn').addEventListener('click', async () => {
      const keys = collectSettingsKeys();
      const model = resolveSelectedSettingsModel();
      const statusEl = $('geminiTestStatus');
      const btn = $('testGeminiBtn');

      const hasAnyKey = Object.values(keys).some((k) => k.length >= 10);
      if (!hasAnyKey) {
        statusEl.className = 'settings-status err';
        statusEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Vui lòng dán ít nhất 1 API Key miễn phí (Gemini, Groq hoặc OpenRouter) trước.`;
        statusEl.classList.remove('hidden');
        return;
      }

      btn.disabled = true;
      statusEl.className = 'settings-status';
      statusEl.innerHTML =
        model === window.EderZotaAI.AUTO_MODEL_ID
          ? `<i class="fa-solid fa-spinner fa-spin"></i> Đang tự động kiểm tra và chọn model miễn phí tốt nhất...`
          : `<i class="fa-solid fa-spinner fa-spin"></i> Đang kiểm tra kết nối tới ${escapeHtml(model)}...`;
      statusEl.classList.remove('hidden');

      try {
        const res = await window.EderZotaAI.testConnection(keys, model);
        window.EderZotaAI.setProviderKey('gemini', keys.gemini);
        window.EderZotaAI.setProviderKey('groq', keys.groq);
        window.EderZotaAI.setProviderKey('openrouter', keys.openrouter);
        window.EderZotaAI.setModel(model);
        updateAiStatusIndicators();
        const pickedName = res?.usedModel?.shortName || model;
        const activeProvs = window.EderZotaAI
          .getConfiguredProviders(keys)
          .map((p) => window.EderZotaAI.PROVIDERS[p].shortName)
          .join(', ');
        statusEl.className = 'settings-status ok';
        statusEl.innerHTML =
          model === window.EderZotaAI.AUTO_MODEL_ID
            ? `<i class="fa-solid fa-circle-check"></i> Auto chọn thành công: <strong>${escapeHtml(pickedName)}</strong> (Đã sẵn sàng: ${escapeHtml(activeProvs)}). Cấu hình đã được lưu tự động!`
            : `<i class="fa-solid fa-circle-check"></i> Kết nối thành công với model <strong>${escapeHtml(pickedName)}</strong>! Khóa API đã được lưu tự động.`;
      } catch (err) {
        statusEl.className = 'settings-status err';
        statusEl.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> ${escapeHtml(err.message)}`;
      } finally {
        btn.disabled = false;
      }
    });

    $('adminPinChangeForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const newPin = $('newAdminPinInput').value.trim();
      if (newPin.length < 4) return;
      localStorage.setItem(KEYS.ADMIN_PIN, newPin);
      $('newAdminPinInput').value = '';
      showToast('Đã cập nhật mã PIN quản trị Admin!', 'fa-solid fa-key');
    });

    $('exportAllBackupBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state.exams, null, 2)], { type: 'application/json' });
      downloadBlob(blob, `EderZota_Backup_AllExams_${Date.now()}.json`);
      showToast('Đã tải xuống tệp sao lưu toàn bộ đề thi (JSON).', 'fa-solid fa-download');
    });

    $('exportCloudFileBtn').addEventListener('click', () => {
      const defaultIds = new Set((window.EDERZOTA_DEFAULT_EXAMS || []).map((e) => e.id));
      const customExams = state.exams.filter(
        (e) => e && Array.isArray(e.questions) && (!defaultIds.has(e.id) || e.updatedAt || e.questions.some((q) => q.solvedByAI))
      );
      const payload = {
        version: 1,
        updatedAt: new Date().toISOString(),
        exams: customExams
      };
      const blob = new Blob([JSON.stringify(payload, null, 2) + '\n'], { type: 'application/json' });
      downloadBlob(blob, 'exams-cloud.json');
      showToast('Đã tải file exams-cloud.json! Bạn có thể upload file này lên GitHub để mọi máy cùng thấy.', 'fa-solid fa-file-code');
    });

    // GitHub Cloud Sync Settings
    $('toggleGhTokenVisBtn').addEventListener('click', () => {
      const inp = $('ghTokenInput');
      const icon = $('toggleGhTokenVisBtn').querySelector('i');
      if (inp.type === 'password') {
        inp.type = 'text';
        icon.className = 'fa-regular fa-eye-slash';
      } else {
        inp.type = 'password';
        icon.className = 'fa-regular fa-eye';
      }
    });

    $('cloudSyncSettingsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      window.EderZotaCloud.saveConfig({
        owner: $('ghOwnerInput').value,
        repo: $('ghRepoInput').value,
        branch: $('ghBranchInput').value,
        file: $('ghFileInput').value,
        token: $('ghTokenInput').value
      });
      renderAdminCloudBanner();
      showToast('Đã lưu cấu hình Đồng bộ GitHub Cloud!', 'fa-solid fa-cloud-arrow-up');
    });

    $('clearGhTokenBtn').addEventListener('click', () => {
      const cfg = window.EderZotaCloud.getConfig();
      window.EderZotaCloud.saveConfig({ ...cfg, token: '' });
      $('ghTokenInput').value = '';
      $('cloudTestStatus').classList.add('hidden');
      renderAdminCloudBanner();
      showToast('Đã xóa GitHub Token khỏi trình duyệt.', 'fa-regular fa-trash-can');
    });

    $('testCloudBtn').addEventListener('click', async () => {
      const statusEl = $('cloudTestStatus');
      const btn = $('testCloudBtn');
      const cfg = {
        owner: $('ghOwnerInput').value.trim(),
        repo: $('ghRepoInput').value.trim(),
        branch: $('ghBranchInput').value.trim() || 'main',
        file: $('ghFileInput').value.trim() || 'exams-cloud.json',
        token: $('ghTokenInput').value.trim()
      };

      btn.disabled = true;
      statusEl.className = 'settings-status';
      statusEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang kiểm tra kết nối tới GitHub (${escapeHtml(cfg.owner)}/${escapeHtml(cfg.repo)})...`;
      statusEl.classList.remove('hidden');

      try {
        const res = await window.EderZotaCloud.testCloudConnection(cfg);
        window.EderZotaCloud.saveConfig(cfg);
        renderAdminCloudBanner();
        statusEl.className = 'settings-status ok';
        statusEl.innerHTML = `<i class="fa-solid fa-circle-check"></i> Kết nối thành công tới <strong>${escapeHtml(res.fullName)}</strong>! Đã lưu cấu hình tự động đồng bộ.`;
      } catch (err) {
        statusEl.className = 'settings-status err';
        statusEl.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> ${escapeHtml(err.message)}`;
      } finally {
        btn.disabled = false;
      }
    });

    $('settingsPushCloudBtn').addEventListener('click', async (e) => {
      window.EderZotaCloud.saveConfig({
        owner: $('ghOwnerInput').value,
        repo: $('ghRepoInput').value,
        branch: $('ghBranchInput').value,
        file: $('ghFileInput').value,
        token: $('ghTokenInput').value
      });
      await syncToCloud({ triggerBtn: e.currentTarget });
    });
  }

  // =========================================================================
  // Bootstrap
  // =========================================================================
  async function init() {
    const activatedFromHash = window.EderZotaAI.bootstrapKeyFromHash();
    loadStorage();
    bindEvents();
    updateAiStatusIndicators();
    switchView('lobby');

    if (activatedFromHash) {
      showToast('Đã tự động kích hoạt Gemini API Key trên trình duyệt này!', 'fa-solid fa-wand-magic-sparkles');
    }

    // 1. Check if opened via direct share link (#exam=...)
    if (window.EderZotaCloud) {
      const sharedExam = await window.EderZotaCloud.extractExamFromHash();
      if (sharedExam) {
        const idx = state.exams.findIndex((e) => e.id === sharedExam.id);
        if (idx === -1) {
          state.exams.unshift({ ...sharedExam, sourceType: 'shared' });
        } else {
          state.exams[idx] = { ...sharedExam, sourceType: 'shared' };
        }
        saveExams();
        renderLobby();
        showToast(`Đã nhận đề thi "${sharedExam.title}" từ link chia sẻ!`, 'fa-solid fa-share-nodes');
        openStartExamModal(sharedExam.id);
      }

      // 2. Automatically pull latest shared exams from GitHub Cloud (exams-cloud.json)
      syncFromCloud({ silent: true });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
