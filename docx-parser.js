/**
 * EderZota — Word (.docx), PDF (.pdf) & Text (.txt) Exam Parser + Sample .docx Generator
 * Supports:
 * - Reading .docx directly in browser (JSZip OOXML inspection + Mammoth.js fallback)
 * - Reading .pdf directly in browser (PDF.js text-layer extraction with line/column reconstruction)
 * - Auto-detecting Azota-style marked answers:
 *   1. Asterisk before option (*A. / *B.)
 *   2. Underlined, highlighted, or colored option label/text in Word (.docx)
 *   3. Inline answer line (Đáp án: C / Chọn B / Key: D)
 *   4. End-of-document answer table (1.A  2.C  3-D ...)
 * - Generating valid downloadable Microsoft Word (.docx) sample files
 */

(function () {
  const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

  function cleanText(str) {
    return (str || '')
      .replace(/\u00A0/g, ' ')
      .replace(/\r/g, '')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  function isAccentColor(hex) {
    if (!hex) return false;
    const h = hex.replace('#', '').toUpperCase();
    if (h === 'AUTO' || h === '000000' || h === '111111' || h === '222222' || h === '333333' || h === 'FFFFFF') {
      return false;
    }
    return /^[0-9A-F]{6}$/.test(h);
  }

  /**
   * Extract structured paragraph records from a .docx File using JSZip + DOMParser
   * Preserves underline, highlight, and red/accent font color on option markers.
   */
  async function extractParagraphsFromDocxXml(arrayBuffer) {
    if (typeof JSZip === 'undefined') {
      throw new Error('JSZip chưa sẵn sàng');
    }
    const zip = await JSZip.loadAsync(arrayBuffer);
    const docXmlFile = zip.file('word/document.xml');
    if (!docXmlFile) {
      throw new Error('File .docx không hợp lệ (thiếu word/document.xml)');
    }
    const xmlStr = await docXmlFile.async('string');
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlStr, 'application/xml');
    const paragraphs = Array.from(xmlDoc.getElementsByTagNameNS('*', 'p'));

    const lines = [];

    paragraphs.forEach((p) => {
      const runs = Array.from(p.getElementsByTagNameNS('*', 'r'));
      if (!runs.length) return;

      let fullText = '';
      const markedSegments = [];
      let totalBoldChars = 0;
      let totalChars = 0;

      runs.forEach((r) => {
        const rPr = r.getElementsByTagNameNS('*', 'rPr')[0];
        let isUnderlined = false;
        let isHighlighted = false;
        let isColored = false;
        let isBold = false;

        if (rPr) {
          const uNode = rPr.getElementsByTagNameNS('*', 'u')[0];
          if (uNode) {
            const val = (uNode.getAttribute('w:val') || uNode.getAttribute('val') || 'single').toLowerCase();
            if (val !== 'none') isUnderlined = true;
          }

          const hlNode = rPr.getElementsByTagNameNS('*', 'highlight')[0];
          if (hlNode) {
            const val = (hlNode.getAttribute('w:val') || hlNode.getAttribute('val') || '').toLowerCase();
            if (val && val !== 'none') isHighlighted = true;
          }

          const colorNode = rPr.getElementsByTagNameNS('*', 'color')[0];
          if (colorNode) {
            const val = colorNode.getAttribute('w:val') || colorNode.getAttribute('val') || '';
            if (isAccentColor(val)) isColored = true;
          }

          const bNode = rPr.getElementsByTagNameNS('*', 'b')[0];
          if (bNode) {
            const val = (bNode.getAttribute('w:val') || bNode.getAttribute('val') || 'true').toLowerCase();
            if (val !== '0' && val !== 'false') isBold = true;
          }
        }

        let runText = '';
        Array.from(r.childNodes).forEach((child) => {
          const local = child.localName;
          if (local === 't') {
            runText += child.textContent || '';
          } else if (local === 'tab') {
            runText += '\t';
          } else if (local === 'br' || local === 'cr') {
            runText += '\n';
          }
        });

        if (!runText) return;

        const start = fullText.length;
        fullText += runText;
        const trimmedLen = runText.trim().length;
        totalChars += trimmedLen;
        if (isBold) totalBoldChars += trimmedLen;

        if (isUnderlined || isHighlighted || isColored) {
          markedSegments.push({
            start,
            end: fullText.length,
            text: runText,
            reason: isUnderlined ? 'underline' : isHighlighted ? 'highlight' : 'color'
          });
        }
      });

      // Split if manual line breaks exist inside a single Word paragraph
      const subLines = fullText.split('\n');
      let offset = 0;
      subLines.forEach((sub) => {
        const subStart = offset;
        const subEnd = offset + sub.length;
        offset = subEnd + 1;

        const cleaned = cleanText(sub);
        if (!cleaned) return;

        // Determine if any option label in this subline has strong formatting mark
        const subMarked = markedSegments
          .filter((seg) => seg.end > subStart && seg.start < subEnd)
          .map((seg) => seg.text.trim())
          .filter(Boolean);

        // Detect marked option keys (e.g. underlined "A." or red "B. 280 mm")
        const markedOptionKeys = new Set();
        subMarked.forEach((segText) => {
          const m = segText.match(/^\*?\s*([A-F])\s*[.):]/i);
          if (m) {
            markedOptionKeys.add(m[1].toUpperCase());
          } else if (/^[A-F]$/i.test(segText)) {
            // Check if the subline starts with that letter followed by . or )
            const rx = new RegExp(`(?:^|\\s)${segText}\\s*[.)]`, 'i');
            if (rx.test(sub)) {
              markedOptionKeys.add(segText.toUpperCase());
            }
          }
        });

        // If the entire option line is marked (underlined / red / highlighted)
        const optHead = cleaned.match(/^\*?\s*([A-F])\s*[.):]\s*(.+)$/i);
        if (optHead && subMarked.length > 0) {
          const joinedMarked = subMarked.join(' ');
          if (joinedMarked.length >= Math.min(2, cleaned.length)) {
            markedOptionKeys.add(optHead[1].toUpperCase());
          }
        }

        lines.push({
          text: cleaned,
          raw: sub,
          markedOptionKeys: Array.from(markedOptionKeys),
          isAllBold: totalChars > 0 && totalBoldChars === totalChars
        });
      });
    });

    return lines;
  }

  /**
   * Fallback parser using Mammoth.js HTML output
   */
  async function extractParagraphsFromMammoth(arrayBuffer) {
    if (typeof mammoth === 'undefined') {
      throw new Error('Thư viện Mammoth.js chưa được tải.');
    }
    const result = await mammoth.convertToHtml({ arrayBuffer });
    const parser = new DOMParser();
    const doc = parser.parseFromString(result.value || '', 'text/html');
    const blocks = Array.from(doc.querySelectorAll('p, li, tr'));
    const lines = [];

    blocks.forEach((el) => {
      const text = cleanText(el.textContent || '');
      if (!text) return;

      const markedOptionKeys = new Set();
      el.querySelectorAll('u, mark').forEach((tag) => {
        const t = cleanText(tag.textContent || '');
        const m = t.match(/^\*?\s*([A-F])(?:\s*[.):]|$)/i);
        if (m) markedOptionKeys.add(m[1].toUpperCase());
      });

      lines.push({
        text,
        raw: el.textContent || '',
        markedOptionKeys: Array.from(markedOptionKeys),
        isAllBold: false
      });
    });

    return lines;
  }

  /**
   * Split an inline multi-option line like:
   * "A. 10 mm   B. 20 mm   C. 30 mm   D. 40 mm"
   * into individual option objects.
   */
  function splitInlineOptions(lineText, markedKeys) {
    const markedSet = new Set(markedKeys || []);
    // Match option delimiters at start or after whitespace/tab
    const regex = /(?:^|\s)(\*?\s*[A-F])\s*[.)]\s+/g;
    const matches = [];
    let m;

    while ((m = regex.exec(lineText)) !== null) {
      const token = m[1].trim();
      const hasStar = token.startsWith('*');
      const key = token.replace('*', '').trim().toUpperCase();
      // Guard against false positive letters inside normal prose (require ascending sequence or starting at A)
      if (matches.length === 0 && m.index > 3) {
        return null;
      }
      matches.push({
        key,
        hasStar,
        matchStart: m.index,
        contentStart: regex.lastIndex
      });
    }

    if (matches.length === 0) return null;

    // Validate option keys look like consecutive choices (e.g. A..B..C..D or single A/B/C/D)
    if (matches.length > 1) {
      const seen = new Set();
      for (const item of matches) {
        if (seen.has(item.key)) return null;
        seen.add(item.key);
      }
      const firstIdx = OPTION_KEYS.indexOf(matches[0].key);
      const secondIdx = OPTION_KEYS.indexOf(matches[1].key);
      if (secondIdx <= firstIdx) return null;
    }

    const parsed = [];
    for (let i = 0; i < matches.length; i++) {
      const cur = matches[i];
      const next = matches[i + 1];
      const content = cleanText(
        lineText.slice(cur.contentStart, next ? next.matchStart : lineText.length)
      );
      if (!content) continue;
      parsed.push({
        key: cur.key,
        text: content,
        isCorrect: cur.hasStar || markedSet.has(cur.key)
      });
    }

    return parsed.length ? parsed : null;
  }

  /**
   * Parse an answer key table (often placed at the end of Word exams):
   * e.g. "1.A  2.C  3.B  4-D" or "Câu 1: A | Câu 2: B"
   */
  function extractAnswerKeyMap(lines) {
    const map = {};
    let answerSectionStarted = false;

    lines.forEach((lineObj) => {
      const line = lineObj.text;
      if (/^(bảng\s*đáp\s*án|đáp\s*án\s*tham\s*khảo|đáp\s*án\s*đề|answer\s*key)/i.test(line)) {
        answerSectionStarted = true;
      }
      // Match pairs like "1.A", "1-A", "1: A", "Câu 1: A"
      const pairRegex = /(?:câu\s*)?(\d{1,3})\s*[.\-:)\s]\s*([A-F])(?=\s|$|[;,|])/gi;
      const pairs = Array.from(line.matchAll(pairRegex));

      if (answerSectionStarted || pairs.length >= 3) {
        pairs.forEach((p) => {
          const num = parseInt(p[1], 10);
          const ans = p[2].toUpperCase();
          if (num >= 1 && num <= 300) {
            map[num] = ans;
          }
        });
      }
    });

    return map;
  }

  /**
   * Core Exam Parser: converts array of structured line objects into EderZota questions.
   */
  function parseLinesToQuestions(lineObjects) {
    const answerKeyMap = extractAnswerKeyMap(lineObjects);
    const questions = [];
    let current = null;
    let inAnswerSection = false;

    const flushCurrent = () => {
      if (!current) return;
      if (current.text && current.options.length >= 2) {
        // Deduplicate options by key
        const uniqueOpts = [];
        const seen = new Set();
        current.options.forEach((opt) => {
          if (!seen.has(opt.key)) {
            seen.add(opt.key);
            uniqueOpts.push({ key: opt.key, text: opt.text });
          }
        });
        current.options = uniqueOpts;
        questions.push(current);
      }
      current = null;
    };

    lineObjects.forEach((lineObj) => {
      const line = cleanText(lineObj.text);
      if (!line) return;

      // Stop creating questions if we hit the standalone end-of-doc answer key table
      if (/^(bảng\s*đáp\s*án|đáp\s*án\s*tổng\s*hợp|answer\s*key)\b/i.test(line)) {
        flushCurrent();
        inAnswerSection = true;
        return;
      }
      if (inAnswerSection) return;

      // Check question start: "Câu 1:", "Câu 1.", "Bài 1:", "Question 1:", or "1." / "1)"
      const qMatch =
        line.match(/^(Câu|Bài|Question)\s*(\d+(?:\s*\([^)]+\))?)\s*[:.)\-]?\s*(.*)$/i) ||
        (!current || current.options.length >= 2
          ? line.match(/^(\d{1,3})\s*[.)]\s+(.+)$/)
          : null);

      if (qMatch) {
        // Avoid misidentifying an answer-key line like "1. A  2. B  3. C" as a question
        const keyPairs = line.match(/\d{1,3}\s*[.\-:]\s*[A-F](?:\s|$)/gi);
        if (keyPairs && keyPairs.length >= 3) {
          return;
        }

        flushCurrent();
        let label = '';
        let number = questions.length + 1;
        let qText = '';

        if (/^(câu|bài|question)/i.test(qMatch[1])) {
          const rawNum = parseInt(qMatch[2], 10);
          if (!Number.isNaN(rawNum)) number = rawNum;
          label = `Câu ${qMatch[2].trim()}`;
          qText = cleanText(qMatch[3]);
        } else {
          number = parseInt(qMatch[1], 10);
          label = `Câu ${number}`;
          qText = cleanText(qMatch[2]);
        }

        current = {
          id: `q-${Date.now()}-${questions.length + 1}`,
          number,
          label,
          text: qText,
          options: [],
          answer: '',
          standard: '',
          explanation: '',
          solvedByAI: false
        };
        return;
      }

      if (!current) return;

      // Check inline Answer line: "Đáp án: C" / "Đáp án đúng: B" / "Chọn: A" / "Key: D"
      const ansMatch = line.match(/^(?:đáp\s*án(?:\s*đúng)?|chọn|key|answer)\s*[:\-]?\s*([A-F])\b(.*)$/i);
      if (ansMatch) {
        current.answer = ansMatch[1].toUpperCase();
        const extra = cleanText(ansMatch[2].replace(/^[\s.\-–:]+/, ''));
        if (extra && !current.explanation) {
          current.explanation = extra;
        }
        return;
      }

      // Check Standard / Reference line: "Tiêu chuẩn: ..." / "Căn cứ: ..."
      const stdMatch = line.match(/^(?:tiêu\s*chuẩn|căn\s*cứ|kiến\s*thức|nguồn)\s*[:\-]\s*(.+)$/i);
      if (stdMatch) {
        current.standard = cleanText(stdMatch[1]);
        return;
      }

      // Check Explanation line: "Giải thích: ..." / "Lời giải: ..." / "Hướng dẫn: ..."
      const expMatch = line.match(/^(?:giải\s*thích|lời\s*giải|hướng\s*dẫn(?:\s*giải)?|hd|giải)\s*[:\-]\s*(.+)$/i);
      if (expMatch) {
        current.explanation = current.explanation
          ? `${current.explanation} ${cleanText(expMatch[1])}`
          : cleanText(expMatch[1]);
        return;
      }

      // Check Options (single option or multiple options on one line)
      const inlineOpts = splitInlineOptions(line, lineObj.markedOptionKeys);
      if (inlineOpts && inlineOpts.length > 0) {
        inlineOpts.forEach((opt) => {
          current.options.push({ key: opt.key, text: opt.text });
          if (opt.isCorrect && !current.answer) {
            current.answer = opt.key;
          }
        });
        return;
      }

      // Continuation text
      if (current.explanation) {
        current.explanation += ' ' + line;
      } else if (current.options.length === 0) {
        current.text = current.text ? `${current.text} ${line}` : line;
      } else {
        // Append to last option if multi-line option text
        const lastOpt = current.options[current.options.length - 1];
        lastOpt.text += ' ' + line;
      }
    });

    flushCurrent();

    // Apply end-of-document answer key table for questions still missing an answer
    questions.forEach((q, idx) => {
      if (!q.answer) {
        const mapped = answerKeyMap[q.number] || answerKeyMap[idx + 1];
        if (mapped && q.options.some((o) => o.key === mapped)) {
          q.answer = mapped;
        }
      }
      // Clean temporary helper prop
      delete q.number;
    });

    const withAnswer = questions.filter((q) => Boolean(q.answer)).length;
    const withExplanation = questions.filter((q) => Boolean(q.explanation)).length;

    return {
      questions,
      stats: {
        total: questions.length,
        withAnswer,
        missingAnswer: questions.length - withAnswer,
        withExplanation,
        missingExplanation: questions.length - withExplanation
      }
    };
  }

  /**
   * Parse raw plain text into questions
   */
  function parseRawText(rawText) {
    const lineObjects = (rawText || '')
      .replace(/\r/g, '')
      .split('\n')
      .map((line) => ({
        text: cleanText(line),
        raw: line,
        markedOptionKeys: [],
        isAllBold: false
      }))
      .filter((l) => l.text);

    return {
      ...parseLinesToQuestions(lineObjects),
      rawText: lineObjects.map((l) => l.text).join('\n')
    };
  }

  /**
   * Extract structured line objects from a PDF ArrayBuffer using PDF.js
   * Groups text items by visual baseline (Y coordinate) and sorts left-to-right (X coordinate).
   */
  async function extractLinesFromPdf(arrayBuffer, onProgress) {
    const pdfjsLib = window.pdfjsLib;
    if (!pdfjsLib) {
      throw new Error('Thư viện PDF.js chưa được tải. Vui lòng kiểm tra kết nối mạng và tải lại trang.');
    }

    if (pdfjsLib.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }

    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
    const pdf = await loadingTask.promise;
    const totalPages = pdf.numPages;
    const allLines = [];

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      if (typeof onProgress === 'function') {
        onProgress({
          page: pageNum,
          totalPages,
          message: `Đang đọc trang PDF ${pageNum}/${totalPages}...`
        });
      }

      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const items = (textContent.items || []).filter((it) => it && typeof it.str === 'string');

      // Group items by Y baseline (tolerance 3.5 pt)
      const rows = [];
      items.forEach((it) => {
        const rawStr = it.str;
        if (!rawStr) return;
        const tx = it.transform || [1, 0, 0, 1, 0, 0];
        const x = tx[4] || 0;
        const y = tx[5] || 0;
        const width = it.width || 0;

        let targetRow = null;
        for (let r = 0; r < rows.length; r++) {
          if (Math.abs(rows[r].y - y) <= 3.5) {
            targetRow = rows[r];
            break;
          }
        }
        if (!targetRow) {
          targetRow = { y, chunks: [] };
          rows.push(targetRow);
        }
        targetRow.chunks.push({ x, width, str: rawStr });
      });

      // PDF coordinates have Y increasing upward -> sort descending for top-to-bottom reading order
      rows.sort((a, b) => b.y - a.y);

      rows.forEach((row) => {
        row.chunks.sort((a, b) => a.x - b.x);
        let lineStr = '';
        let prevEnd = null;

        row.chunks.forEach((ch) => {
          if (prevEnd !== null) {
            const gap = ch.x - prevEnd;
            if (gap > 2.5 && !lineStr.endsWith(' ') && !ch.str.startsWith(' ')) {
              lineStr += gap > 18 ? '   ' : ' ';
            }
          }
          lineStr += ch.str;
          prevEnd = ch.x + ch.width;
        });

        const cleaned = cleanText(lineStr);
        if (
          cleaned &&
          !/^file:\/\/\//i.test(cleaned) &&
          !/^(?:trang\s*)?\d{1,3}\s*\/\s*\d{1,3}$/i.test(cleaned)
        ) {
          allLines.push({
            text: cleaned,
            raw: lineStr,
            markedOptionKeys: [],
            isAllBold: false
          });
        }
      });
    }

    const rawText = allLines.map((l) => l.text).join('\n');
    return {
      lines: allLines,
      rawText,
      pageCount: totalPages,
      isLikelyScanned: rawText.replace(/\s+/g, '').length < 40
    };
  }

  /**
   * Parse uploaded File (.docx, .pdf, or .txt)
   */
  async function parseUploadedFile(file, options = {}) {
    if (!file) throw new Error('Không tìm thấy tệp tải lên.');
    const name = file.name.toLowerCase();

    if (name.endsWith('.txt')) {
      const text = await file.text();
      return {
        ...parseRawText(text),
        sourceFormat: 'txt'
      };
    }

    if (name.endsWith('.pdf')) {
      const arrayBuffer = await file.arrayBuffer();
      const pdfData = await extractLinesFromPdf(arrayBuffer, options.onProgress);
      const parsed = parseLinesToQuestions(pdfData.lines);
      return {
        ...parsed,
        rawText: pdfData.rawText,
        pageCount: pdfData.pageCount,
        isScannedPdf: pdfData.isLikelyScanned || parsed.questions.length === 0,
        sourceFormat: 'pdf'
      };
    }

    if (name.endsWith('.doc') && !name.endsWith('.docx')) {
      throw new Error(
        'Định dạng .doc cũ chưa hỗ trợ trực tiếp trên trình duyệt. Vui lòng mở file trong Word và chọn "Save As -> .docx" hoặc xuất sang ".pdf" rồi tải lên lại.'
      );
    }

    if (!name.endsWith('.docx')) {
      throw new Error('Vui lòng chọn tệp Word (.docx), PDF (.pdf) hoặc văn bản (.txt).');
    }

    const arrayBuffer = await file.arrayBuffer();
    let lineObjects = [];

    try {
      lineObjects = await extractParagraphsFromDocxXml(arrayBuffer);
    } catch (xmlErr) {
      console.warn('Fallback to Mammoth parser:', xmlErr);
      lineObjects = await extractParagraphsFromMammoth(arrayBuffer);
    }

    if (!lineObjects.length) {
      lineObjects = await extractParagraphsFromMammoth(arrayBuffer);
    }

    const result = parseLinesToQuestions(lineObjects);
    return {
      ...result,
      rawText: lineObjects.map((l) => l.text).join('\n'),
      sourceFormat: 'docx'
    };
  }

  /**
   * Escape XML special chars for OOXML .docx generation
   */
  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * Build a valid Microsoft Word (.docx) Blob client-side using JSZip
   */
  async function generateSampleDocxBlob(mode = 'unsolved') {
    if (typeof JSZip === 'undefined') {
      throw new Error('Không thể tạo file .docx mẫu vì JSZip chưa được tải.');
    }

    const isSolved = mode === 'solved';

    const paragraphsXml = [];
    const addP = (text, opts = {}) => {
      const rPrParts = [];
      if (opts.bold) rPrParts.push('<w:b/>');
      if (opts.underline) rPrParts.push('<w:u w:val="single"/>');
      if (opts.color) rPrParts.push(`<w:color w:val="${opts.color}"/>`);
      if (opts.size) rPrParts.push(`<w:sz w:val="${opts.size}"/>`);
      const rPr = rPrParts.length ? `<w:rPr>${rPrParts.join('')}</w:rPr>` : '';
      paragraphsXml.push(
        `<w:p><w:r>${rPr}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`
      );
    };

    if (!isSolved) {
      addP('ĐỀ KIỂM TRA TRẮC NGHIỆM TỔNG HỢP (MẪU CHƯA CÓ ĐÁP ÁN)', { bold: true, size: 28, color: '1E40AF' });
      addP('Tải file Word này lên EderZota và bấm "Gemini AI tự giải" để AI tự động tìm đáp án và viết lời giải chi tiết.');
      addP('');

      const sampleUnsolved = [
        {
          q: 'Câu 1: Trong bản vẽ kỹ thuật, khổ giấy A3 có kích thước tiêu chuẩn là bao nhiêu?',
          opts: ['A. 210 x 297 mm', 'B. 297 x 420 mm', 'C. 420 x 594 mm', 'D. 594 x 841 mm']
        },
        {
          q: 'Câu 2: Đạo hàm của hàm số y = x^3 - 3x^2 + 2x - 5 là:',
          opts: ['A. 3x^2 - 6x + 2', 'B. 3x^2 - 3x + 2', 'C. x^2 - 6x + 2', 'D. 3x^2 - 6x - 5']
        },
        {
          q: 'Câu 3: Trong HTML5, thẻ nào sau đây được dùng để định nghĩa phần điều hướng (navigation links) của trang web?',
          opts: ['A. <section>', 'B. <header>', 'C. <nav>', 'D. <aside>']
        },
        {
          q: 'Câu 4: Đơn vị đo công suất điện trong hệ đo lường quốc tế SI là gì?',
          opts: ['A. Jun (J)', 'B. Oát (W)', 'C. Vôn (V)', 'D. Ampe (A)']
        },
        {
          q: 'Câu 5: Chọn đáp án đúng để hoàn thành câu tiếng Anh: "If she _____ harder, she would pass the final exam."',
          opts: ['A. studies', 'B. studied', 'C. has studied', 'D. will study']
        }
      ];

      sampleUnsolved.forEach((item) => {
        addP(item.q, { bold: true });
        item.opts.forEach((opt) => addP(opt));
        addP('');
      });
    } else {
      addP('ĐỀ TRẮC NGHIỆM CHUẨN AZOTA (CÓ ĐÁP ÁN GẠCH CHÂN & ĐỎ)', { bold: true, size: 28, color: '1E40AF' });
      addP('EderZota tự động nhận diện đáp án được gạch chân hoặc tô màu đỏ trong file Word.');
      addP('');

      const sampleSolved = [
        {
          q: 'Câu 1: Khổ giấy A4 có kích thước theo tiêu chuẩn TCVN 7285:2003 là:',
          opts: [
            { t: 'A. 210 x 297 mm', correct: true },
            { t: 'B. 297 x 420 mm', correct: false },
            { t: 'C. 420 x 594 mm', correct: false },
            { t: 'D. 148 x 210 mm', correct: false }
          ],
          exp: 'Lời giải: Khổ giấy A4 tiêu chuẩn ISO 216 / TCVN 7285 có kích thước 210 x 297 mm.'
        },
        {
          q: 'Câu 2: Trong bản vẽ kỹ thuật, nét đứt mảnh dùng để vẽ:',
          opts: [
            { t: 'A. Đường bao thấy', correct: false },
            { t: 'B. Đường bao khuất, cạnh khuất', correct: true },
            { t: 'C. Đường tâm, trục đối xứng', correct: false },
            { t: 'D. Đường kích thước', correct: false }
          ],
          exp: 'Lời giải: Theo TCVN 8-24:2002, nét đứt mảnh dùng biểu diễn đường bao khuất và cạnh khuất của vật thể.'
        },
        {
          q: 'Câu 3: Tỉ lệ 2:1 trên bản vẽ kỹ thuật thuộc loại tỉ lệ nào?',
          opts: [
            { t: 'A. Tỉ lệ nguyên hình', correct: false },
            { t: 'B. Tỉ lệ thu nhỏ', correct: false },
            { t: 'C. Tỉ lệ phóng to', correct: true },
            { t: 'D. Tỉ lệ không tiêu chuẩn', correct: false }
          ],
          exp: 'Lời giải: Tỉ lệ có dạng X:1 (X > 1) là tỉ lệ phóng to; 1:1 là nguyên hình; 1:X là thu nhỏ.'
        },
        {
          q: 'Câu 4: HTTP status code 404 mang ý nghĩa gì?',
          opts: [
            { t: 'A. Yêu cầu thành công', correct: false },
            { t: 'B. Không có quyền truy cập', correct: false },
            { t: 'C. Lỗi máy chủ nội bộ', correct: false },
            { t: 'D. Không tìm thấy tài nguyên (Not Found)', correct: true }
          ],
          exp: 'Lời giải: Mã 404 Not Found cho biết máy chủ không tìm thấy tài nguyên ứng với đường dẫn được yêu cầu.'
        }
      ];

      sampleSolved.forEach((item) => {
        addP(item.q, { bold: true });
        item.opts.forEach((opt) =>
          addP(opt.t, opt.correct ? { underline: true, color: 'C00000', bold: true } : {})
        );
        addP(item.exp);
        addP('');
      });
    }

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

    const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphsXml.join('\n    ')}
    <w:sectPr/>
  </w:body>
</w:document>`;

    const zip = new JSZip();
    zip.file('[Content_Types].xml', contentTypesXml);
    zip.folder('_rels').file('.rels', relsXml);
    zip.folder('word').file('document.xml', documentXml);

    return zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });
  }

  window.EderZotaDocx = {
    parseUploadedFile,
    parseRawText,
    generateSampleDocxBlob
  };
})();
