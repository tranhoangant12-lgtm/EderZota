/**
 * EderZota — Interactive Exam Engine (Azota-style)
 */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    CUSTOM_EXAMS: 'ederzota_custom_exams_v1',
    HISTORY: 'ederzota_history_v1',
    STUDENT: 'ederzota_student_v1'
  };

  const state = {
    exams: [],
    selectedExamId: 'vl-conhiet',
    selectedChapter: 'all',
    isShuffled: false,
    mode: 'lobby', // 'lobby' | 'exam' | 'result' | 'solution'
    activeQuestions: [],
    answers: {}, // { [questionId]: 'A' | 'B' | 'C' | 'D' }
    flagged: new Set(),
    instantCheck: false,
    studentName: '',
    studentClass: '',
    durationSeconds: 1800,
    remainingSeconds: 1800,
    elapsedSeconds: 0,
    timerId: null,
    reviewFilter: 'all',
    showExplanations: true
  };

  // DOM Cache
  const $ = (id) => document.getElementById(id);
  const el = {
    lobbyView: $('lobbyView'),
    examView: $('examView'),
    brandHomeBtn: $('brandHomeBtn'),
    topbarExamStatus: $('topbarExamStatus'),
    topbarExamTitle: $('topbarExamTitle'),
    topbarTimerPill: $('topbarTimerPill'),
    topbarTimerText: $('topbarTimerText'),
    topbarProgressPill: $('topbarProgressPill'),
    openCreateExamBtn: $('openCreateExamBtn'),
    sideCreateExamBtn: $('sideCreateExamBtn'),
    topbarSubmitBtn: $('topbarSubmitBtn'),
    topbarBackHomeBtn: $('topbarBackHomeBtn'),

    // Lobby
    lobbyExamCode: $('lobbyExamCode'),
    lobbyExamSubject: $('lobbyExamSubject'),
    lobbyExamTitle: $('lobbyExamTitle'),
    lobbyExamDesc: $('lobbyExamDesc'),
    lobbyQuestionCount: $('lobbyQuestionCount'),
    lobbyDuration: $('lobbyDuration'),
    lobbyChapterBox: $('lobbyChapterBox'),
    lobbyChapterPills: $('lobbyChapterPills'),
    studentNameInput: $('studentNameInput'),
    studentClassInput: $('studentClassInput'),
    shuffleQuestionsCheck: $('shuffleQuestionsCheck'),
    instantCheckMode: $('instantCheckMode'),
    startExamForm: $('startExamForm'),
    viewSolutionDirectBtn: $('viewSolutionDirectBtn'),
    examListContainer: $('examListContainer'),
    historyListContainer: $('historyListContainer'),
    clearHistoryBtn: $('clearHistoryBtn'),

    // Exam / Review
    resultBanner: $('resultBanner'),
    scoreRingWrap: $('scoreRingWrap'),
    resultScoreText: $('resultScoreText'),
    resultScoreLabel: $('resultScoreLabel'),
    resultModeBadge: $('resultModeBadge'),
    resultStudentBadge: $('resultStudentBadge'),
    resultHeading: $('resultHeading'),
    resultStats: $('resultStats'),
    statCorrect: $('statCorrect'),
    statWrong: $('statWrong'),
    statEmpty: $('statEmpty'),
    statTime: $('statTime'),
    retryExamBtn: $('retryExamBtn'),
    printExamBtn: $('printExamBtn'),
    resultBackHomeBtn: $('resultBackHomeBtn'),

    reviewToolbar: $('reviewToolbar'),
    reviewFilterPills: $('reviewFilterPills'),
    toggleAllExplanations: $('toggleAllExplanations'),

    sheetTitle: $('sheetTitle'),
    sheetSubtitle: $('sheetSubtitle'),
    sheetCodeBox: $('sheetCodeBox'),
    questionsContainer: $('questionsContainer'),

    // Sidebar / Mobile Drawer
    examSidebar: $('examSidebar'),
    sidebarBackdrop: $('sidebarBackdrop'),
    closePaletteBtn: $('closePaletteBtn'),
    sidebarTimerBox: $('sidebarTimerBox'),
    sidebarTimerDisplay: $('sidebarTimerDisplay'),
    sidebarProgressFill: $('sidebarProgressFill'),
    sidebarAnsweredCount: $('sidebarAnsweredCount'),
    sidebarFlaggedCount: $('sidebarFlaggedCount'),
    sidebarStudentName: $('sidebarStudentName'),
    paletteGrid: $('paletteGrid'),
    paletteLegend: document.querySelector('.palette-legend'),
    sidebarSubmitBtn: $('sidebarSubmitBtn'),
    sidebarSwitchToExamBtn: $('sidebarSwitchToExamBtn'),

    mobileBottomBar: $('mobileBottomBar'),
    openPaletteBtn: $('openPaletteBtn'),
    mobileProgressText: $('mobileProgressText'),
    mobileSubmitBtn: $('mobileSubmitBtn'),

    // Modals & Toast
    confirmSubmitModal: $('confirmSubmitModal'),
    confirmModalBody: $('confirmModalBody'),
    cancelSubmitBtn: $('cancelSubmitBtn'),
    confirmSubmitBtn: $('confirmSubmitBtn'),

    createExamModal: $('createExamModal'),
    closeCreateModalBtn: $('closeCreateModalBtn'),
    cancelCreateExamBtn: $('cancelCreateExamBtn'),
    createExamForm: $('createExamForm'),
    newExamTitle: $('newExamTitle'),
    newExamCode: $('newExamCode'),
    newExamDuration: $('newExamDuration'),
    newExamRaw: $('newExamRaw'),
    createExamError: $('createExamError'),

    toast: $('toast')
  };

  /* -------------------- UTILITIES -------------------- */
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatMathHtml(str) {
    return escapeHtml(str)
      .replace(/\^([0-9]+)/g, '<sup>$1</sup>')
      .replace(/([A-Za-zμ\)])_([A-Za-z0-9]{1,3})\b/g, '$1<sub>$2</sub>')
      .replace(/vec\(([A-Za-z]{1,2}(?:&#39;)?)\)/g, (_, sym) => {
        const plainLen = sym.replace('&#39;', "'").length;
        const wideClass = plainLen > 1 ? ' math-vec-wide' : '';
        return `<span class="math-vec${wideClass}">${sym}</span>`;
      });
  }

  function getExamCodeLabel(exam) {
    return exam.badgeCode || `Mã đề ${exam.code}`;
  }

  function getChaptersForExam(exam) {
    const map = new Map();
    (exam?.questions || []).forEach((q) => {
      if (!q.chapter) return;
      map.set(q.chapter, (map.get(q.chapter) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }

  function getScopedQuestions(exam) {
    if (!exam) return [];
    if (state.selectedChapter === 'all') return exam.questions.slice();
    const filtered = exam.questions.filter((q) => q.chapter === state.selectedChapter);
    return filtered.length ? filtered : exam.questions.slice();
  }

  function getScopedDurationMinutes(exam, scopedCount) {
    if (!exam || !exam.questions.length || scopedCount >= exam.questions.length) {
      return exam?.durationMinutes || 20;
    }
    return Math.max(5, Math.ceil((exam.durationMinutes * scopedCount) / exam.questions.length));
  }

  function formatTime(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add('hidden');
    }, 2600);
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage quota errors
    }
  }

  function getSelectedExam() {
    return state.exams.find((e) => e.id === state.selectedExamId) || state.exams[0];
  }

  /* -------------------- INIT & STORAGE -------------------- */
  function initExams() {
    const customExams = loadJson(STORAGE_KEYS.CUSTOM_EXAMS, []);
    state.exams = [...(window.EDERZOTA_DEFAULT_EXAMS || []), ...customExams];
    state.selectedExamId = state.exams[0]?.id || '';

    const savedStudent = loadJson(STORAGE_KEYS.STUDENT, { name: '', cls: '' });
    el.studentNameInput.value = savedStudent.name || '';
    el.studentClassInput.value = savedStudent.cls || '';
  }

  function saveStudentInfo() {
    state.studentName = el.studentNameInput.value.trim();
    state.studentClass = el.studentClassInput.value.trim();
    saveJson(STORAGE_KEYS.STUDENT, {
      name: state.studentName,
      cls: state.studentClass
    });
  }

  function getDisplayStudentName() {
    if (state.studentName && state.studentClass) {
      return `${state.studentName} (${state.studentClass})`;
    }
    return state.studentName || state.studentClass || 'Thí sinh tự do';
  }

  /* -------------------- LOBBY RENDERING -------------------- */
  function renderLobby() {
    const exam = getSelectedExam();
    if (!exam) return;

    const chapters = getChaptersForExam(exam);
    const hasSelectedChapter = chapters.some((c) => c.name === state.selectedChapter);
    if (!hasSelectedChapter) {
      state.selectedChapter = 'all';
    }

    const scopedQuestions = getScopedQuestions(exam);
    const scopedDuration = getScopedDurationMinutes(exam, scopedQuestions.length);

    el.lobbyExamCode.textContent = getExamCodeLabel(exam);
    el.lobbyExamSubject.textContent = exam.subject || 'Trắc nghiệm';
    el.lobbyExamTitle.textContent = exam.title;
    el.lobbyExamDesc.textContent = exam.description || '';
    el.lobbyQuestionCount.textContent = `${scopedQuestions.length} câu`;
    el.lobbyDuration.textContent = `${scopedDuration} phút`;

    // Render optional chapter scope pills
    if (chapters.length > 1) {
      el.lobbyChapterBox.classList.remove('hidden');
      const pillsHtml = [
        `<button type="button" class="chapter-pill ${state.selectedChapter === 'all' ? 'active' : ''}" data-chapter="all">Tất cả (${exam.questions.length} câu)</button>`,
        ...chapters.map((ch) => {
          const shortTitle = ch.name.split(':')[0].trim();
          const isActive = state.selectedChapter === ch.name ? 'active' : '';
          return `<button type="button" class="chapter-pill ${isActive}" data-chapter="${escapeHtml(ch.name)}" title="${escapeHtml(ch.name)}">${escapeHtml(shortTitle)} (${ch.count})</button>`;
        })
      ].join('');
      el.lobbyChapterPills.innerHTML = pillsHtml;
    } else {
      el.lobbyChapterBox.classList.add('hidden');
      el.lobbyChapterPills.innerHTML = '';
    }

    // Render exam list
    el.examListContainer.innerHTML = state.exams
      .map((item) => {
        const activeClass = item.id === exam.id ? 'active' : '';
        return `
          <button type="button" class="exam-list-item ${activeClass}" data-exam-id="${escapeHtml(item.id)}">
            <span class="exam-list-title">${escapeHtml(item.title)}</span>
            <span class="exam-list-meta">
              <span>${escapeHtml(getExamCodeLabel(item))}</span>
              <span>${item.questions.length} câu · ${item.durationMinutes}p</span>
            </span>
          </button>
        `;
      })
      .join('');

    // Render history
    renderHistory();
  }

  function renderHistory() {
    const history = loadJson(STORAGE_KEYS.HISTORY, []);
    if (!history.length) {
      el.clearHistoryBtn.classList.add('hidden');
      el.historyListContainer.innerHTML =
        '<p class="empty-hint">Chưa có lượt làm bài nào. Hãy chọn đề và bắt đầu nhé!</p>';
      return;
    }

    el.clearHistoryBtn.classList.remove('hidden');
    el.historyListContainer.innerHTML = history
      .slice(0, 6)
      .map((item) => {
        return `
          <div class="history-item">
            <div class="history-info">
              <div class="history-title">${escapeHtml(item.examTitle)} (Mã ${escapeHtml(item.examCode)})</div>
              <div class="history-sub">${escapeHtml(item.student)} · ${item.correct}/${item.total} câu · ${escapeHtml(item.date)}</div>
            </div>
            <span class="history-score">${escapeHtml(item.score)}</span>
          </div>
        `;
      })
      .join('');
  }

  /* -------------------- VIEW SWITCHING -------------------- */
  function setView(mode) {
    state.mode = mode;
    const isLobby = mode === 'lobby';

    el.lobbyView.classList.toggle('hidden', !isLobby);
    el.examView.classList.toggle('hidden', isLobby);
    el.topbarExamStatus.classList.toggle('hidden', isLobby);
    el.openCreateExamBtn.classList.toggle('hidden', !isLobby);
    el.topbarSubmitBtn.classList.toggle('hidden', mode !== 'exam');
    el.topbarBackHomeBtn.classList.toggle('hidden', isLobby || mode === 'exam');

    if (isLobby) {
      stopTimer();
      closeMobilePalette();
      renderLobby();
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  /* -------------------- START EXAM / SOLUTION -------------------- */
  function startExamSession(options = {}) {
    const exam = getSelectedExam();
    if (!exam) return;

    saveStudentInfo();
    stopTimer();

    const scoped = getScopedQuestions(exam);
    const shouldShuffle = options.shuffle ?? el.shuffleQuestionsCheck.checked;
    state.isShuffled = shouldShuffle;
    state.instantCheck = options.instantCheck ?? el.instantCheckMode.checked;
    state.activeQuestions = shouldShuffle ? shuffleArray(scoped) : scoped.slice();
    state.answers = {};
    state.flagged = new Set();
    state.durationSeconds = getScopedDurationMinutes(exam, scoped.length) * 60;
    state.remainingSeconds = state.durationSeconds;
    state.elapsedSeconds = 0;
    state.reviewFilter = 'all';
    state.showExplanations = true;

    setView('exam');
    setupExamChrome(exam);
    renderQuestions();
    renderPalette();
    updateProgressUI();
    startTimer();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openSolutionView() {
    const exam = getSelectedExam();
    if (!exam) return;

    saveStudentInfo();
    stopTimer();

    const scoped = getScopedQuestions(exam);
    state.isShuffled = false;
    state.activeQuestions = scoped.slice();
    state.answers = {};
    state.flagged = new Set();
    state.instantCheck = false;
    state.reviewFilter = 'all';
    state.showExplanations = true;

    setView('solution');
    setupExamChrome(exam);
    renderSolutionBanner(exam);
    renderQuestions();
    renderPalette();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setupExamChrome(exam) {
    const isExam = state.mode === 'exam';
    const isSolution = state.mode === 'solution';
    const isResult = state.mode === 'result';
    const codeLabel = getExamCodeLabel(exam);

    el.topbarExamTitle.textContent = `${exam.title} — ${codeLabel}`;
    el.sheetTitle.textContent = exam.title.toUpperCase();
    el.sheetCodeBox.textContent =
      state.selectedChapter !== 'all' ? state.selectedChapter.split(':')[0].trim() : codeLabel;
    el.sidebarStudentName.textContent = getDisplayStudentName();

    if (isExam) {
      el.sheetSubtitle.textContent = state.instantCheck
        ? 'Chế độ luyện tập: Đáp án và lời giải hiện ngay sau khi bạn chọn.'
        : 'Chọn 01 đáp án đúng nhất cho mỗi câu hỏi dưới đây.';
    } else if (isSolution) {
      el.sheetSubtitle.textContent =
        state.selectedChapter !== 'all'
          ? `Đáp án chuẩn và lời giải chi tiết — ${state.selectedChapter}.`
          : 'Đáp án chính xác và lời giải chi tiết cho toàn bộ câu hỏi trong đề.';
    } else {
      el.sheetSubtitle.textContent =
        'Xem lại bài làm của bạn cùng đáp án chuẩn và giải thích chi tiết.';
    }

    el.resultBanner.classList.toggle('hidden', isExam);
    el.reviewToolbar.classList.toggle('hidden', isExam);
    el.sidebarTimerBox.classList.toggle('hidden', !isExam);
    el.topbarTimerPill.classList.toggle('hidden', !isExam);
    el.topbarProgressPill.classList.toggle('hidden', !isExam);

    el.sidebarSubmitBtn.classList.toggle('hidden', !isExam);
    el.sidebarSwitchToExamBtn.classList.toggle('hidden', isExam);
    el.mobileSubmitBtn.classList.toggle('hidden', !isExam);

    // Filter pills visibility (hide correct/wrong/unanswered pills in pure solution mode)
    const filterButtons = el.reviewFilterPills.querySelectorAll('.filter-pill');
    filterButtons.forEach((btn) => {
      const f = btn.dataset.filter;
      btn.classList.toggle('hidden', isSolution && f !== 'all');
      btn.classList.toggle('active', f === 'all');
    });

    el.toggleAllExplanations.checked = state.showExplanations;

    // Mobile bottom bar button text
    if (!isExam) {
      el.mobileProgressText.textContent = `${state.activeQuestions.length} câu`;
    }
    if (isResult) {
      el.mobileSubmitBtn.classList.add('hidden');
    }

    if (el.paletteLegend) {
      if (isExam) {
        el.paletteLegend.innerHTML =
          '<span><i class="dot dot-idle"></i>Chưa làm</span>' +
          '<span><i class="dot dot-done"></i>Đã làm</span>' +
          '<span><i class="dot dot-flag"></i>Xem lại</span>';
      } else if (isSolution) {
        el.paletteLegend.innerHTML =
          '<span><i class="dot dot-correct"></i>Đã có đáp án &amp; lời giải</span>';
      } else {
        el.paletteLegend.innerHTML =
          '<span><i class="dot dot-correct"></i>Đúng</span>' +
          '<span><i class="dot dot-wrong"></i>Sai</span>' +
          '<span><i class="dot dot-idle"></i>Chưa làm</span>';
      }
    }
  }

  /* -------------------- TIMER -------------------- */
  function startTimer() {
    updateTimerDisplay();
    state.timerId = setInterval(() => {
      state.remainingSeconds -= 1;
      state.elapsedSeconds += 1;
      updateTimerDisplay();
      if (state.remainingSeconds <= 0) {
        stopTimer();
        showToast('Hết giờ làm bài! Hệ thống tự động nộp bài.');
        finalizeSubmit();
      }
    }, 1000);
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function updateTimerDisplay() {
    const formatted = formatTime(state.remainingSeconds);
    el.topbarTimerText.textContent = formatted;
    el.sidebarTimerDisplay.textContent = formatted;

    const isLow = state.remainingSeconds <= 120;
    el.topbarTimerPill.classList.toggle('warning', isLow);
    el.sidebarTimerDisplay.classList.toggle('warning', isLow);
  }

  /* -------------------- QUESTIONS RENDERING -------------------- */
  function getQuestionOutcome(q) {
    const chosen = state.answers[q.id];
    if (!chosen) return 'unanswered';
    return chosen === q.answer ? 'correct' : 'wrong';
  }

  function renderQuestions() {
    const isExam = state.mode === 'exam';
    const isResult = state.mode === 'result';
    const isSolution = state.mode === 'solution';

    const visibleQuestions = state.activeQuestions.filter((q) => {
      if (!isResult || state.reviewFilter === 'all') return true;
      return getQuestionOutcome(q) === state.reviewFilter;
    });

    if (!visibleQuestions.length) {
      el.questionsContainer.innerHTML = `
        <div class="card question-card" style="text-align:center; padding: 36px 20px;">
          <p style="margin:0; color: var(--text-muted);">Không có câu hỏi nào trong mục lọc này.</p>
        </div>
      `;
      return;
    }

    const chapterCounts = new Map();
    visibleQuestions.forEach((q) => {
      if (q.chapter) chapterCounts.set(q.chapter, (chapterCounts.get(q.chapter) || 0) + 1);
    });
    let lastRenderedChapter = null;

    el.questionsContainer.innerHTML = visibleQuestions
      .map((q) => {
        const chosen = state.answers[q.id];
        const isFlagged = state.flagged.has(q.id);
        const revealInstant = isExam && state.instantCheck && Boolean(chosen);
        const showAnswer = isResult || isSolution || revealInstant;
        const outcome = getQuestionOutcome(q);

        let chapterHeaderHtml = '';
        if (q.chapter && !state.isShuffled && q.chapter !== lastRenderedChapter) {
          lastRenderedChapter = q.chapter;
          const cnt = chapterCounts.get(q.chapter) || 0;
          chapterHeaderHtml = `
            <div class="chapter-divider">
              <span class="chapter-divider-title">${escapeHtml(q.chapter)}</span>
              <span class="chapter-divider-count">${cnt} câu</span>
            </div>
          `;
        }

        let cardClass = 'question-card';
        if (isExam && isFlagged) cardClass += ' is-flagged';
        if (isResult || revealInstant) {
          cardClass += ` state-${outcome}`;
        } else if (isSolution) {
          cardClass += ' state-correct';
        }

        // Right-side header tag or flag button
        let headRightHtml = '';
        if (isExam) {
          headRightHtml = `
            <button type="button" class="flag-btn ${isFlagged ? 'flagged' : ''}" data-flag-id="${escapeHtml(q.id)}" title="Đánh dấu xem lại">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="${isFlagged ? 'currentColor' : 'none'}" aria-hidden="true">
                <path d="M5 4V21M5 4H18L15.5 9.5L18 15H5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span>${isFlagged ? 'Đã đánh dấu' : 'Xem lại'}</span>
            </button>
          `;
        } else if (isSolution) {
          headRightHtml = `<span class="question-result-tag tag-answer">Đáp án: ${escapeHtml(q.answer)}</span>`;
        } else if (isResult) {
          if (outcome === 'correct') {
            headRightHtml = `<span class="question-result-tag tag-correct">Đúng (${escapeHtml(q.answer)})</span>`;
          } else if (outcome === 'wrong') {
            headRightHtml = `<span class="question-result-tag tag-wrong">Sai · Đáp án ${escapeHtml(q.answer)}</span>`;
          } else {
            headRightHtml = `<span class="question-result-tag tag-answer">Chưa làm · Đáp án ${escapeHtml(q.answer)}</span>`;
          }
        }

        const optionsHtml = q.options
          .map((opt) => {
            let optClass = 'option-btn';
            if (showAnswer) {
              if (opt.key === q.answer) {
                optClass += ' is-correct';
              } else if (chosen === opt.key && opt.key !== q.answer) {
                optClass += ' is-wrong';
              }
            } else if (chosen === opt.key) {
              optClass += ' selected';
            }

            const disabledAttr = !isExam ? 'disabled' : '';
            return `
              <button
                type="button"
                class="${optClass}"
                data-q-id="${escapeHtml(q.id)}"
                data-opt-key="${escapeHtml(opt.key)}"
                ${disabledAttr}
              >
                <span class="option-key">${escapeHtml(opt.key)}</span>
                <span class="option-text">${formatMathHtml(opt.text)}</span>
              </button>
            `;
          })
          .join('');

        const showExpBox = showAnswer && state.showExplanations && q.explanation;
        const explanationHtml = showExpBox
          ? `
            <div class="explanation-box">
              <div class="explanation-head">
                <span class="explanation-title">Lời giải chi tiết — Chọn ${escapeHtml(q.answer)}</span>
                ${q.standard ? `<span class="explanation-std">${escapeHtml(q.standard)}</span>` : ''}
              </div>
              <div>${formatMathHtml(q.explanation)}</div>
            </div>
          `
          : '';

        const shuffledChapterChip =
          q.chapter && state.isShuffled
            ? `<div class="question-chapter-chip">${escapeHtml(q.chapter)}</div>`
            : '';

        return `
          ${chapterHeaderHtml}
          <article class="${cardClass}" id="card-${escapeHtml(q.id)}">
            ${shuffledChapterChip}
            <div class="question-head">
              <div class="question-text-wrap">
                <span class="question-num">${escapeHtml(q.label)}:</span>${formatMathHtml(q.text)}
              </div>
              ${headRightHtml}
            </div>
            <div class="options-grid">
              ${optionsHtml}
            </div>
            ${explanationHtml}
          </article>
        `;
      })
      .join('');
  }

  /* -------------------- PALETTE & PROGRESS -------------------- */
  function renderPalette() {
    const isExam = state.mode === 'exam';
    const isResult = state.mode === 'result';
    const isSolution = state.mode === 'solution';

    el.paletteGrid.innerHTML = state.activeQuestions
      .map((q, idx) => {
        const chosen = state.answers[q.id];
        const isFlagged = state.flagged.has(q.id);
        let cls = 'palette-btn';
        let subText = '';

        if (isExam) {
          if (chosen) {
            if (state.instantCheck) {
              cls += chosen === q.answer ? ' p-correct' : ' p-wrong';
            } else {
              cls += ' answered';
            }
            subText = chosen;
          }
          if (isFlagged) cls += ' flagged';
        } else if (isSolution) {
          cls += ' p-correct';
          subText = q.answer;
        } else if (isResult) {
          if (chosen === q.answer) {
            cls += ' p-correct';
            subText = chosen;
          } else if (chosen) {
            cls += ' p-wrong';
            subText = chosen;
          } else {
            subText = q.answer;
          }
        }

        // Compact short number matching original exam numbering (e.g. 1, 33, 115, 154)
        const shortNum = q.shortNum || String(idx + 1);
        return `
          <button type="button" class="${cls}" data-jump-id="${escapeHtml(q.id)}" title="${escapeHtml(q.label)}">
            <span>${escapeHtml(shortNum)}</span>
            ${subText ? `<span class="p-ans">${escapeHtml(subText)}</span>` : ''}
          </button>
        `;
      })
      .join('');
  }

  function updateProgressUI() {
    const total = state.activeQuestions.length;
    const answered = Object.keys(state.answers).length;
    const pct = total ? Math.round((answered / total) * 100) : 0;

    el.topbarProgressPill.textContent = `${answered}/${total}`;
    el.sidebarAnsweredCount.textContent = `${answered}/${total}`;
    el.sidebarFlaggedCount.textContent = `Đánh dấu: ${state.flagged.size}`;
    el.sidebarProgressFill.style.width = `${pct}%`;
    el.mobileProgressText.textContent = `${answered}/${total}`;
  }

  /* -------------------- SUBMIT & GRADING -------------------- */
  function openSubmitConfirm() {
    const total = state.activeQuestions.length;
    const answered = Object.keys(state.answers).length;
    const remaining = total - answered;

    if (remaining > 0) {
      el.confirmModalBody.textContent = `Bạn mới hoàn thành ${answered}/${total} câu (còn ${remaining} câu chưa chọn đáp án). Bạn có chắc chắn muốn nộp bài không?`;
    } else {
      el.confirmModalBody.textContent = `Bạn đã trả lời đủ ${total}/${total} câu hỏi. Xác nhận nộp bài để xem điểm và lời giải chi tiết?`;
    }
    el.confirmSubmitModal.classList.remove('hidden');
  }

  function closeSubmitConfirm() {
    el.confirmSubmitModal.classList.add('hidden');
  }

  function finalizeSubmit() {
    closeSubmitConfirm();
    closeMobilePalette();
    stopTimer();

    const exam = getSelectedExam();
    const total = state.activeQuestions.length;
    let correct = 0;
    let wrong = 0;
    let empty = 0;

    state.activeQuestions.forEach((q) => {
      const chosen = state.answers[q.id];
      if (!chosen) empty += 1;
      else if (chosen === q.answer) correct += 1;
      else wrong += 1;
    });

    const rawScore = total ? (correct / total) * 10 : 0;
    const scoreStr = rawScore.toFixed(2).replace(/\.00$/, '.0');

    setView('result');
    setupExamChrome(exam);

    el.scoreRingWrap.classList.remove('solution-mode');
    el.resultScoreText.textContent = scoreStr;
    el.resultScoreLabel.textContent = 'Điểm hệ 10';
    el.resultModeBadge.textContent = 'Kết quả bài làm';
    el.resultStudentBadge.textContent = getDisplayStudentName();

    if (rawScore >= 9) el.resultHeading.textContent = 'Xuất sắc! Bạn đã nắm rất vững kiến thức.';
    else if (rawScore >= 7.5) el.resultHeading.textContent = 'Làm bài rất tốt!';
    else if (rawScore >= 5) el.resultHeading.textContent = 'Đạt yêu cầu — Xem lại các câu sai bên dưới nhé.';
    else el.resultHeading.textContent = 'Cần ôn tập thêm — Hãy xem kỹ lời giải chi tiết!';

    el.resultStats.classList.remove('hidden');
    el.statCorrect.textContent = String(correct);
    el.statWrong.textContent = String(wrong);
    el.statEmpty.textContent = String(empty);
    el.statTime.textContent = `Thời gian: ${formatTime(state.elapsedSeconds)}`;

    // Save to history
    const history = loadJson(STORAGE_KEYS.HISTORY, []);
    const now = new Date();
    const dateStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} ${now.getDate()}/${now.getMonth() + 1}`;
    history.unshift({
      examId: exam.id,
      examTitle: exam.title,
      examCode: exam.code,
      student: getDisplayStudentName(),
      correct,
      total,
      score: scoreStr,
      date: dateStr
    });
    saveJson(STORAGE_KEYS.HISTORY, history.slice(0, 20));

    renderQuestions();
    renderPalette();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderSolutionBanner(exam) {
    const count = state.activeQuestions.length;
    el.scoreRingWrap.classList.add('solution-mode');
    el.resultScoreText.textContent = `${count}/${count}`;
    el.resultScoreLabel.textContent = 'Đã giải đủ';
    el.resultModeBadge.textContent = 'Đáp án & Lời giải chi tiết';
    el.resultStudentBadge.textContent =
      state.selectedChapter !== 'all' ? state.selectedChapter.split(':')[0].trim() : getExamCodeLabel(exam);
    el.resultHeading.textContent = `Bảng đáp án chuẩn — ${exam.title}`;
    el.resultStats.classList.add('hidden');
  }

  /* -------------------- MOBILE PALETTE DRAWER -------------------- */
  function openMobilePalette() {
    el.examSidebar.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeMobilePalette() {
    el.examSidebar.classList.remove('open');
    document.body.style.overflow = '';
  }

  /* -------------------- QUICK EXAM IMPORTER -------------------- */
  function parseRawExamText(raw) {
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const questions = [];
    let current = null;

    const qRegex = /^(Câu\s+\d+(?:\s*\([^)]*\))?)\s*[:.]\s*(.+)$/i;
    const optRegex = /^(\*?)\s*([A-D])\s*[.)]\s*(.+)$/i;
    const expRegex = /^(?:Giải\s*thích|Lời\s*giải|Hướng\s*dẫn)\s*[:.]\s*(.+)$/i;

    for (const line of lines) {
      const qMatch = line.match(qRegex);
      if (qMatch) {
        if (current) questions.push(current);
        current = {
          id: `cq-${Date.now()}-${questions.length + 1}`,
          label: qMatch[1],
          text: qMatch[2].trim(),
          options: [],
          answer: '',
          explanation: ''
        };
        continue;
      }

      if (!current) continue;

      const expMatch = line.match(expRegex);
      if (expMatch) {
        current.explanation = expMatch[1].trim();
        continue;
      }

      const optMatch = line.match(optRegex);
      if (optMatch) {
        const isCorrect = optMatch[1] === '*';
        const key = optMatch[2].toUpperCase();
        const text = optMatch[3].trim();
        current.options.push({ key, text });
        if (isCorrect) current.answer = key;
        continue;
      }

      // Append continuation line to explanation or question text
      if (current.explanation) {
        current.explanation += ' ' + line;
      } else if (current.options.length === 0) {
        current.text += ' ' + line;
      }
    }

    if (current) questions.push(current);

    return questions.filter((q) => q.options.length >= 2);
  }

  function openCreateModal() {
    el.createExamError.classList.add('hidden');
    el.createExamModal.classList.remove('hidden');
    el.newExamTitle.focus();
  }

  function closeCreateModal() {
    el.createExamModal.classList.add('hidden');
  }

  function handleCreateExamSubmit(e) {
    e.preventDefault();
    const title = el.newExamTitle.value.trim();
    const code = el.newExamCode.value.trim() || '101';
    const duration = Math.max(1, parseInt(el.newExamDuration.value, 10) || 15);
    const raw = el.newExamRaw.value.trim();

    const parsed = parseRawExamText(raw);
    if (!parsed.length) {
      el.createExamError.textContent =
        'Chưa nhận diện được câu hỏi hợp lệ. Hãy nhập theo dạng "Câu 1: ..." và các dòng đáp án "A. ...", "B. ...".';
      el.createExamError.classList.remove('hidden');
      return;
    }

    // Default answer to A if user forgot '*'
    parsed.forEach((q) => {
      if (!q.answer) q.answer = q.options[0].key;
    });

    const newExam = {
      id: `custom-${Date.now()}`,
      title,
      code,
      subject: 'Đề tự tạo',
      durationMinutes: duration,
      description: `Đề tự tạo gồm ${parsed.length} câu hỏi, thời gian làm bài ${duration} phút.`,
      questions: parsed
    };

    const customExams = loadJson(STORAGE_KEYS.CUSTOM_EXAMS, []);
    customExams.unshift(newExam);
    saveJson(STORAGE_KEYS.CUSTOM_EXAMS, customExams);

    state.exams = [...(window.EDERZOTA_DEFAULT_EXAMS || []), ...customExams];
    state.selectedExamId = newExam.id;

    el.createExamForm.reset();
    el.newExamCode.value = '101';
    el.newExamDuration.value = '15';
    closeCreateModal();
    setView('lobby');
    showToast(`Đã tạo thành công "${title}" (${parsed.length} câu)!`);
  }

  /* -------------------- EVENT BINDINGS -------------------- */
  function bindEvents() {
    // Home navigation
    const goHome = () => {
      if (state.mode === 'exam' && Object.keys(state.answers).length > 0) {
        if (!window.confirm('Bạn đang làm bài thi. Rời khỏi trang sẽ hủy tiến độ hiện tại?')) {
          return;
        }
      }
      setView('lobby');
    };

    el.brandHomeBtn.addEventListener('click', goHome);
    el.topbarBackHomeBtn.addEventListener('click', goHome);
    el.resultBackHomeBtn.addEventListener('click', () => setView('lobby'));

    // Start exam & Direct solution
    el.startExamForm.addEventListener('submit', (e) => {
      e.preventDefault();
      startExamSession();
    });

    el.viewSolutionDirectBtn.addEventListener('click', openSolutionView);

    // Exam list selection
    el.examListContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-exam-id]');
      if (!btn) return;
      state.selectedExamId = btn.dataset.examId;
      state.selectedChapter = 'all';
      renderLobby();
    });

    // Chapter scope selection
    el.lobbyChapterPills.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-chapter]');
      if (!pill) return;
      state.selectedChapter = pill.dataset.chapter;
      renderLobby();
    });

    // Clear history
    el.clearHistoryBtn.addEventListener('click', () => {
      saveJson(STORAGE_KEYS.HISTORY, []);
      renderHistory();
      showToast('Đã xóa lịch sử làm bài.');
    });

    // Answer selection & flagging (Event Delegation)
    el.questionsContainer.addEventListener('click', (e) => {
      const flagBtn = e.target.closest('[data-flag-id]');
      if (flagBtn && state.mode === 'exam') {
        const qId = flagBtn.dataset.flagId;
        if (state.flagged.has(qId)) state.flagged.delete(qId);
        else state.flagged.add(qId);
        renderQuestions();
        renderPalette();
        updateProgressUI();
        return;
      }

      const optBtn = e.target.closest('[data-q-id][data-opt-key]');
      if (!optBtn || state.mode !== 'exam') return;

      const qId = optBtn.dataset.qId;
      const optKey = optBtn.dataset.optKey;
      state.answers[qId] = optKey;

      renderQuestions();
      renderPalette();
      updateProgressUI();
    });

    // Palette jump
    el.paletteGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-jump-id]');
      if (!btn) return;
      const target = document.getElementById(`card-${btn.dataset.jumpId}`);
      closeMobilePalette();
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (state.mode === 'result' && state.reviewFilter !== 'all') {
        // Reset filter so user can jump to the question
        state.reviewFilter = 'all';
        el.reviewFilterPills.querySelectorAll('.filter-pill').forEach((p) => {
          p.classList.toggle('active', p.dataset.filter === 'all');
        });
        renderQuestions();
        const refreshed = document.getElementById(`card-${btn.dataset.jumpId}`);
        refreshed?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    // Submit buttons
    el.topbarSubmitBtn.addEventListener('click', openSubmitConfirm);
    el.sidebarSubmitBtn.addEventListener('click', openSubmitConfirm);
    el.mobileSubmitBtn.addEventListener('click', openSubmitConfirm);
    el.cancelSubmitBtn.addEventListener('click', closeSubmitConfirm);
    el.confirmSubmitBtn.addEventListener('click', finalizeSubmit);

    // Switch to exam from solution/result
    el.retryExamBtn.addEventListener('click', () => startExamSession({ shuffle: false }));
    el.sidebarSwitchToExamBtn.addEventListener('click', () => {
      closeMobilePalette();
      startExamSession({ shuffle: false });
    });

    // Print
    el.printExamBtn.addEventListener('click', () => window.print());

    // Review filters
    el.reviewFilterPills.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-filter]');
      if (!pill) return;
      state.reviewFilter = pill.dataset.filter;
      el.reviewFilterPills.querySelectorAll('.filter-pill').forEach((p) => {
        p.classList.toggle('active', p === pill);
      });
      renderQuestions();
    });

    el.toggleAllExplanations.addEventListener('change', () => {
      state.showExplanations = el.toggleAllExplanations.checked;
      renderQuestions();
    });

    // Mobile drawer
    el.openPaletteBtn.addEventListener('click', openMobilePalette);
    el.closePaletteBtn.addEventListener('click', closeMobilePalette);
    el.sidebarBackdrop.addEventListener('click', closeMobilePalette);

    // Create exam modal
    el.openCreateExamBtn.addEventListener('click', openCreateModal);
    el.sideCreateExamBtn.addEventListener('click', openCreateModal);
    el.closeCreateModalBtn.addEventListener('click', closeCreateModal);
    el.cancelCreateExamBtn.addEventListener('click', closeCreateModal);
    el.createExamForm.addEventListener('submit', handleCreateExamSubmit);

    // Close modals on Escape or overlay click
    [el.confirmSubmitModal, el.createExamModal].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeSubmitConfirm();
        closeCreateModal();
        closeMobilePalette();
      }
    });
  }

  /* -------------------- BOOTSTRAP -------------------- */
  initExams();
  bindEvents();
  setView('lobby');
})();
