/**
 * EderZota — Google Gemini AI Integration Module
 * Automatically solves exam questions lacking answers or explanations
 * directly from the browser using the user's Gemini API key (stored in localStorage).
 */

(function () {
  const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

  const DEFAULT_MODEL = 'gemini-3.1-flash-lite';

  const MODELS = [
    {
      id: 'gemini-3.1-flash-lite',
      label: 'Gemini 3.1 Flash Lite (Khuyên dùng — Nhanh & Ổn định)'
    },
    {
      id: 'gemini-3.8-flash',
      label: 'Gemini 3.8 Flash (Đời mới — Có thể quá tải giờ cao điểm)'
    },
    {
      id: 'gemini-3-flash-preview',
      label: 'Gemini 3 Flash Preview (Cân bằng tốc độ & suy luận)'
    },
    {
      id: 'gemini-3.5-flash-lite',
      label: 'Gemini 3.5 Flash Lite (Thế hệ mới, gọn nhẹ)'
    },
    {
      id: 'gemini-3.5-flash',
      label: 'Gemini 3.5 Flash (Giải bài chi tiết chuyên sâu)'
    },
    {
      id: 'gemini-3.1-pro-preview',
      label: 'Gemini 3.1 Pro Preview (Toán / Lý / Kỹ thuật khó)'
    },
    {
      id: 'gemini-flash-latest',
      label: 'Gemini Flash Latest (Tự động chọn bản Flash mới nhất)'
    }
  ];

  function getApiKey() {
    const keyName = window.EDERZOTA_STORAGE_KEYS?.GEMINI_KEY || 'ederzota_gemini_api_key';
    return (localStorage.getItem(keyName) || '').trim();
  }

  function setApiKey(key) {
    const keyName = window.EDERZOTA_STORAGE_KEYS?.GEMINI_KEY || 'ederzota_gemini_api_key';
    const cleaned = (key || '').trim();
    if (!cleaned) {
      localStorage.removeItem(keyName);
    } else {
      localStorage.setItem(keyName, cleaned);
    }
  }

  function getModel() {
    const keyName = window.EDERZOTA_STORAGE_KEYS?.GEMINI_MODEL || 'ederzota_gemini_model';
    const saved = localStorage.getItem(keyName) || DEFAULT_MODEL;
    // Automatically migrate deprecated 2.0/2.5 defaults to active default model
    if (!MODELS.some((m) => m.id === saved)) {
      localStorage.setItem(keyName, DEFAULT_MODEL);
      return DEFAULT_MODEL;
    }
    return saved;
  }

  function setModel(modelId) {
    const keyName = window.EDERZOTA_STORAGE_KEYS?.GEMINI_MODEL || 'ederzota_gemini_model';
    localStorage.setItem(keyName, modelId || DEFAULT_MODEL);
  }

  function isConfigured() {
    return getApiKey().length >= 10;
  }

  /**
   * Auto-activate Gemini API Key from URL hash (#apikey=... or #key=...)
   * Hash fragment is never sent to GitHub/servers and is immediately stripped from URL.
   */
  function bootstrapKeyFromHash() {
    try {
      const hash = (window.location.hash || '').replace(/^#/, '');
      if (!hash) return false;
      const params = new URLSearchParams(hash);
      const incoming = (params.get('apikey') || params.get('key') || '').trim();
      if (incoming && incoming.length >= 10) {
        setApiKey(incoming);
        const cleanUrl = window.location.pathname + window.location.search;
        window.history.replaceState(null, '', cleanUrl);
        return true;
      }
    } catch (_) {
      return false;
    }
    return false;
  }

  function extractJsonPayload(rawText) {
    if (!rawText) throw new Error('Gemini không trả về nội dung.');
    let cleaned = rawText.trim();
    // Strip markdown fences if present
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

    try {
      return JSON.parse(cleaned);
    } catch (_) {
      // Attempt to locate outermost JSON array or object
      const arrayStart = cleaned.indexOf('[');
      const arrayEnd = cleaned.lastIndexOf(']');
      if (arrayStart !== -1 && arrayEnd > arrayStart) {
        return JSON.parse(cleaned.slice(arrayStart, arrayEnd + 1));
      }
      const objStart = cleaned.indexOf('{');
      const objEnd = cleaned.lastIndexOf('}');
      if (objStart !== -1 && objEnd > objStart) {
        return JSON.parse(cleaned.slice(objStart, objEnd + 1));
      }
      throw new Error('Không thể đọc dữ liệu JSON từ phản hồi của Gemini AI.');
    }
  }

  async function callGemini({ prompt, apiKey, model, expectJson = true, temperature = 0.2 }) {
    const key = (apiKey || getApiKey()).trim();
    const selectedModel = model || getModel();

    if (!key) {
      throw new Error('Chưa cấu hình Gemini API Key. Vui lòng vào mục "Cài đặt Gemini AI" trong Admin để nhập khóa API.');
    }

    const endpoint = `${API_BASE}/${encodeURIComponent(selectedModel)}:generateContent?key=${encodeURIComponent(key)}`;

    const body = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }]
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
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
    } catch (networkErr) {
      throw new Error('Lỗi kết nối mạng tới Google Gemini API. Vui lòng kiểm tra đường truyền internet.');
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const apiMsg = data?.error?.message || `HTTP ${response.status}`;
      if (response.status === 400 && /API key/i.test(apiMsg)) {
        throw new Error('Gemini API Key không hợp lệ. Vui lòng kiểm tra lại khóa API.');
      }
      if (response.status === 403 && /free tier|billing/i.test(apiMsg)) {
        throw new Error(
          'Project của khóa API này chưa bật gói miễn phí (Free Tier) hoặc cần bật Billing trên Google AI Studio. Hãy tạo API Key mới tại https://aistudio.google.com/apikey.'
        );
      }
      if (response.status === 429) {
        throw new Error('Model này đang chạm giới hạn tốc độ (HTTP 429). Hãy thử đổi sang model "Gemini 3.1 Flash Lite" hoặc thử lại sau ít giây.');
      }
      if (response.status === 503) {
        throw new Error('Model đang quá tải tạm thời (HTTP 503). Hãy chọn model "Gemini 3.1 Flash Lite" trong Cài đặt.');
      }
      throw new Error(`Lỗi Gemini API: ${apiMsg}`);
    }

    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || '';
    if (!text) {
      const reason = data?.candidates?.[0]?.finishReason || 'UNKNOWN';
      throw new Error(`Gemini AI không trả về nội dung (lý do: ${reason}).`);
    }

    return expectJson ? extractJsonPayload(text) : text.trim();
  }

  /**
   * Test API key and selected model live
   */
  async function testConnection(apiKey, model) {
    const text = await callGemini({
      prompt: 'Chỉ trả lời đúng hai ký tự: OK',
      apiKey,
      model,
      expectJson: false,
      temperature: 0
    });
    return { ok: true, reply: text };
  }

  /**
   * Solve a batch of multiple-choice questions using Gemini AI.
   * mode: 'missing' (only missing answers/explanations) or 'all' (solve/explain all)
   */
  async function solveQuestions(questions, options = {}) {
    const {
      apiKey,
      model,
      subject = 'Tổng hợp',
      mode = 'missing',
      batchSize = 8,
      onProgress
    } = options;

    const targetList = questions.filter((q) => {
      if (mode === 'all') return true;
      return !q.answer || !q.explanation;
    });

    if (!targetList.length) {
      return { updatedCount: 0, resultsMap: {} };
    }

    const resultsMap = {};
    let processed = 0;

    for (let i = 0; i < targetList.length; i += batchSize) {
      const chunk = targetList.slice(i, i + batchSize);
      const rangeStart = i + 1;
      const rangeEnd = Math.min(i + chunk.length, targetList.length);

      if (typeof onProgress === 'function') {
        onProgress({
          current: processed,
          total: targetList.length,
          message: `Đang nhờ Gemini AI giải câu ${rangeStart}–${rangeEnd} / ${targetList.length}...`
        });
      }

      const payloadQuestions = chunk.map((q) => ({
        id: q.id,
        label: q.label || '',
        question: q.text,
        options: q.options.map((o) => `${o.key}. ${o.text}`),
        existingAnswer: q.answer || null
      }));

      const prompt = [
        `Bạn là giảng viên và chuyên gia giải đề thi môn "${subject}".`,
        'Nhiệm vụ: Giải chính xác từng câu hỏi trắc nghiệm dưới đây bằng tiếng Việt.',
        'Quy tắc bắt buộc:',
        '- Nếu câu hỏi đã có "existingAnswer" khác null, hãy kiểm chứng và viết lời giải chi tiết cho đáp án đúng đó (nếu existingAnswer chắc chắn sai rõ ràng thì sửa lại cho đúng).',
        '- Nếu "existingAnswer" là null, hãy tự tính toán / suy luận kỹ lưỡng để tìm ra 01 đáp án đúng nhất trong các lựa chọn (A, B, C, D...).',
        '- Viết lời giải chi tiết, súc tích, dễ hiểu, có công thức hoặc căn cứ lý thuyết nếu cần.',
        '- KHÔNG sử dụng emoji trong câu trả lời.',
        '- Trả về DUY NHẤT một mảng JSON hợp lệ theo đúng cấu trúc:',
        '[{"id": "id_cau_hoi", "answer": "A", "standard": "Chuyên đề / Tiêu chuẩn / Công thức ngắn gọn", "explanation": "Lời giải chi tiết bằng tiếng Việt"}]',
        '',
        'Danh sách câu hỏi cần giải:',
        JSON.stringify(payloadQuestions, null, 2)
      ].join('\n');

      const parsed = await callGemini({
        prompt,
        apiKey,
        model,
        expectJson: true,
        temperature: 0.15
      });

      const items = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.results) ? parsed.results : [];

      items.forEach((item) => {
        if (!item || !item.id) return;
        const normalizedAnswer = String(item.answer || '')
          .trim()
          .toUpperCase()
          .replace(/[^A-F]/g, '')
          .slice(0, 1);

        resultsMap[item.id] = {
          answer: normalizedAnswer,
          standard: String(item.standard || 'Giải bởi Gemini AI').trim(),
          explanation: String(item.explanation || '').trim()
        };
      });

      processed += chunk.length;
      if (typeof onProgress === 'function') {
        onProgress({
          current: processed,
          total: targetList.length,
          message: `Đã xử lý ${processed}/${targetList.length} câu hỏi...`
        });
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
      updatedCount++;
    });

    return { updatedCount, resultsMap };
  }

  /**
   * Solve or explain a single question on demand
   */
  async function solveSingleQuestion(question, options = {}) {
    const cloned = { ...question };
    const { updatedCount } = await solveQuestions([cloned], {
      ...options,
      mode: 'all',
      batchSize: 1
    });
    if (!updatedCount) {
      throw new Error('Gemini AI chưa trả về lời giải cho câu hỏi này.');
    }
    return {
      answer: cloned.answer,
      standard: cloned.standard || 'Giải bởi Gemini AI',
      explanation: cloned.explanation,
      solvedByAI: true
    };
  }

  window.EderZotaAI = {
    MODELS,
    getApiKey,
    setApiKey,
    getModel,
    setModel,
    isConfigured,
    bootstrapKeyFromHash,
    testConnection,
    solveQuestions,
    solveSingleQuestion
  };
})();
