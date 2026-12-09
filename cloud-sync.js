/**
 * EderZota — Multi-Device Cloud Sync (GitHub Repository) & Shareable Exam Link Module
 *
 * Solves cross-device visibility for static GitHub Pages deployments:
 * 1. GitHub Cloud Sync:
 *    - Any device (Machine 2 / Students) automatically fetches `exams-cloud.json`
 *      from GitHub Raw (with local fallback) — ZERO login or token needed!
 *    - Admin (Machine 1) configures a GitHub Personal Access Token once in Settings
 *      (stored ONLY in browser localStorage) to auto-publish new/edited/deleted
 *      exams directly to `exams-cloud.json` via GitHub Contents API.
 * 2. Direct Share Link (Zero-Token Fallback):
 *    - Compresses any exam into a URL hash `#exam=...` using native gzip/base64url.
 *    - Opening that link on Machine 2 automatically imports and opens the exam!
 */

(function () {
  const SYNC_KEYS = {
    OWNER: 'ederzota_gh_owner',
    REPO: 'ederzota_gh_repo',
    BRANCH: 'ederzota_gh_branch',
    FILE: 'ederzota_gh_file',
    TOKEN: 'ederzota_gh_token',
    LAST_SYNC: 'ederzota_gh_last_sync'
  };

  function detectDefaultRepo() {
    let owner = 'tranhoangant12-lgtm';
    let repo = 'EderZota';
    try {
      const host = window.location.hostname || '';
      if (host.endsWith('.github.io')) {
        owner = host.replace('.github.io', '');
        const seg = (window.location.pathname || '').split('/').filter(Boolean)[0];
        if (seg) repo = seg;
      }
    } catch (_) {
      // keep defaults
    }
    return { owner, repo, branch: 'main', file: 'exams-cloud.json' };
  }

  function getConfig() {
    const def = detectDefaultRepo();
    return {
      owner: (localStorage.getItem(SYNC_KEYS.OWNER) || def.owner).trim(),
      repo: (localStorage.getItem(SYNC_KEYS.REPO) || def.repo).trim(),
      branch: (localStorage.getItem(SYNC_KEYS.BRANCH) || def.branch).trim(),
      file: (localStorage.getItem(SYNC_KEYS.FILE) || def.file).trim(),
      token: (localStorage.getItem(SYNC_KEYS.TOKEN) || '').trim()
    };
  }

  function saveConfig({ owner, repo, branch, file, token }) {
    const def = detectDefaultRepo();
    localStorage.setItem(SYNC_KEYS.OWNER, (owner || def.owner).trim());
    localStorage.setItem(SYNC_KEYS.REPO, (repo || def.repo).trim());
    localStorage.setItem(SYNC_KEYS.BRANCH, (branch || def.branch).trim());
    localStorage.setItem(SYNC_KEYS.FILE, (file || def.file).trim());
    const cleanToken = (token || '').trim();
    if (cleanToken) {
      localStorage.setItem(SYNC_KEYS.TOKEN, cleanToken);
    } else {
      localStorage.removeItem(SYNC_KEYS.TOKEN);
    }
  }

  function isWriteConfigured() {
    const cfg = getConfig();
    return Boolean(cfg.owner && cfg.repo && cfg.token);
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function base64ToUtf8(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  function bytesToBase64Url(bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(b64url) {
    const pad = b64url.length % 4 === 0 ? '' : '='.repeat(4 - (b64url.length % 4));
    const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + pad;
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Fetch shared exams from GitHub Cloud (works on ANY machine with zero token!)
   * Tries GitHub Raw first for near-instant updates, falls back to local relative file.
   */
  async function fetchCloudExams() {
    const cfg = getConfig();
    const ts = Date.now();
    const urls = [];

    if (cfg.owner && cfg.repo) {
      urls.push(
        `https://raw.githubusercontent.com/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/${encodeURIComponent(cfg.branch)}/${cfg.file}?t=${ts}`
      );
    }
    urls.push(`./${cfg.file}?t=${ts}`);

    let lastErr = null;
    for (const url of urls) {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) continue;
        const data = await res.json();
        const exams = Array.isArray(data)
          ? data
          : Array.isArray(data?.exams)
          ? data.exams
          : [];
        const valid = exams.filter((e) => e && typeof e === 'object' && Array.isArray(e.questions));
        localStorage.setItem(SYNC_KEYS.LAST_SYNC, new Date().toISOString());
        return {
          ok: true,
          exams: valid,
          updatedAt: data?.updatedAt || null,
          source: url.startsWith('https://raw.githubusercontent.com') ? 'github' : 'local'
        };
      } catch (err) {
        lastErr = err;
      }
    }

    return {
      ok: false,
      exams: [],
      error: lastErr?.message || 'Không thể tải danh sách đề đồng bộ từ máy chủ.'
    };
  }

  /**
   * Publish custom/admin exams to GitHub repository `exams-cloud.json`
   * Uses GitHub REST Contents API (requires Admin's GitHub PAT stored in localStorage).
   */
  async function pushExamsToCloud(allExams, commitMessage) {
    const cfg = getConfig();
    if (!cfg.owner || !cfg.repo) {
      throw new Error('Chưa cấu hình GitHub Owner / Repository trong phần Đồng bộ Cloud.');
    }
    if (!cfg.token) {
      throw new Error('Chưa nhập GitHub Token (PAT). Vào Admin -> Cài đặt -> Đồng bộ Cloud GitHub để nhập Token.');
    }

    // Store all non-builtin exams (and any builtin exams that were modified/AI-solved)
    const defaultIds = new Set((window.EDERZOTA_DEFAULT_EXAMS || []).map((e) => e.id));
    const examsToPublish = allExams.filter((e) => {
      if (!e || !Array.isArray(e.questions)) return false;
      if (!defaultIds.has(e.id)) return true;
      return Boolean(e.updatedAt || e.questions.some((q) => q.solvedByAI));
    });

    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${cfg.file}`;
    const headers = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cfg.token}`,
      'X-GitHub-Api-Version': '2022-11-28'
    };

    // 1. Get existing file SHA (if it exists)
    let sha = undefined;
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(cfg.branch)}&t=${Date.now()}`, {
      headers,
      cache: 'no-store'
    });

    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    } else if (getRes.status === 401 || getRes.status === 403) {
      throw new Error('GitHub Token không hợp lệ hoặc thiếu quyền ghi nội dung (Contents: Read and write).');
    } else if (getRes.status !== 404) {
      const errData = await getRes.json().catch(() => ({}));
      throw new Error(errData?.message || `Lỗi GitHub API (HTTP ${getRes.status})`);
    }

    // 2. PUT updated exams-cloud.json
    const payloadObj = {
      version: 1,
      updatedAt: new Date().toISOString(),
      exams: examsToPublish
    };

    const contentBase64 = utf8ToBase64(JSON.stringify(payloadObj, null, 2) + '\n');

    const putBody = {
      message: commitMessage || `EderZota Cloud Sync: cập nhật ${examsToPublish.length} đề thi`,
      content: contentBase64,
      branch: cfg.branch
    };
    if (sha) putBody.sha = sha;

    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers: {
        ...headers,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(putBody)
    });

    const putData = await putRes.json().catch(() => ({}));
    if (!putRes.ok) {
      if (putRes.status === 401 || putRes.status === 403) {
        throw new Error('GitHub Token không có quyền ghi vào repository. Hãy cấp quyền "Contents: Read and write" (Fine-grained PAT) hoặc scope "repo".');
      }
      throw new Error(`Không thể đẩy lên GitHub: ${putData?.message || `HTTP ${putRes.status}`}`);
    }

    localStorage.setItem(SYNC_KEYS.LAST_SYNC, new Date().toISOString());
    return {
      ok: true,
      count: examsToPublish.length,
      commitSha: putData?.commit?.sha || ''
    };
  }

  /**
   * Test GitHub Token & Repository write permission
   */
  async function testCloudConnection(overrideCfg) {
    const cfg = { ...getConfig(), ...(overrideCfg || {}) };
    if (!cfg.owner || !cfg.repo) {
      throw new Error('Vui lòng nhập GitHub Owner và tên Repository.');
    }
    if (!cfg.token) {
      throw new Error('Vui lòng nhập GitHub Personal Access Token.');
    }

    const res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${cfg.token}`,
          'X-GitHub-Api-Version': '2022-11-28'
        },
        cache: 'no-store'
      }
    );

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401) throw new Error('GitHub Token không hợp lệ hoặc đã hết hạn.');
      if (res.status === 404) throw new Error(`Không tìm thấy repository ${cfg.owner}/${cfg.repo} hoặc Token không có quyền truy cập.`);
      throw new Error(data?.message || `HTTP ${res.status}`);
    }

    if (data?.permissions && data.permissions.push === false) {
      throw new Error('Token chỉ có quyền đọc, chưa có quyền ghi (push / Contents: Read and write).');
    }

    return {
      ok: true,
      fullName: data.full_name || `${cfg.owner}/${cfg.repo}`,
      isPrivate: Boolean(data.private)
    };
  }

  /**
   * Build a self-contained shareable URL (`#exam=...`) for any exam
   * Works across ANY device even WITHOUT GitHub Token!
   */
  async function buildShareLink(exam) {
    const compact = {
      id: exam.id,
      title: exam.title,
      code: exam.code,
      subject: exam.subject,
      durationMinutes: exam.durationMinutes,
      description: exam.description,
      questions: (exam.questions || []).map((q) => ({
        id: q.id,
        label: q.label,
        text: q.text,
        options: q.options,
        answer: q.answer || '',
        standard: q.standard || '',
        explanation: q.explanation || '',
        solvedByAI: Boolean(q.solvedByAI)
      }))
    };

    const jsonStr = JSON.stringify(compact);
    let encoded = '';

    if (typeof CompressionStream !== 'undefined') {
      try {
        const stream = new Blob([jsonStr]).stream().pipeThrough(new CompressionStream('gzip'));
        const buf = await new Response(stream).arrayBuffer();
        encoded = 'gz.' + bytesToBase64Url(new Uint8Array(buf));
      } catch (_) {
        encoded = 'raw.' + bytesToBase64Url(new TextEncoder().encode(jsonStr));
      }
    } else {
      encoded = 'raw.' + bytesToBase64Url(new TextEncoder().encode(jsonStr));
    }

    const baseUrl = window.location.origin + window.location.pathname;
    return `${baseUrl}#exam=${encoded}`;
  }

  /**
   * Parse an incoming shared exam from URL hash `#exam=...`
   */
  async function extractExamFromHash() {
    try {
      const hash = (window.location.hash || '').replace(/^#/, '');
      if (!hash) return null;
      const params = new URLSearchParams(hash);
      const token = (params.get('exam') || '').trim();
      if (!token) return null;

      let jsonStr = '';
      if (token.startsWith('gz.') && typeof DecompressionStream !== 'undefined') {
        const bytes = base64UrlToBytes(token.slice(3));
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        jsonStr = await new Response(stream).text();
      } else if (token.startsWith('raw.')) {
        jsonStr = new TextDecoder().decode(base64UrlToBytes(token.slice(4)));
      } else {
        jsonStr = base64ToUtf8(token);
      }

      const exam = JSON.parse(jsonStr);
      if (!exam || !exam.title || !Array.isArray(exam.questions) || !exam.questions.length) {
        return null;
      }

      // Clean hash from URL bar
      const cleanUrl = window.location.pathname + window.location.search;
      window.history.replaceState(null, '', cleanUrl);
      return exam;
    } catch (err) {
      console.warn('Không thể giải mã link đề thi chia sẻ:', err);
      return null;
    }
  }

  window.EderZotaCloud = {
    getConfig,
    saveConfig,
    isWriteConfigured,
    fetchCloudExams,
    pushExamsToCloud,
    testCloudConnection,
    buildShareLink,
    extractExamFromHash
  };
})();
