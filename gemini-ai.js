/**
 * EderZota — Multi-Provider Free AI & Smart Auto-Model Router
 * Supports:
 * - Automatic model selection (task-aware routing + live 429/503/404 fallback)
 * - Google Gemini API (Free Tier — text + native PDF Vision OCR)
 * - Groq Cloud API (Free Tier — ultra-fast OpenAI-compatible LPU models)
 * - OpenRouter API (Free `:free` models — OpenAI-compatible reasoning & general models)
 * All API keys are stored strictly in the user's browser localStorage.
 */

(function () {
  const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
  const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
  const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

  const AUTO_MODEL_ID = 'auto';
  const DEFAULT_MODEL = AUTO_MODEL_ID;

  const PROVIDERS = {
    gemini: {
      id: 'gemini',
      name: 'Google Gemini',
      shortName: 'Gemini',
      supportsPdf: true,
      storageKey: () => window.EDERZOTA_STORAGE_KEYS?.GEMINI_KEY || 'ederzota_gemini_api_key'
    },
    groq: {
      id: 'groq',
      name: 'Groq Cloud (Free)',
      shortName: 'Groq',
      supportsPdf: false,
      storageKey: () => window.EDERZOTA_STORAGE_KEYS?.GROQ_KEY || 'ederzota_groq_api_key'
    },
    openrouter: {
      id: 'openrouter',
      name: 'OpenRouter (:free)',
      shortName: 'OpenRouter',
      supportsPdf: false,
      storageKey: () => window.EDERZOTA_STORAGE_KEYS?.OPENROUTER_KEY || 'ederzota_openrouter_api_key'
    }
  };

  /**
   * Model catalog:
   * - `auto` routes intelligently based on task (PDF / STEM / Batch) & live availability.
   * - Manual IDs remain backward-compatible for Gemini (`gemini-*`) and prefixed for
   *   Groq (`groq:...`) and OpenRouter (`openrouter:...`).
   */
  const MODELS = [
    {
      id: AUTO_MODEL_ID,
      provider: 'auto',
      apiModel: AUTO_MODEL_ID,
      shortName: 'Auto (Tự chọn model)',
      label: 'Tự động chọn model tối ưu (Auto — Khuyên dùng)',
      tier: 'auto',
      supportsPdf: true
    },
    // --- Google Gemini Free Tier ---
    {
      id: 'gemini-3.1-flash-lite',
      provider: 'gemini',
      apiModel: 'gemini-3.1-flash-lite',
      shortName: 'Gemini 3.1 Flash Lite',
      label: 'Gemini 3.1 Flash Lite (Nhanh, ổn định, hỗ trợ PDF)',
      tier: 'fast',
      supportsPdf: true
    },
    {
      id: 'gemini-3.8-flash',
      provider: 'gemini',
      apiModel: 'gemini-3.8-flash',
      shortName: 'Gemini 3.8 Flash',
      label: 'Gemini 3.8 Flash (Suy luận Toán/Lý tốt, hỗ trợ PDF)',
      tier: 'reasoning',
      supportsPdf: true
    },
    {
      id: 'gemini-3-flash-preview',
      provider: 'gemini',
      apiModel: 'gemini-3-flash-preview',
      shortName: 'Gemini 3 Flash Preview',
      label: 'Gemini 3 Flash Preview (Cân bằng tốc độ & suy luận)',
      tier: 'balanced',
      supportsPdf: true
    },
    {
      id: 'gemini-3.5-flash-lite',
      provider: 'gemini',
      apiModel: 'gemini-3.5-flash-lite',
      shortName: 'Gemini 3.5 Flash Lite',
      label: 'Gemini 3.5 Flash Lite (Gọn nhẹ, hỗ trợ PDF)',
      tier: 'fast',
      supportsPdf: true
    },
    {
      id: 'gemini-3.5-flash',
      provider: 'gemini',
      apiModel: 'gemini-3.5-flash',
      shortName: 'Gemini 3.5 Flash',
      label: 'Gemini 3.5 Flash (Giải bài chi tiết chuyên sâu)',
      tier: 'reasoning',
      supportsPdf: true
    },
    {
      id: 'gemini-flash-latest',
      provider: 'gemini',
      apiModel: 'gemini-flash-latest',
      shortName: 'Gemini Flash Latest',
      label: 'Gemini Flash Latest (Bản Flash ổn định mới nhất)',
      tier: 'balanced',
      supportsPdf: true
    },
    {
      id: 'gemini-3.1-pro-preview',
      provider: 'gemini',
      apiModel: 'gemini-3.1-pro-preview',
      shortName: 'Gemini 3.1 Pro Preview',
      label: 'Gemini 3.1 Pro Preview (Khó — có thể cần gói trả phí)',
      tier: 'pro',
      supportsPdf: true
    },
    // --- Groq Cloud Free Tier ---
    {
      id: 'groq:openai/gpt-oss-120b',
      provider: 'groq',
      apiModel: 'openai/gpt-oss-120b',
      shortName: 'Groq GPT-OSS 120B',
      label: 'Groq · GPT-OSS 120B (Free — Suy luận Toán/Lý rất mạnh)',
      tier: 'reasoning',
      supportsPdf: false
    },
    {
      id: 'groq:qwen/qwen3.8-27b',
      provider: 'groq',
      apiModel: 'qwen/qwen3.8-27b',
      shortName: 'Groq Qwen 3.8 27B',
      label: 'Groq · Qwen 3.8 27B (Free — Siêu nhanh, tiếng Việt tốt)',
      tier: 'balanced',
      supportsPdf: false
    },
    {
      id: 'groq:openai/gpt-oss-20b',
      provider: 'groq',
      apiModel: 'openai/gpt-oss-20b',
      shortName: 'Groq GPT-OSS 20B',
      label: 'Groq · GPT-OSS 20B (Free — Tốc độ cao, hạn mức thoáng)',
      tier: 'fast',
      supportsPdf: false
    },
    // --- OpenRouter Free Catalog ---
    {
      id: 'openrouter:nvidia/nemotron-3-ultra-550b-a55b:free',
      provider: 'openrouter',
      apiModel: 'nvidia/nemotron-3-ultra-550b-a55b:free',
      shortName: 'Nemotron 3 Ultra 550B',
      label: 'OpenRouter · Nemotron 3 Ultra 550B (:free — Suy luận STEM)',
      tier: 'reasoning',
      supportsPdf: false
    },
    {
      id: 'openrouter:z-ai/glm-5.3:free',
      provider: 'openrouter',
      apiModel: 'z-ai/glm-5.3:free',
      shortName: 'GLM 5.3 (Free)',
      label: 'OpenRouter · GLM 5.3 (:free — Giải chi tiết tiếng Việt)',
      tier: 'balanced',
      supportsPdf: false
    },
    {
      id: 'openrouter:google/gemma-4-31b-it:free',
      provider: 'openrouter',
      apiModel: 'google/gemma-4-31b-it:free',
      shortName: 'Gemma 4 31B (Free)',
      label: 'OpenRouter · Gemma 4 31B (:free — Cân bằng & ổn định)',
      tier: 'fast',
      supportsPdf: false
    },
    {
      id: 'openrouter:openrouter/free',
      provider: 'openrouter',
      apiModel: 'openrouter/free',
      shortName: 'OpenRouter Auto Free',
      label: 'OpenRouter · Auto Free Router (Tự chọn model rảnh)',
      tier: 'fast',
      supportsPdf: false
    }
  ];

  // Runtime health / cooldown state (in-memory per tab session)
  const modelCooldowns = new Map(); // modelId -> { until: timestamp, reason: string }
  let lastUsedModel = null; // { id, shortName, provider, at }

  function getModelMeta(modelId) {
    return MODELS.find((m) => m.id === modelId) || null;
  }

  function getProviderKey(providerId) {
    const prov = PROVIDERS[providerId];
    if (!prov) return '';
    return (localStorage.getItem(prov.storageKey()) || '').trim();
  }

  function setProviderKey(providerId, key) {
    const prov = PROVIDERS[providerId];
    if (!prov) return;
    const cleaned = (key || '').trim();
    if (!cleaned) {
      localStorage.removeItem(prov.storageKey());
    } else {
      localStorage.setItem(prov.storageKey(), cleaned);
    }
  }

  function getAllKeys(overrideKeys = {}) {
    return {
      gemini: (overrideKeys.gemini !== undefined ? overrideKeys.gemini : getProviderKey('gemini')).trim(),
      groq: (overrideKeys.groq !== undefined ? overrideKeys.groq : getProviderKey('groq')).trim(),
      openrouter: (overrideKeys.openrouter !== undefined ? overrideKeys.openrouter : getProviderKey('openrouter')).trim()
    };
  }

  // Backward-compatible Gemini key accessors
  function getApiKey() {
    return getProviderKey('gemini');
  }

  function setApiKey(key) {
    setProviderKey('gemini', key);
  }

  function getConfiguredProviders(overrideKeys) {
    const keys = getAllKeys(overrideKeys);
    return Object.keys(PROVIDERS).filter((p) => (keys[p] || '').length >= 10);
  }

  function isConfigured(overrideKeys) {
    return getConfiguredProviders(overrideKeys).length > 0;
  }

  function getModel() {
    const keyName = window.EDERZOTA_STORAGE_KEYS?.GEMINI_MODEL || 'ederzota_gemini_model';
    const saved = localStorage.getItem(keyName);
    if (!saved) {
      localStorage.setItem(keyName, DEFAULT_MODEL);
      return DEFAULT_MODEL;
    }
    if (!MODELS.some((m) => m.id === saved)) {
      localStorage.setItem(keyName, DEFAULT_MODEL);
      return DEFAULT_MODEL;
    }
    return saved;
  }

  function setModel(modelId) {
    const keyName = window.EDERZOTA_STORAGE_KEYS?.GEMINI_MODEL || 'ederzota_gemini_model';
    const valid = MODELS.some((m) => m.id === modelId) ? modelId : DEFAULT_MODEL;
    localStorage.setItem(keyName, valid);
  }

  function isAutoMode(modelId) {
    return (modelId || getModel()) === AUTO_MODEL_ID;
  }

  function getLastUsedModel() {
    return lastUsedModel;
  }

  function getDisplayStatus() {
    const providers = getConfiguredProviders();
    if (!providers.length) {
      return {
        configured: false,
        sidebarText: 'AI Giải bài: Chưa cài API Key',
        topbarText: 'Cài đặt AI'
      };
    }

    const selected = getModel();
    const provLabels = providers.map((p) => PROVIDERS[p].shortName).join(' + ');

    if (selected === AUTO_MODEL_ID) {
      const activeTag = lastUsedModel ? lastUsedModel.shortName : provLabels;
      return {
        configured: true,
        sidebarText: `AI Auto: Sẵn sàng (${activeTag})`,
        topbarText: 'AI Auto: Sẵn sàng'
      };
    }

    const meta = getModelMeta(selected);
    const shortName = meta ? meta.shortName : selected;
    return {
      configured: true,
      sidebarText: `AI: ${shortName}`,
      topbarText: 'AI: Sẵn sàng'
    };
  }

  /**
   * Auto-activate API Keys from URL hash (#apikey=..., #groq=..., #openrouter=...)
   * Hash fragment is never sent to GitHub/servers and is immediately stripped from URL.
   */
  function bootstrapKeyFromHash() {
    try {
      const hash = (window.location.hash || '').replace(/^#/, '');
      if (!hash) return false;
      const params = new URLSearchParams(hash);
      let activated = false;

      const geminiKey = (params.get('apikey') || params.get('key') || params.get('gemini') || '').trim();
      if (geminiKey.length >= 10) {
        setProviderKey('gemini', geminiKey);
        activated = true;
      }

      const groqKey = (params.get('groq') || '').trim();
      if (groqKey.length >= 10) {
        setProviderKey('groq', groqKey);
        activated = true;
      }

      const openrouterKey = (params.get('openrouter') || '').trim();
      if (openrouterKey.length >= 10) {
        setProviderKey('openrouter', openrouterKey);
        activated = true;
      }

      if (activated) {
        const cleanUrl = window.location.pathname + window.location.search;
        window.history.replaceState(null, '', cleanUrl);
      }
      return activated;
    } catch (_) {
      return false;
    }
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function markCooldown(modelId, durationMs, reason) {
    modelCooldowns.set(modelId, {
      until: Date.now() + durationMs,
      reason: reason || 'busy'
    });
  }

  function isCoolingDown(modelId) {
    const info = modelCooldowns.get(modelId);
    if (!info) return false;
    if (Date.now() >= info.until) {
      modelCooldowns.delete(modelId);
      return false;
    }
    return true;
  }

  function clearCooldowns() {
    modelCooldowns.clear();
  }

  /**
   * Heuristic to decide if the exam needs stronger STEM/calculation reasoning models
   */
  function isHardStemTask(subject, questions) {
    const subj = String(subject || '').toLowerCase();
    const stemSubjectRe =
      /(toán|vật\s*lý|vat\s*ly|cơ\s*nhiệt|nhiệt|hóa\s*học|hoa\s*hoc|điện|kỹ\s*thuật|ky\s*thuat|vẽ\s*kỹ\s*thuật|giải\s*tích|đại\s*số|xác\s*suất|cơ\s*học|tin\s*học|lập\s*trình|physics|math|chem|engineering)/i;
    if (stemSubjectRe.test(subj)) return true;

    if (!Array.isArray(questions) || !questions.length) return false;
    const sample = questions
      .slice(0, 8)
      .map((q) => `${q.text || ''} ${(q.options || []).map((o) => o.text || '').join(' ')}`)
      .join(' ');
    const mathSignalRe =
      /(\d+\s*(m\/s|km\/h|kg|mol|°c|pa|atm|bar|j|kj|w|kw|v|a|ω|hz|rad|mm|cm|n\/m)|[∫∑√±≤≥≠∞π∆Δ]|tcvn|tính\s+giá\s+trị|công\s+thức|gia\s+tốc|vận\s+tốc|nhiệt\s+lượng|áp\s+suất)/i;
    return mathSignalRe.test(sample);
  }

  /**
   * Build ordered list of candidate models based on mode (Auto vs Manual), task type,
   * available API keys, and live cooldown status.
   */
  function buildCandidateChain({
    task = 'solve', // 'solve' | 'single' | 'pdf' | 'test'
    subject = '',
    questions = [],
    preferredModel,
    keys
  }) {
    const resolvedKeys = getAllKeys(keys);
    const chosen = preferredModel || getModel();
    const configured = getConfiguredProviders(resolvedKeys);

    if (!configured.length) {
      throw new Error(
        'Chưa cấu hình API Key nào. Hãy vào mục Admin -> Cài đặt AI để nhập ít nhất 1 khóa miễn phí (Google Gemini, Groq hoặc OpenRouter).'
      );
    }

    // PDF OCR requires Gemini multimodal support
    if (task === 'pdf') {
      if (!resolvedKeys.gemini || resolvedKeys.gemini.length < 10) {
        throw new Error(
          'Tính năng đọc thẳng file PDF scan/hình ảnh cần Google Gemini API Key (miễn phí tại aistudio.google.com/apikey). Với file PDF dạng chữ hoặc Word, bạn vẫn có thể giải bằng Groq hoặc OpenRouter.'
        );
      }

      const geminiPdfOrder = [
        'gemini-3.1-flash-lite',
        'gemini-3.8-flash',
        'gemini-3.5-flash',
        'gemini-flash-latest',
        'gemini-3-flash-preview',
        'gemini-3.5-flash-lite'
      ];

      let ids = geminiPdfOrder;
      if (chosen !== AUTO_MODEL_ID) {
        const meta = getModelMeta(chosen);
        if (meta && meta.provider === 'gemini') {
          ids = [meta.id, ...geminiPdfOrder.filter((id) => id !== meta.id)];
        }
      }

      return sortByCooldown(ids.map(getModelMeta).filter(Boolean));
    }

    // Manual model selected
    if (chosen !== AUTO_MODEL_ID) {
      const meta = getModelMeta(chosen);
      if (meta && (resolvedKeys[meta.provider] || '').length >= 10) {
        // Put chosen model first; also append safe fallbacks from configured providers in case of 429/503
        const autoFallback = buildAutoTextOrder({ task, subject, questions, resolvedKeys })
          .filter((m) => m.id !== meta.id);
        return [meta, ...autoFallback];
      }
      if (meta) {
        throw new Error(
          `Bạn đang chọn model "${meta.shortName}" (${PROVIDERS[meta.provider].name}) nhưng chưa nhập API Key của nhà cung cấp này. Hãy nhập key hoặc chuyển sang chế độ "Tự động chọn model (Auto)".`
        );
      }
    }

    // Auto mode
    return buildAutoTextOrder({ task, subject, questions, resolvedKeys });
  }

  function buildAutoTextOrder({ task, subject, questions, resolvedKeys }) {
    const hardStem = task === 'single' || isHardStemTask(subject, questions);
    const isLongBatch = Array.isArray(questions) && questions.length >= 12;

    let priorityIds;
    if (task === 'test') {
      priorityIds = [
        'gemini-3.1-flash-lite',
        'groq:qwen/qwen3.8-27b',
        'groq:openai/gpt-oss-120b',
        'gemini-3.8-flash',
        'openrouter:z-ai/glm-5.3:free',
        'openrouter:openrouter/free',
        'gemini-flash-latest',
        'groq:openai/gpt-oss-20b',
        'openrouter:nvidia/nemotron-3-ultra-550b-a55b:free',
        'openrouter:google/gemma-4-31b-it:free'
      ];
    } else if (hardStem && !isLongBatch) {
      // Prioritize stronger reasoning models for Physics/Math/Engineering or single-question solve
      priorityIds = [
        'groq:openai/gpt-oss-120b',
        'gemini-3.8-flash',
        'openrouter:nvidia/nemotron-3-ultra-550b-a55b:free',
        'gemini-3.1-flash-lite',
        'groq:qwen/qwen3.8-27b',
        'gemini-3.5-flash',
        'openrouter:z-ai/glm-5.3:free',
        'gemini-flash-latest',
        'gemini-3-flash-preview',
        'groq:openai/gpt-oss-20b',
        'openrouter:google/gemma-4-31b-it:free',
        'openrouter:openrouter/free'
      ];
    } else {
      // Prioritize high-quota, fast, reliable models for long batches & general exams
      priorityIds = [
        'gemini-3.1-flash-lite',
        'groq:qwen/qwen3.8-27b',
        'groq:openai/gpt-oss-120b',
        'gemini-3.8-flash',
        'openrouter:z-ai/glm-5.3:free',
        'gemini-flash-latest',
        'groq:openai/gpt-oss-20b',
        'gemini-3.5-flash-lite',
        'gemini-3-flash-preview',
        'openrouter:nvidia/nemotron-3-ultra-550b-a55b:free',
        'openrouter:google/gemma-4-31b-it:free',
        'openrouter:openrouter/free'
      ];
    }

    const eligible = priorityIds
      .map(getModelMeta)
      .filter((m) => m && (resolvedKeys[m.provider] || '').length >= 10);

    return sortByCooldown(eligible);
  }

  function sortByCooldown(list) {
    const ready = [];
    const cooling = [];
    list.forEach((m) => {
      if (isCoolingDown(m.id)) {
        cooling.push(m);
      } else {
        ready.push(m);
      }
    });
    cooling.sort((a, b) => (modelCooldowns.get(a.id)?.until || 0) - (modelCooldowns.get(b.id)?.until || 0));
    return [...ready, ...cooling];
  }

  function extractJsonPayload(rawText) {
    if (!rawText) throw new Error('AI không trả về nội dung.');
    let cleaned = String(rawText).trim();
    // Strip reasoning tags if a reasoning model emits <think>...</think>
    cleaned = cleaned.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    // Strip markdown fences if present
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

    try {
      return JSON.parse(cleaned);
    } catch (_) {
      const arrayStart = cleaned.indexOf('[');
      const arrayEnd = cleaned.lastIndexOf(']');
      if (arrayStart !== -1 && arrayEnd > arrayStart) {
        try {
          return JSON.parse(cleaned.slice(arrayStart, arrayEnd + 1));
        } catch (__) {
          // fall through
        }
      }
      const objStart = cleaned.indexOf('{');
      const objEnd = cleaned.lastIndexOf('}');
      if (objStart !== -1 && objEnd > objStart) {
        return JSON.parse(cleaned.slice(objStart, objEnd + 1));
      }
      throw new Error('Không thể đọc dữ liệu JSON từ phản hồi của AI.');
    }
  }

  function createProviderError(message, { status = 0, retryable = false, authError = false } = {}) {
    const err = new Error(message);
    err.status = status;
    err.retryable = retryable;
    err.authError = authError;
    return err;
  }

  async function callGeminiSingle({ modelMeta, apiKey, prompt, parts, expectJson = true, temperature = 0.2 }) {
    const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(modelMeta.apiModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const contentParts = Array.isArray(parts) && parts.length ? parts : [{ text: prompt }];

    const body = {
      contents: [
        {
          role: 'user',
          parts: contentParts
        }
      ],
      generationConfig: {
        temperature
      }
    };

    if (expectJson) {
      body.generationConfig.responseMimeType = 'application/json';
    }

    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
    } catch (_) {
      throw createProviderError('Lỗi kết nối mạng tới Google Gemini API.', { retryable: true });
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const apiMsg = data?.error?.message || `HTTP ${response.status}`;
      if ((response.status === 400 && /API key/i.test(apiMsg)) || response.status === 401) {
        throw createProviderError('Google Gemini API Key không hợp lệ.', { status: response.status, authError: true });
      }
      if (response.status === 403) {
        throw createProviderError(`Gemini (${modelMeta.shortName}) không khả dụng trên Free Tier: ${apiMsg}`, {
          status: 403,
          retryable: true
        });
      }
      if (response.status === 404) {
        throw createProviderError(`Model ${modelMeta.shortName} chưa khả dụng (HTTP 404).`, {
          status: 404,
          retryable: true
        });
      }
      if (response.status === 429) {
        throw createProviderError(`${modelMeta.shortName} đang chạm giới hạn tốc độ (HTTP 429).`, {
          status: 429,
          retryable: true
        });
      }
      if (response.status >= 500) {
        throw createProviderError(`${modelMeta.shortName} đang quá tải tạm thời (HTTP ${response.status}).`, {
          status: response.status,
          retryable: true
        });
      }
      throw createProviderError(`Lỗi Gemini (${modelMeta.shortName}): ${apiMsg}`, {
        status: response.status,
        retryable: false
      });
    }

    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || '';
    if (!text) {
      const reason = data?.candidates?.[0]?.finishReason || 'UNKNOWN';
      throw createProviderError(`Gemini không trả về nội dung (lý do: ${reason}).`, { retryable: true });
    }

    return expectJson ? extractJsonPayload(text) : text.trim();
  }

  async function callOpenAiCompatibleSingle({ modelMeta, apiKey, prompt, expectJson = true, temperature = 0.2 }) {
    const isGroq = modelMeta.provider === 'groq';
    const endpoint = isGroq ? GROQ_ENDPOINT : OPENROUTER_ENDPOINT;

    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    };

    if (!isGroq) {
      headers['HTTP-Referer'] = window.location.origin || 'https://ederzota.local';
      headers['X-Title'] = 'EderZota Exam Solver';
    }

    const body = {
      model: modelMeta.apiModel,
      temperature,
      messages: [
        {
          role: 'system',
          content: expectJson
            ? 'Bạn là giảng viên chuyên giải đề thi bằng tiếng Việt. Luôn trả về duy nhất JSON hợp lệ theo đúng cấu trúc yêu cầu, không viết thêm văn bản ngoài JSON, không dùng emoji.'
            : 'Trả lời ngắn gọn, chính xác bằng tiếng Việt, không dùng emoji.'
        },
        {
          role: 'user',
          content: prompt
        }
      ]
    };

    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      });
    } catch (_) {
      throw createProviderError(`Lỗi kết nối mạng tới ${PROVIDERS[modelMeta.provider].name}.`, { retryable: true });
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const apiMsg = data?.error?.message || data?.message || `HTTP ${response.status}`;
      if (response.status === 401 || response.status === 403) {
        const isAuth = response.status === 401 || /invalid.*key|unauthorized/i.test(apiMsg);
        throw createProviderError(`${PROVIDERS[modelMeta.provider].shortName} API Key không hợp lệ hoặc bị từ chối: ${apiMsg}`, {
          status: response.status,
          authError: isAuth,
          retryable: !isAuth
        });
      }
      if (response.status === 404 || response.status === 429 || response.status >= 500) {
        throw createProviderError(`${modelMeta.shortName} tạm bận/không khả dụng (HTTP ${response.status}).`, {
          status: response.status,
          retryable: true
        });
      }
      throw createProviderError(`Lỗi ${modelMeta.shortName}: ${apiMsg}`, {
        status: response.status,
        retryable: response.status === 400 && /json|context|limit/i.test(apiMsg)
      });
    }

    const msg = data?.choices?.[0]?.message;
    const content = Array.isArray(msg?.content)
      ? msg.content.map((c) => c.text || '').join('\n')
      : String(msg?.content || '');

    if (!content.trim()) {
      throw createProviderError(`${modelMeta.shortName} không trả về nội dung.`, { retryable: true });
    }

    return expectJson ? extractJsonPayload(content) : content.trim();
  }

  /**
   * Smart dispatcher: tries candidate models in priority order and automatically falls back
   * when a model hits 429 / 503 / 404 / parse errors.
   */
  async function invokeWithAutoFallback({
    task = 'solve',
    subject = '',
    questions = [],
    prompt,
    parts,
    apiKey,
    keys,
    model,
    expectJson = true,
    temperature = 0.2,
    onModelSwitch
  }) {
    const mergedKeys = {
      ...(keys || {}),
      ...(apiKey !== undefined ? { gemini: apiKey } : {})
    };
    const resolvedKeys = getAllKeys(mergedKeys);
    const candidates = buildCandidateChain({
      task,
      subject,
      questions,
      preferredModel: model,
      keys: resolvedKeys
    });

    if (!candidates.length) {
      throw new Error('Không tìm thấy model phù hợp với các API Key hiện tại.');
    }

    const failedAuthProviders = new Set();
    const errors = [];

    for (let idx = 0; idx < candidates.length; idx++) {
      const candidate = candidates[idx];
      if (failedAuthProviders.has(candidate.provider)) continue;

      const key = resolvedKeys[candidate.provider];
      if (!key || key.length < 10) continue;

      if (typeof onModelSwitch === 'function') {
        onModelSwitch(candidate, idx > 0 ? errors[errors.length - 1] : null);
      }

      try {
        const result =
          candidate.provider === 'gemini'
            ? await callGeminiSingle({
                modelMeta: candidate,
                apiKey: key,
                prompt,
                parts,
                expectJson,
                temperature
              })
            : await callOpenAiCompatibleSingle({
                modelMeta: candidate,
                apiKey: key,
                prompt,
                expectJson,
                temperature
              });

        lastUsedModel = {
          id: candidate.id,
          shortName: candidate.shortName,
          provider: candidate.provider,
          at: Date.now()
        };

        return { data: result, usedModel: candidate };
      } catch (err) {
        errors.push(`${candidate.shortName}: ${err.message}`);

        if (err.authError) {
          failedAuthProviders.add(candidate.provider);
          continue;
        }

        if (err.status === 429 || err.status === 503 || err.status >= 500) {
          markCooldown(candidate.id, 65 * 1000, `HTTP ${err.status}`);
        } else if (err.status === 404 || err.status === 403) {
          markCooldown(candidate.id, 10 * 60 * 1000, `HTTP ${err.status}`);
        } else if (err.retryable || /JSON/i.test(err.message)) {
          markCooldown(candidate.id, 30 * 1000, 'parse_or_network');
        } else {
          markCooldown(candidate.id, 30 * 1000, 'error');
        }
      }
    }

    const summary = errors.slice(0, 3).join(' | ');
    throw new Error(`Không thể kết nối các model khả dụng. Chi tiết: ${summary}`);
  }

  /**
   * Test API connection(s). In Auto mode, finds the best live working free model automatically.
   */
  async function testConnection(apiKeyOrKeys, model) {
    const keysArg =
      typeof apiKeyOrKeys === 'object' && apiKeyOrKeys !== null
        ? apiKeyOrKeys
        : apiKeyOrKeys !== undefined
        ? { gemini: apiKeyOrKeys }
        : undefined;

    clearCooldowns();

    const { data, usedModel } = await invokeWithAutoFallback({
      task: 'test',
      prompt: 'Chỉ trả lời đúng hai ký tự: OK',
      keys: keysArg,
      model,
      expectJson: false,
      temperature: 0
    });

    return {
      ok: true,
      reply: data,
      usedModel
    };
  }

  /**
   * Solve a batch of multiple-choice questions using Smart Auto-Router or selected model.
   * mode: 'missing' (only missing answers/explanations) or 'all' (solve/explain all)
   */
  async function solveQuestions(questions, options = {}) {
    const {
      apiKey,
      keys,
      model,
      subject = 'Tổng hợp',
      mode = 'missing',
      batchSize,
      onProgress
    } = options;

    const targetList = questions.filter((q) => {
      if (mode === 'all') return true;
      return !q.answer || !q.explanation;
    });

    if (!targetList.length) {
      return { updatedCount: 0, resultsMap: {}, usedModels: [] };
    }

    // Choose safe batch size (Groq Free has tighter TPM so use 5; Gemini/OpenRouter use 8)
    const configuredProviders = getConfiguredProviders(keys || (apiKey ? { gemini: apiKey } : undefined));
    const selectedModel = model || getModel();
    const isGroqPrimary =
      selectedModel.startsWith('groq:') ||
      (selectedModel === AUTO_MODEL_ID && configuredProviders.length === 1 && configuredProviders[0] === 'groq');
    const effectiveBatchSize = batchSize || (isGroqPrimary ? 5 : 8);

    const resultsMap = {};
    const usedModelNames = new Set();
    let processed = 0;

    for (let i = 0; i < targetList.length; i += effectiveBatchSize) {
      const chunk = targetList.slice(i, i + effectiveBatchSize);
      const rangeStart = i + 1;
      const rangeEnd = Math.min(i + chunk.length, targetList.length);

      const payloadQuestions = chunk.map((q) => ({
        id: q.id,
        label: q.label || '',
        question: q.text,
        options: q.options.map((o) => `${o.key}. ${o.text}`),
        existingAnswer: q.answer || null
      }));

      // Note: requesting "explanation" BEFORE "answer" improves reasoning accuracy on Physics/Math MCQs.
      const prompt = [
        `Bạn là giảng viên chuyên giải đề thi môn "${subject}".`,
        'Nhiệm vụ: Phân tích cẩn thận và giải chính xác từng câu hỏi trắc nghiệm dưới đây bằng tiếng Việt.',
        'Quy tắc bắt buộc:',
        '- Luôn lập luận, viết công thức, đổi đơn vị, thay số tính toán từng bước (hoặc nêu rõ quy chuẩn/định luật) trong trường "explanation" TRƯỚC khi chốt chữ cái đáp án ở trường "answer".',
        '- Với câu hỏi đã có "existingAnswer" khác null: kiểm chứng lại kết quả; nếu đúng hãy giải thích rõ ràng, nếu chắc chắn sai về toán học/lý thuyết hãy sửa lại đáp án đúng.',
        '- Với câu hỏi có "existingAnswer" là null: tự giải chi tiết để chọn duy nhất 01 đáp án đúng nhất (A, B, C, D...).',
        '- Với công thức Toán, Hóa, Lý: viết chuẩn bằng cú pháp LaTeX bọc trong $...$ (VD: $\\mathrm{Fe_2O_3(r) + 3CO(k) \\rightleftharpoons 2Fe(r) + 3CO_2(k)}$, $K_P = \\dfrac{(P(\\mathrm{CO_2})/P^\\circ)^3}{(P(\\mathrm{CO})/P^\\circ)^3}$, $E_\\text{đ} = \\dfrac{1}{2}mv^2$, $\\sqrt{2gh}$, $\\Delta G^\\circ < 0$) để hệ thống KaTeX vẽ đúng dạng công thức sách giáo khoa.',
        '- KHÔNG sử dụng emoji.',
        '- Trả về DUY NHẤT một mảng JSON hợp lệ theo đúng thứ tự trường sau:',
        '[{"id": "id_cau_hoi", "standard": "Chuyên đề / Tiêu chuẩn / Công thức ngắn gọn", "explanation": "Phân tích và tính toán từng bước bằng tiếng Việt, kết luận rõ phương án đúng", "answer": "A"}]',
        '',
        'Danh sách câu hỏi cần giải:',
        JSON.stringify(payloadQuestions, null, 2)
      ].join('\n');

      const { data: parsed, usedModel } = await invokeWithAutoFallback({
        task: targetList.length === 1 ? 'single' : 'solve',
        subject,
        questions: chunk,
        prompt,
        apiKey,
        keys,
        model,
        expectJson: true,
        temperature: 0.1,
        onModelSwitch: (candidate, prevErr) => {
          if (typeof onProgress === 'function') {
            const msg = prevErr
              ? `Model trước tạm bận — tự động chuyển sang ${candidate.shortName} (câu ${rangeStart}–${rangeEnd}/${targetList.length})...`
              : `Đang giải câu ${rangeStart}–${rangeEnd}/${targetList.length} bằng ${candidate.shortName}...`;
            onProgress({
              current: processed,
              total: targetList.length,
              message: msg,
              model: candidate
            });
          }
        }
      });

      usedModelNames.add(usedModel.shortName);

      const items = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.results)
        ? parsed.results
        : Array.isArray(parsed?.questions)
        ? parsed.questions
        : [];

      items.forEach((item) => {
        if (!item || !item.id) return;
        const normalizedAnswer = String(item.answer || '')
          .trim()
          .toUpperCase()
          .replace(/[^A-F]/g, '')
          .slice(0, 1);

        resultsMap[item.id] = {
          answer: normalizedAnswer,
          standard: String(item.standard || `Giải bởi ${usedModel.shortName}`).trim(),
          explanation: String(item.explanation || '').trim(),
          modelName: usedModel.shortName
        };
      });

      processed += chunk.length;
      if (typeof onProgress === 'function') {
        onProgress({
          current: processed,
          total: targetList.length,
          message: `Đã xử lý ${processed}/${targetList.length} câu (${usedModel.shortName})...`,
          model: usedModel
        });
      }

      // Gentle delay between batches to respect Free Tier RPM limits
      if (i + effectiveBatchSize < targetList.length) {
        await sleep(1100);
      }
    }

    let updatedCount = 0;
    questions.forEach((q) => {
      const res = resultsMap[q.id];
      if (!res) return;
      if (res.answer && (!q.answer || mode === 'all')) {
        if (q.options.some((o) => o.key === res.answer)) {
          q.answer = res.answer;
        }
      }
      if (res.explanation) {
        q.explanation = res.explanation;
      }
      if (res.standard && !q.standard) {
        q.standard = res.standard;
      }
      q.solvedByAI = true;
      q.aiModelName = res.modelName || '';
      updatedCount++;
    });

    return {
      updatedCount,
      resultsMap,
      usedModels: Array.from(usedModelNames)
    };
  }

  /**
   * Solve or explain a single question on demand
   */
  async function solveSingleQuestion(question, options = {}) {
    const cloned = { ...question };
    const { updatedCount, usedModels } = await solveQuestions([cloned], {
      ...options,
      mode: 'all',
      batchSize: 1
    });
    if (!updatedCount) {
      throw new Error('AI chưa trả về lời giải cho câu hỏi này.');
    }
    return {
      answer: cloned.answer,
      standard: cloned.standard || `Giải bởi ${usedModels[0] || 'AI'}`,
      explanation: cloned.explanation,
      solvedByAI: true,
      modelName: usedModels[0] || ''
    };
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  /**
   * Multimodal PDF OCR + Extraction + Auto-Solve via Gemini Vision AI (with auto-fallback)
   */
  async function extractAndSolveFromPdfFile(file, options = {}) {
    if (!file) throw new Error('Không tìm thấy tệp PDF.');
    const maxBytes = 18 * 1024 * 1024;
    if (file.size > maxBytes) {
      throw new Error('Tệp PDF vượt quá 18MB (giới hạn gửi trực tiếp qua Gemini API). Hãy tách nhỏ tệp hoặc dùng PDF dạng văn bản.');
    }

    const { apiKey, keys, model, subject = 'Tổng hợp', onProgress } = options;

    if (typeof onProgress === 'function') {
      onProgress({ current: 15, total: 100, message: 'Đang mã hóa tệp PDF gửi lên Gemini Vision AI...' });
    }

    const buffer = await file.arrayBuffer();
    const base64Data = arrayBufferToBase64(buffer);

    const prompt = [
      `Bạn là giảng viên chuyên số hóa và giải đề thi môn "${subject}".`,
      'Hãy đọc toàn bộ tệp PDF đính kèm (kể cả trang scan/hình ảnh hoặc công thức toán học) và trích xuất TẤT CẢ các câu hỏi trắc nghiệm.',
      'Quy tắc bắt buộc:',
      '- Giữ nguyên nội dung câu hỏi và các phương án A, B, C, D rõ ràng bằng tiếng Việt.',
      '- Giữ nguyên chính xác mọi công thức Toán, Hóa, Lý bằng cú pháp LaTeX bọc trong $...$ (VD: $\\mathrm{Fe_2O_3(r) + 3CO(k) \\rightleftharpoons 2Fe(r) + 3CO_2(k)}$, $K_P = \\dfrac{(P(\\mathrm{CO_2})/P^\\circ)^3}{(P(\\mathrm{CO})/P^\\circ)^3}$, $E_\\text{đ} = \\dfrac{1}{2}mv^2$, $\\int_a^b f(x)\\,dx$, $\\Delta G^\\circ < 0$) để hệ thống KaTeX hiển thị đúng dạng công thức toán học.',
      '- Nếu trong PDF đã đánh dấu sẵn đáp án (gạch chân, khoanh tròn, tô đỏ, bảng đáp án cuối trang), hãy dùng đáp án đó và viết lời giải chi tiết.',
      '- Nếu PDF CHƯA có sẵn đáp án, hãy tính toán / suy luận từng bước trong "explanation" trước rồi chọn đúng 1 đáp án (A, B, C hoặc D) ở "answer".',
      '- KHÔNG sử dụng emoji.',
      '- Trả về DUY NHẤT một mảng JSON hợp lệ theo đúng cấu trúc sau:',
      '[{"label": "Câu 1", "text": "Nội dung câu hỏi", "options": [{"key": "A", "text": "..."}, {"key": "B", "text": "..."}, {"key": "C", "text": "..."}, {"key": "D", "text": "..."}], "standard": "Chuyên đề / công thức", "explanation": "Lời giải chi tiết bằng tiếng Việt", "answer": "B"}]'
    ].join('\n');

    const { data: parsed, usedModel } = await invokeWithAutoFallback({
      task: 'pdf',
      subject,
      parts: [
        {
          inlineData: {
            mimeType: 'application/pdf',
            data: base64Data
          }
        },
        { text: prompt }
      ],
      apiKey,
      keys,
      model,
      expectJson: true,
      temperature: 0.1,
      onModelSwitch: (candidate, prevErr) => {
        if (typeof onProgress === 'function') {
          onProgress({
            current: 45,
            total: 100,
            message: prevErr
              ? `Model trước tạm bận — tự động chuyển sang ${candidate.shortName} để đọc PDF...`
              : `${candidate.shortName} đang đọc nội dung PDF và tự động giải đề...`
          });
        }
      }
    });

    const items = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.questions) ? parsed.questions : [];
    const now = Date.now();
    const questions = items
      .map((item, idx) => {
        if (!item || !item.text) return null;
        const rawOpts = Array.isArray(item.options) ? item.options : [];
        const options = rawOpts
          .map((o, oIdx) => {
            if (typeof o === 'string') {
              const m = o.match(/^([A-F])\s*[.):]\s*(.+)$/i);
              return m
                ? { key: m[1].toUpperCase(), text: m[2].trim() }
                : { key: ['A', 'B', 'C', 'D', 'E', 'F'][oIdx] || 'A', text: o.trim() };
            }
            return {
              key: String(o.key || ['A', 'B', 'C', 'D', 'E', 'F'][oIdx] || 'A').trim().toUpperCase().slice(0, 1),
              text: String(o.text || '').trim()
            };
          })
          .filter((o) => o.text);

        if (options.length < 2) return null;

        const ans = String(item.answer || '').trim().toUpperCase().replace(/[^A-F]/g, '').slice(0, 1);
        return {
          id: `pdf-ai-${now}-${idx + 1}`,
          label: String(item.label || `Câu ${idx + 1}`).trim(),
          text: String(item.text).trim(),
          options,
          answer: options.some((o) => o.key === ans) ? ans : '',
          standard: String(item.standard || `Trích xuất & Giải bởi ${usedModel.shortName}`).trim(),
          explanation: String(item.explanation || '').trim(),
          solvedByAI: true,
          aiModelName: usedModel.shortName
        };
      })
      .filter(Boolean);

    if (!questions.length) {
      throw new Error('AI không tìm thấy câu hỏi trắc nghiệm nào trong tệp PDF này.');
    }

    if (typeof onProgress === 'function') {
      onProgress({
        current: 100,
        total: 100,
        message: `Đã trích xuất & giải ${questions.length} câu hỏi từ PDF (${usedModel.shortName})!`
      });
    }

    return questions;
  }

  window.EderZotaAI = {
    AUTO_MODEL_ID,
    PROVIDERS,
    MODELS,
    getApiKey,
    setApiKey,
    getProviderKey,
    setProviderKey,
    getConfiguredProviders,
    getModel,
    setModel,
    isAutoMode,
    getLastUsedModel,
    getDisplayStatus,
    isConfigured,
    bootstrapKeyFromHash,
    testConnection,
    solveQuestions,
    solveSingleQuestion,
    extractAndSolveFromPdfFile
  };
})();
