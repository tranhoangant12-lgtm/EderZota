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

  const SUBSCRIPT_MAP = {
    '0': '₀',
    '1': '₁',
    '2': '₂',
    '3': '₃',
    '4': '₄',
    '5': '₅',
    '6': '₆',
    '7': '₇',
    '8': '₈',
    '9': '₉',
    '+': '₊',
    '-': '₋',
    '−': '₋',
    '–': '₋',
    '=': '₌',
    '(': '₍',
    ')': '₎'
  };

  const SUPERSCRIPT_MAP = {
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
    '+': '⁺',
    '-': '⁻',
    '−': '⁻',
    '–': '⁻',
    '=': '⁼',
    '(': '⁽',
    ')': '⁾',
    n: 'ⁿ',
    '°': '°'
  };

  function cleanText(str) {
    return (str || '')
      .replace(/\u00A0/g, ' ')
      .replace(/\r/g, '')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  function escapeHtmlText(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Convert a subscript or superscript fragment into clean text:
   * - Uses native Unicode glyphs for digits/signs (Fe₂O₃, CO₂, Ca²⁺, SO₄²⁻, [NO]², 10⁻⁵)
   * - Uses clean `_X` / `_{...}` / `^{...}` when containing letters without full Unicode glyphs (K_P, K_C, v_max)
   */
  function formatScriptText(raw, type, followedByAlpha = false) {
    const str = String(raw || '').trim();
    if (!str) return '';

    // Preserve standalone degree sign cleanly
    if (type === 'sup' && (str === '°' || str === 'º')) {
      return '°';
    }

    const map = type === 'sub' ? SUBSCRIPT_MAP : SUPERSCRIPT_MAP;
    let allMapped = true;
    let mapped = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (Object.prototype.hasOwnProperty.call(map, ch)) {
        mapped += map[ch];
      } else {
        allMapped = false;
        break;
      }
    }
    if (allMapped) return mapped;

    const marker = type === 'sub' ? '_' : '^';
    if (str.length === 1 && /[A-Za-z0-9]/.test(str) && !followedByAlpha) {
      return `${marker}${str}`;
    }
    return `${marker}{${str}}`;
  }

  const UNICODE_SUB_TO_ASCII = {
    '₀': '0',
    '₁': '1',
    '₂': '2',
    '₃': '3',
    '₄': '4',
    '₅': '5',
    '₆': '6',
    '₇': '7',
    '₈': '8',
    '₉': '9',
    '₊': '+',
    '₋': '-',
    '₌': '=',
    '₍': '(',
    '₎': ')'
  };

  const UNICODE_SUP_TO_ASCII = {
    '⁰': '0',
    '¹': '1',
    '²': '2',
    '³': '3',
    '⁴': '4',
    '⁵': '5',
    '⁶': '6',
    '⁷': '7',
    '⁸': '8',
    '₉': '9',
    '⁹': '9',
    '⁺': '+',
    '⁻': '-',
    '⁼': '=',
    '⁽': '(',
    '⁾': ')',
    'ⁿ': 'n',
    'ⁱ': 'i'
  };

  function convertUnicodeScriptsToLatex(str) {
    let out = String(str || '');
    // Contiguous Unicode subscript runs -> _{...}
    out = out.replace(/[₀-₉₊₋₌₍₎]+/g, (m) => {
      const ascii = m
        .split('')
        .map((c) => UNICODE_SUB_TO_ASCII[c] || c)
        .join('');
      return `_{${ascii}}`;
    });
    // Contiguous Unicode superscript runs -> ^{...}
    out = out.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱ]+/g, (m) => {
      const ascii = m
        .split('')
        .map((c) => UNICODE_SUP_TO_ASCII[c] || c)
        .join('');
      return `^{${ascii}}`;
    });
    return out;
  }

  function replaceCommonSymbolsForLatex(str) {
    return String(str || '')
      .replace(/°/g, '^{\\circ}')
      .replace(/⇌|⇄/g, ' \\rightleftharpoons ')
      .replace(/⟶|→/g, ' \\rightarrow ')
      .replace(/←/g, ' \\leftarrow ')
      .replace(/⇒/g, ' \\Rightarrow ')
      .replace(/⇔/g, ' \\Leftrightarrow ')
      .replace(/×/g, ' \\times ')
      .replace(/·/g, ' \\cdot ')
      .replace(/÷/g, ' \\div ')
      .replace(/±/g, ' \\pm ')
      .replace(/≤/g, ' \\le ')
      .replace(/≥/g, ' \\ge ')
      .replace(/≠/g, ' \\ne ')
      .replace(/≈/g, ' \\approx ')
      .replace(/∞/g, ' \\infty ')
      .replace(/Δ|∆/g, '\\Delta ')
      .replace(/α/g, '\\alpha ')
      .replace(/β/g, '\\beta ')
      .replace(/γ/g, '\\gamma ')
      .replace(/λ/g, '\\lambda ')
      .replace(/μ/g, '\\mu ')
      .replace(/π/g, '\\pi ')
      .replace(/ρ/g, '\\rho ')
      .replace(/σ/g, '\\sigma ')
      .replace(/θ/g, '\\theta ')
      .replace(/φ/g, '\\phi ')
      .replace(/ω/g, '\\omega ')
      .replace(/Ω/g, '\\Omega ')
      .replace(/η/g, '\\eta ')
      .replace(/√\(([^()]+)\)/g, '\\sqrt{$1}')
      .replace(/√([A-Za-z0-9]+)/g, '\\sqrt{$1}');
  }

  /**
   * Wrap multi-letter chemical species inside math formulas (e.g. CO_{2}, Fe_{2}O_{3}, NO, H_{2}O)
   * with \mathrm{...} so they typeset upright per IUPAC standard.
   */
  function stylizeChemTokensInLatex(str) {
    return String(str || '').replace(
      /(?<!\\)(?<!\w)((?:(?:Fe|Ca|Cu|Mg|Mn|Na|Cl|Al|Zn|Ag|Au|Ba|Pb|Hg|Cr|Ni|Co|Si|Br|Li|Be|He|Ne|Ar|NH|OH|NO|SO|CO|PO|CH|H|O|N|C|S|P|K|I|F)(?:_\{[0-9]+\})?){1,6}(?:\^\{[0-9]*[+-]\})?)(?![A-Za-z])/g,
      (match) => {
        // Leave single math variables like P, K, C, S, N, F, H, O alone unless they carry subscript/charge or are multi-atom
        if (/^[A-Z]$/.test(match)) return match;
        if (/^(?:CO|NO|OH|NH|Fe|Ca|Cu|Mg|Mn|Na|Cl|Al|Zn|Ag|Ba|Pb|SO|PO|CH)$/.test(match)) {
          return `\\mathrm{${match}}`;
        }
        if (/_\{[0-9]+\}|\^\{[0-9]*[+-]\}/.test(match) && /[A-Z]/.test(match)) {
          return `\\mathrm{${match}}`;
        }
        return match;
      }
    );
  }

  /**
   * Strip one pair of redundant outer parentheses from a fraction numerator/denominator
   * ONLY if the opening '(' matches the final ')' and there is no inner '/' that needs grouping.
   */
  function stripRedundantOuterParens(expr) {
    const s = expr.trim();
    if (!s.startsWith('(') || !s.endsWith(')')) return s;
    let depth = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') depth++;
      else if (s[i] === ')') {
        depth--;
        if (depth === 0 && i < s.length - 1) return s; // '(' closed before end
      }
    }
    const inner = s.slice(1, -1).trim();
    if (inner.includes('/')) return s; // keep parens for readability e.g. (P(CO)/P°)
    return inner;
  }

  /**
   * Convert top-level '/' divisions inside a formula segment into real stacked \dfrac{num}{den}.
   * Examples:
   *   "(P(CO₂)/P°)³/(P(CO)/P°)³" -> "\dfrac{(P(\mathrm{CO}_{2})/P^{\circ})^{3}}{(P(\mathrm{CO})/P^{\circ})^{3}}"
   *   "1/2 mv^2" -> "\dfrac{1}{2} mv^2"
   *   "(v - v_0)/t" -> "\dfrac{v - v_0}{t}"
   */
  function convertDivisionsToDfrac(tex) {
    // First handle simple leading/inline numeric fractions like "1/2 mv^2" or "3/4 x"
    let s = String(tex || '').replace(
      /(^|[\s=+\-(])(\d{1,3})\/(\d{1,3})(?=\s*[A-Za-z\\(]|$|\s|[+\-)])/g,
      '$1\\dfrac{$2}{$3}'
    );

    // Find a top-level '/' (outside parentheses/brackets/braces)
    const findTopLevelSlash = (str) => {
      let pDepth = 0;
      let bDepth = 0;
      let cDepth = 0;
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (ch === '(') pDepth++;
        else if (ch === ')') pDepth = Math.max(0, pDepth - 1);
        else if (ch === '[') bDepth++;
        else if (ch === ']') bDepth = Math.max(0, bDepth - 1);
        else if (ch === '{') cDepth++;
        else if (ch === '}') cDepth = Math.max(0, cDepth - 1);
        else if (ch === '/' && pDepth === 0 && bDepth === 0 && cDepth === 0) {
          return i;
        }
      }
      return -1;
    };

    const slashIdx = findTopLevelSlash(s);
    if (slashIdx > 0 && slashIdx < s.length - 1) {
      const left = s.slice(0, slashIdx).trim();
      const right = s.slice(slashIdx + 1).trim();
      if (left && right && !/[=<>]/.test(left) && !/[=<>]/.test(right)) {
        return `\\dfrac{${stripRedundantOuterParens(left)}}{${stripRedundantOuterParens(right)}}`;
      }
    }
    return s;
  }

  /**
   * Convert a plain math/physics/chemistry formula expression into clean LaTeX for KaTeX.
   */
  function plainFormulaToLatex(expr, { isChemReaction = false } = {}) {
    let s = String(expr || '').trim();
    if (!s) return '';

    s = convertUnicodeScriptsToLatex(s);
    s = replaceCommonSymbolsForLatex(s);

    // Normalize shorthand exponents like ^-5, ^2+, ^2, ^n -> ^{-5}, ^{2+}, ^{2}, ^{n}
    s = s.replace(/\^([+-]?\d+[+-]?|[A-Za-z]|[+-])(?![A-Za-z0-9{])/g, '^{$1}');
    // Normalize shorthand subscripts like K_P, E_đ, v_0, v_max -> K_{P}, E_{\text{đ}}, v_{0}
    s = s.replace(/_([A-Za-z0-9đĐ]{1,4})(?![A-Za-z0-9_{])/g, (_, sub) =>
      /[đĐ]/.test(sub) ? `_{\\text{${sub}}}` : `_{${sub}}`
    );
    s = s.replace(/_\{([^{}]*[đĐà-ỹÀ-Ỹ][^{}]*)\}/g, '_{\\text{$1}}');

    if (isChemReaction) {
      // Render entire chemical reaction cleanly upright (\mathrm) with arrows/plus preserved
      const parts = s.split(/(\s*(?:\\rightleftharpoons|\\rightarrow|\\leftarrow|\+)\s*)/);
      return parts
        .map((part) => {
          if (/^\s*(?:\\rightleftharpoons|\\rightarrow|\\leftarrow|\+)\s*$/.test(part)) {
            return part;
          }
          const t = part.trim();
          if (!t) return '';
          return `\\mathrm{${t}}`;
        })
        .join('');
    }

    // Split on top-level comparison/equals operators so RHS/LHS convert fractions cleanly
    const relSplit = s.split(/(\s*(?:=|\\le|\\ge|\\ne|\\approx|<|>)\s*)/);
    const converted = relSplit
      .map((seg) => {
        if (/^\s*(?:=|\\le|\\ge|\\ne|\\approx|<|>)\s*$/.test(seg)) return seg;
        const fracSeg = convertDivisionsToDfrac(seg.trim());
        return stylizeChemTokensInLatex(fracSeg);
      })
      .join('');

    return converted;
  }

  function renderKatexHtml(tex, displayMode = false) {
    if (typeof window !== 'undefined' && window.katex && typeof window.katex.renderToString === 'function') {
      try {
        return window.katex.renderToString(tex, {
          displayMode,
          throwOnError: false,
          strict: 'ignore',
          trust: false
        });
      } catch (_) {
        // fall through to fallback
      }
    }
    return null;
  }

  /**
   * Fallback HTML formatter (used when KaTeX CDN is offline)
   */
  function formatFormulaHtmlFallback(escapedHtml) {
    let html = escapedHtml;
    html = html.replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\{([^{}]*)\}/g, '$1');
    const latexSymbols = [
      [/\\rightleftharpoons\b/g, '⇌'],
      [/\\leftrightarrow\b/g, '↔'],
      [/\\rightarrow\b|\\to\b/g, '→'],
      [/\\leftarrow\b/g, '←'],
      [/\\times\b/g, '×'],
      [/\\cdot\b/g, '·'],
      [/\\pm\b/g, '±'],
      [/\\le\b|\\leq\b/g, '≤'],
      [/\\ge\b|\\geq\b/g, '≥'],
      [/\\ne\b|\\neq\b/g, '≠'],
      [/\\approx\b/g, '≈'],
      [/\\infty\b/g, '∞'],
      [/\\circ\b/g, '°'],
      [/\\Delta\b/g, 'Δ'],
      [/\\alpha\b/g, 'α'],
      [/\\beta\b/g, 'β'],
      [/\\gamma\b/g, 'γ'],
      [/\\pi\b/g, 'π'],
      [/\\omega\b/g, 'ω'],
      [/\\Omega\b/g, 'Ω'],
      [/\\lambda\b/g, 'λ'],
      [/\\mu\b/g, 'μ'],
      [/\\rho\b/g, 'ρ'],
      [/\\theta\b/g, 'θ'],
      [/\\phi\b/g, 'φ'],
      [/\\left([(\[{|])/g, '$1'],
      [/\\right([)\]}|])/g, '$1']
    ];
    latexSymbols.forEach(([rx, rep]) => {
      html = html.replace(rx, rep);
    });
    for (let pass = 0; pass < 2; pass++) {
      html = html.replace(
        /\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g,
        '<span class="math-frac"><span class="math-num">$1</span><span class="math-den">$2</span></span>'
      );
    }
    html = html.replace(/\\sqrt\[([^\]]+)\]\{([^{}]+)\}/g, '<sup>$1</sup>√($2)');
    html = html.replace(/\\sqrt\{([^{}]+)\}/g, '√($1)');
    html = html.replace(/\^\{\s*°\s*\}|\^°/g, '°');
    html = html.replace(/_\{([^{}]{1,24})\}/g, '<sub>$1</sub>');
    html = html.replace(/\^\{([^{}]{1,24})\}/g, '<sup>$1</sup>');
    html = html.replace(
      /([A-Za-z0-9\)\]°Δ∆α-ωΑ-Ω₀-₉])\^([+-]?\d+[+-]?|[A-Za-z]|[+-])(?![A-Za-z0-9])/g,
      '$1<sup>$2</sup>'
    );
    html = html.replace(
      /(^|[\s(=+\-*/[,;:])([A-ZΔ∆α-ωΑ-Ω]|[a-z])_([A-Za-z0-9đĐ]{1,4})(?![A-Za-z0-9_])/g,
      '$1$2<sub>$3</sub>'
    );
    return html;
  }

  /**
   * Safe rich KaTeX + HTML renderer for Math, Physics, and Chemistry formulas.
   * Renders both explicit LaTeX ($...$, $$...$$, \(...\), \frac, \sqrt) and
   * auto-detected textbook equations/chemical reactions/formulas via real KaTeX typography.
   */
  function formatFormulaHtml(rawText) {
    if (rawText === null || rawText === undefined) return '';
    let text = String(rawText);
    const hasKatex = typeof window !== 'undefined' && window.katex && typeof window.katex.renderToString === 'function';

    if (!hasKatex) {
      let escaped = escapeHtmlText(text);
      escaped = escaped.replace(/\\\(([\s\S]*?)\\\)/g, '$1');
      escaped = escaped.replace(/\$([^$\n]{1,180}?)\$/g, (m, inner) =>
        /^\d+(?:[.,]\d+)?$/.test(inner.trim()) ? m : inner
      );
      return formatFormulaHtmlFallback(escaped).replace(/\n/g, '<br />');
    }

    const slots = [];
    const putSlot = (html) => {
      const idx = slots.length;
      slots.push(html);
      return `\uE000EZF_${idx}\uE001`;
    };

    const renderOrKeep = (original, tex, displayMode = false) => {
      const normalizedTex = String(tex || '').replace(
        /_([đĐ])(?![A-Za-z0-9_])/g,
        '_{\\text{$1}}'
      );
      const rendered = renderKatexHtml(normalizedTex, displayMode);
      return rendered ? putSlot(rendered) : original;
    };

    // 1. Explicit display math: $$...$$ and \[...\]
    text = text.replace(/\$\$([\s\S]+?)\$\$/g, (m, inner) => renderOrKeep(m, inner.trim(), true));
    text = text.replace(/\\\[([\s\S]+?)\\\]/g, (m, inner) => renderOrKeep(m, inner.trim(), true));

    // 2. Explicit inline math: \(...\) and $...$
    text = text.replace(/\\\(([\s\S]+?)\\\)/g, (m, inner) => renderOrKeep(m, inner.trim(), false));
    text = text.replace(/\$([^$\n]{1,220}?)\$/g, (m, inner) => {
      const trimmed = inner.trim();
      if (!trimmed || /^\d+(?:[.,]\d+)?$/.test(trimmed)) return m;
      return renderOrKeep(m, trimmed, false);
    });

    // 3. Bare LaTeX commands without $ delimiters (e.g. \frac{a}{b}, \sqrt{x})
    text = text.replace(/\\d?frac\{[^{}]+\}\{[^{}]+\}|\\sqrt(?:\[[^\]]+\])?\{[^{}]+\}/g, (m) =>
      renderOrKeep(m, m, false)
    );

    // 4. Chemical reaction equations containing ⇌, ⇄, →, ⟶ (e.g. Fe₂O₃(r) + 3CO(k) ⇌ 2Fe(r) + 3CO₂(k))
    text = text.replace(
      /(^|[\s:;,(])((?:(?:\d+\s*)?[A-Z][A-Za-z0-9₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻()]*(?:\s*\+\s*(?:\d+\s*)?[A-Z][A-Za-z0-9₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻()]*)*)\s*(?:⇌|⇄|→|⟶)\s*(?:(?:\d+\s*)?[A-Z][A-Za-z0-9₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻()]*(?:\s*\+\s*(?:\d+\s*)?[A-Z][A-Za-z0-9₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻()]*)*))/g,
      (full, lead, reaction) => {
        if (reaction.includes('\uE000')) return full;
        const tex = plainFormulaToLatex(reaction, { isChemReaction: true });
        return lead + renderOrKeep(reaction, tex, false);
      }
    );

    // 5. Full Math / Physics / Chemistry equations & inequalities
    //    e.g. K_P = (P(CO₂)/P°)³/(P(CO)/P°)³, v = k[NO]²[H₂]², E_đ = 1/2 mv^2, ΔG° < 0, y = x^3 - 3x^2 + 2x - 5
    const eqChars = 'A-Za-z0-9_^{}()\\[\\]+\\-−*/·×°Δ∆α-ωΑ-Ω₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱ√đĐ';
    const eqToken = `[${eqChars}]+(?:[.,]\\d+)?`;
    const eqSide = `${eqToken}(?:\\s+(?![a-zà-ỹđ]{3,}(?![_^(\\[]))${eqToken})*`;
    const eqRegex = new RegExp(
      `(^|[\\s:;,(])(${eqSide}\\s*(?:=|≤|≥|≠|≈|<|>)\\s*${eqSide})(?=[.,;:!?](?:\\s|$)|\\s|$)`,
      'g'
    );
    text = text.replace(eqRegex, (full, lead, expr) => {
      const trimmed = expr.trim();
      if (!trimmed || trimmed.includes('\uE000')) return full;
      // Reject prose/non-formulas (multi-letter Vietnamese words without formula structure)
      if (/(?:^|\s)(?:là|của|và|hoặc|khi|với|cho|có|trong|theo|nếu|thì|từ|gia|tốc|vận|hằng|số|ion|tích|phân|phản|ứng|bằng|dạng)(?:\s|$)/i.test(trimmed)) {
        return full;
      }
      // Require at least one clear mathematical/scientific signal
      const hasFormulaSignal =
        /[_^/()[\]₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻°Δ∆α-ωΑ-Ω×·√]/.test(trimmed) ||
        /\b[A-Za-z]\s*[=<>≤≥≠≈]\s*[\-+]?[A-Za-z0-9]/.test(trimmed);
      if (!hasFormulaSignal) return full;

      const tex = plainFormulaToLatex(trimmed, { isChemReaction: false });
      return lead + renderOrKeep(trimmed, tex, false);
    });

    // 6. Standalone scientific notation (e.g. 1.5 × 10⁻⁵, 10^-5, 10^23)
    text = text.replace(
      /(^|[\s(=+\-:,;])((?:\d+(?:[.,]\d+)?\s*[×·*]\s*)?10(?:\^\{?[+-]?\d+\}?|[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+))(?![A-Za-z0-9_])/g,
      (full, lead, expr) => {
        if (expr.includes('\uE000')) return full;
        const tex = plainFormulaToLatex(expr);
        return lead + renderOrKeep(expr, tex, false);
      }
    );

    // 7. Standalone algebraic polynomials / powered expressions (e.g. 3x^2 - 6x + 2, x^3 - 3x^2 + 2x - 5)
    text = text.replace(
      /(^|[\s:;,(])((?:\d*[A-Za-z]\s*(?:\^\{?[+-]?\d+\}?|[²³⁴⁵⁶⁷⁸⁹])(?:\s*[+\-−]\s*(?:\d*[A-Za-z](?:\^\{?[+-]?\d+\}?|[²³⁴⁵⁶⁷⁸⁹])?|\d+))*))(?=[.,;:!?)]?(?:\s|$))/g,
      (full, lead, expr) => {
        if (expr.includes('\uE000')) return full;
        const tex = plainFormulaToLatex(expr);
        return lead + renderOrKeep(expr, tex, false);
      }
    );

    // 8. Standalone chemical formulas & ions with subscripts/charges (Fe₂O₃, CO₂, H₂O, Fe²⁺, SO₄²⁻, Cl⁻, CO₃²⁻)
    text = text.replace(
      /(^|[\s(,:;])((?:[A-Z][a-z]?(?:[₀-₉]+)?){1,6}(?:[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]|(?:\^\{?\d*[+-]\}?))?(?:\([rklg]\))?)(?=[.,;:!?)]?(?:\s|$))/g,
      (full, lead, token) => {
        if (token.includes('\uE000')) return full;
        if (!/[₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻^]/.test(token)) return full;
        const tex = `\\mathrm{${convertUnicodeScriptsToLatex(token).replace(/\^(\d*[+-])/g, '^{$1}')}}`;
        return lead + renderOrKeep(token, tex, false);
      }
    );

    // 9. Standalone indexed physics/chemistry symbols (K_P, K_C, K_a, E_đ, v_0, v_max, ΔG°, ΔH°)
    text = text.replace(
      /(^|[\s(=+\-*,;:])((?:Δ|∆)?[A-Za-z]_\{?[A-Za-z0-9đĐ]{1,4}\}?°?|(?:Δ|∆)[A-Z]°)(?![A-Za-z0-9_])/g,
      (full, lead, token) => {
        if (token.includes('\uE000')) return full;
        const tex = plainFormulaToLatex(token);
        return lead + renderOrKeep(token, tex, false);
      }
    );

    // Escape remaining plain Vietnamese prose and restore KaTeX HTML slots
    let html = escapeHtmlText(text).replace(/\n/g, '<br />');
    html = html.replace(/\uE000EZF_(\d+)\uE001/g, (_, idx) => slots[Number(idx)] || '');
    return html;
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
   * Extract readable text + sub/sup/fractions from an Office Math (<m:oMath>) XML node
   */
  function extractOMathText(node) {
    if (!node) return '';
    const local = node.localName;

    if (local === 't') {
      return node.textContent || '';
    }
    if (local === 'r') {
      return Array.from(node.childNodes)
        .filter((c) => c.localName === 't')
        .map((c) => c.textContent || '')
        .join('');
    }
    if (local === 'f') {
      const numNode = Array.from(node.childNodes).find((c) => c.localName === 'num');
      const denNode = Array.from(node.childNodes).find((c) => c.localName === 'den');
      const num = cleanText(extractOMathText(numNode));
      const den = cleanText(extractOMathText(denNode));
      if (num && den) return `\\frac{${num}}{${den}}`;
      return num || den;
    }
    if (local === 'sSub') {
      const eNode = Array.from(node.childNodes).find((c) => c.localName === 'e');
      const subNode = Array.from(node.childNodes).find((c) => c.localName === 'sub');
      return `${extractOMathText(eNode)}${formatScriptText(extractOMathText(subNode), 'sub')}`;
    }
    if (local === 'sSup') {
      const eNode = Array.from(node.childNodes).find((c) => c.localName === 'e');
      const supNode = Array.from(node.childNodes).find((c) => c.localName === 'sup');
      return `${extractOMathText(eNode)}${formatScriptText(extractOMathText(supNode), 'sup')}`;
    }
    if (local === 'sSubSup') {
      const eNode = Array.from(node.childNodes).find((c) => c.localName === 'e');
      const subNode = Array.from(node.childNodes).find((c) => c.localName === 'sub');
      const supNode = Array.from(node.childNodes).find((c) => c.localName === 'sup');
      return `${extractOMathText(eNode)}${formatScriptText(extractOMathText(subNode), 'sub')}${formatScriptText(extractOMathText(supNode), 'sup')}`;
    }
    if (local === 'rad') {
      const degNode = Array.from(node.childNodes).find((c) => c.localName === 'deg');
      const eNode = Array.from(node.childNodes).find((c) => c.localName === 'e');
      const deg = cleanText(extractOMathText(degNode));
      const inner = cleanText(extractOMathText(eNode));
      return deg ? `${formatScriptText(deg, 'sup')}√(${inner})` : `√(${inner})`;
    }
    if (local === 'd') {
      const dPr = Array.from(node.childNodes).find((c) => c.localName === 'dPr');
      const begNode = dPr ? Array.from(dPr.childNodes).find((c) => c.localName === 'begChr') : null;
      const endNode = dPr ? Array.from(dPr.childNodes).find((c) => c.localName === 'endChr') : null;
      const beg = begNode?.getAttribute('m:val') || begNode?.getAttribute('val') || '(';
      const end = endNode?.getAttribute('m:val') || endNode?.getAttribute('val') || ')';
      const inner = Array.from(node.childNodes)
        .filter((c) => c.localName === 'e')
        .map((c) => extractOMathText(c))
        .join(', ');
      return `${beg}${inner}${end}`;
    }
    if (local === 'nary') {
      const naryPr = Array.from(node.childNodes).find((c) => c.localName === 'naryPr');
      const chrNode = naryPr ? Array.from(naryPr.childNodes).find((c) => c.localName === 'chr') : null;
      const sym = chrNode?.getAttribute('m:val') || chrNode?.getAttribute('val') || '∫';
      const subNode = Array.from(node.childNodes).find((c) => c.localName === 'sub');
      const supNode = Array.from(node.childNodes).find((c) => c.localName === 'sup');
      const eNode = Array.from(node.childNodes).find((c) => c.localName === 'e');
      return `${sym}${formatScriptText(extractOMathText(subNode), 'sub')}${formatScriptText(extractOMathText(supNode), 'sup')}${extractOMathText(eNode)}`;
    }

    return Array.from(node.childNodes || [])
      .filter((c) => c.localName !== 'rPr' && c.localName !== 'fPr' && c.localName !== 'sSubPr' && c.localName !== 'sSupPr')
      .map((c) => extractOMathText(c))
      .join('');
  }

  /**
   * Extract structured paragraph records from a .docx File using JSZip + DOMParser
   * Preserves underline, highlight, red/accent font color, subscripts/superscripts, and Office Math.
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
      // Collect ordered tokens from paragraph children (preserving <w:r> and <m:oMath> in order)
      const tokens = [];

      const collectFromNode = (parent) => {
        Array.from(parent.childNodes || []).forEach((child) => {
          const local = child.localName;
          if (!local || local === 'pPr' || local === 'del') return;

          if (local === 'oMath' || local === 'oMathPara') {
            const mathText = extractOMathText(child);
            if (mathText) {
              tokens.push({
                text: mathText,
                vertAlign: null,
                isUnderlined: false,
                isHighlighted: false,
                isColored: false,
                isBold: false
              });
            }
            return;
          }

          if (local === 'r') {
            const rPr = Array.from(child.childNodes).find((c) => c.localName === 'rPr');
            let isUnderlined = false;
            let isHighlighted = false;
            let isColored = false;
            let isBold = false;
            let vertAlign = null;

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

              const vaNode = rPr.getElementsByTagNameNS('*', 'vertAlign')[0];
              if (vaNode) {
                const val = (vaNode.getAttribute('w:val') || vaNode.getAttribute('val') || '').toLowerCase();
                if (val === 'subscript') vertAlign = 'sub';
                else if (val === 'superscript') vertAlign = 'sup';
              }
            }

            let runText = '';
            Array.from(child.childNodes).forEach((rc) => {
              const rl = rc.localName;
              if (rl === 't') {
                runText += rc.textContent || '';
              } else if (rl === 'tab') {
                runText += '\t';
              } else if (rl === 'br' || rl === 'cr') {
                runText += '\n';
              }
            });

            if (runText) {
              tokens.push({
                text: runText,
                vertAlign,
                isUnderlined,
                isHighlighted,
                isColored,
                isBold
              });
            }
            return;
          }

          // Recurse into wrappers like hyperlink, ins, smartTag, sdtContent
          if (child.childNodes && child.childNodes.length) {
            collectFromNode(child);
          }
        });
      };

      collectFromNode(p);
      if (!tokens.length) return;

      let fullText = '';
      const markedSegments = [];
      let totalBoldChars = 0;
      let totalChars = 0;

      tokens.forEach((tok, idx) => {
        const nextTok = tokens[idx + 1];
        const nextStartsAlpha = Boolean(nextTok && /^[A-Za-z]/.test(nextTok.text));
        const rendered = tok.vertAlign
          ? formatScriptText(tok.text, tok.vertAlign, nextStartsAlpha)
          : tok.text;

        if (!rendered) return;

        const start = fullText.length;
        fullText += rendered;
        const trimmedLen = rendered.trim().length;
        totalChars += trimmedLen;
        if (tok.isBold) totalBoldChars += trimmedLen;

        if (tok.isUnderlined || tok.isHighlighted || tok.isColored) {
          markedSegments.push({
            start,
            end: fullText.length,
            text: rendered,
            reason: tok.isUnderlined ? 'underline' : tok.isHighlighted ? 'highlight' : 'color'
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
      // Preserve HTML <sub> and <sup> before reading textContent
      el.querySelectorAll('sub').forEach((subEl) => {
        const nextChar = subEl.nextSibling?.textContent?.charAt(0) || '';
        subEl.textContent = formatScriptText(subEl.textContent || '', 'sub', /[A-Za-z]/.test(nextChar));
      });
      el.querySelectorAll('sup').forEach((supEl) => {
        const nextChar = supEl.nextSibling?.textContent?.charAt(0) || '';
        supEl.textContent = formatScriptText(supEl.textContent || '', 'sup', /[A-Za-z]/.test(nextChar));
      });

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
   * Reconstruct visual lines from raw PDF.js textContent items on a single page.
   * Uses a two-pass baseline + script attachment algorithm so subscripts (Fe₂O₃, CO₂, K_P)
   * and superscripts ((P(CO₂)/P°)³, [NO]², Ca²⁺, SO₄²⁻) stay attached at their exact X position
   * instead of detaching onto separate lines or leaking into neighboring options.
   */
  function reconstructPdfPageLines(rawItems) {
    const items = (rawItems || [])
      .filter((it) => it && typeof it.str === 'string' && it.str.length > 0)
      .map((it) => {
        const tx = it.transform || [1, 0, 0, 1, 0, 0];
        const x = Number(tx[4]) || 0;
        const y = Number(tx[5]) || 0;
        const scaleY = Math.hypot(Number(tx[2]) || 0, Number(tx[3]) || 0);
        const scaleX = Math.hypot(Number(tx[0]) || 0, Number(tx[1]) || 0);
        const fontSize = scaleY || scaleX || Number(it.height) || 11;
        const width = Number(it.width) || 0;
        return {
          str: it.str,
          trimmed: it.str.trim(),
          x,
          y,
          width,
          endX: x + width,
          fontSize
        };
      })
      .filter((it) => it.trimmed.length > 0 || it.width > 0);

    if (!items.length) return [];

    // 1. Estimate body font size via weighted median (weighted by non-space char length)
    const sizeSamples = [];
    items.forEach((it) => {
      if (it.trimmed.length > 0 && it.fontSize > 2) {
        sizeSamples.push({ size: it.fontSize, weight: it.trimmed.length });
      }
    });
    sizeSamples.sort((a, b) => a.size - b.size);
    const totalWeight = sizeSamples.reduce((s, a) => s + a.weight, 0);
    let acc = 0;
    let bodyFontSize = 11;
    for (let i = 0; i < sizeSamples.length; i++) {
      acc += sizeSamples[i].weight;
      if (acc >= totalWeight * 0.5) {
        bodyFontSize = sizeSamples[i].size;
        break;
      }
    }

    // 2. Separate likely subscript/superscript tokens from base body text
    const isLikelyScriptItem = (it) => {
      if (!it.trimmed) return false;
      // Never treat question headers or option labels as script fragments
      if (/^(?:Câu|Bài|Question)\s*\d/i.test(it.trimmed) || /^\*?[A-F]\s*[.)]/.test(it.trimmed)) {
        return false;
      }
      const isSmaller = it.fontSize <= bodyFontSize * 0.86;
      const isShort = it.trimmed.length <= 14;
      return isSmaller && isShort;
    };

    const baseItems = [];
    const scriptCandidates = [];
    items.forEach((it) => {
      if (isLikelyScriptItem(it)) {
        scriptCandidates.push(it);
      } else {
        baseItems.push(it);
      }
    });

    // Helper to group a list of items into baseline rows
    const groupIntoRows = (list) => {
      const grouped = [];
      list.forEach((it) => {
        const tol = Math.max(2.6, Math.min(4.2, it.fontSize * 0.28));
        let targetRow = null;
        let bestDiff = Infinity;
        for (let r = 0; r < grouped.length; r++) {
          const diff = Math.abs(grouped[r].y - it.y);
          if (diff <= tol && diff < bestDiff) {
            bestDiff = diff;
            targetRow = grouped[r];
          }
        }
        if (!targetRow) {
          targetRow = {
            y: it.y,
            ySum: it.y * Math.max(1, it.trimmed.length),
            weightSum: Math.max(1, it.trimmed.length),
            fontSize: it.fontSize,
            fsSum: it.fontSize * Math.max(1, it.trimmed.length),
            chunks: []
          };
          grouped.push(targetRow);
        } else {
          const w = Math.max(1, it.trimmed.length);
          targetRow.ySum += it.y * w;
          targetRow.fsSum += it.fontSize * w;
          targetRow.weightSum += w;
          targetRow.y = targetRow.ySum / targetRow.weightSum;
          targetRow.fontSize = targetRow.fsSum / targetRow.weightSum;
        }
        targetRow.chunks.push({ ...it, scriptType: null });
      });
      return grouped;
    };

    const rows = groupIntoRows(baseItems);

    // 3. Attach each script candidate to its true host row using vertical offset + X proximity
    const unmatchedScripts = [];
    scriptCandidates.forEach((sc) => {
      let bestRow = null;
      let bestType = null;
      let bestScore = Infinity;

      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        const fs = row.fontSize || bodyFontSize;
        if (sc.fontSize > fs * 0.9 && sc.trimmed.length > 6) continue;
        const dy = sc.y - row.y;

        // Determine script role relative to this host row
        let role = null;
        if (dy < -fs * 0.08 && dy >= -fs * 0.68) {
          role = 'sub';
        } else if (dy > fs * 0.12 && dy <= fs * 0.88) {
          role = 'sup';
        } else if (Math.abs(dy) <= fs * 0.16) {
          role = null; // same baseline inline small text
        } else {
          continue;
        }

        // Measure horizontal proximity to the nearest base chunk on this row
        let minHorizDist = Infinity;
        let hasImmediateLeftBase = false;

        for (let c = 0; c < row.chunks.length; c++) {
          const ch = row.chunks[c];
          if (ch.scriptType) continue; // measure against main base tokens
          const gapFromLeft = sc.x - ch.endX;
          const overlapX = sc.x <= ch.endX + 1.5 && sc.endX >= ch.x - 1.5;

          if (gapFromLeft >= -fs * 0.5 && gapFromLeft <= fs * 1.45) {
            const dist = Math.max(0, gapFromLeft);
            if (dist < minHorizDist) minHorizDist = dist;
            hasImmediateLeftBase = true;
          } else if (overlapX) {
            minHorizDist = 0;
            hasImmediateLeftBase = true;
          } else {
            const rightGap = ch.x - sc.endX;
            if (rightGap >= -fs * 0.3 && rightGap <= fs * 0.9) {
              const dist = Math.max(0, rightGap) + 4; // slight preference for attaching after base
              if (dist < minHorizDist) minHorizDist = dist;
            }
          }
        }

        if (!Number.isFinite(minHorizDist)) continue;

        // Combine vertical fit and horizontal proximity
        const idealDy = role === 'sub' ? -fs * 0.25 : role === 'sup' ? fs * 0.38 : 0;
        const vertPenalty = Math.abs(dy - idealDy) / fs;
        const horizPenalty = minHorizDist / fs;
        const score = horizPenalty * 2.2 + vertPenalty * 1.4 + (hasImmediateLeftBase ? 0 : 1.5);

        if (score < bestScore) {
          bestScore = score;
          bestRow = row;
          bestType = role;
        }
      }

      if (bestRow) {
        bestRow.chunks.push({ ...sc, scriptType: bestType });
      } else {
        unmatchedScripts.push(sc);
      }
    });

    // Any small-font items that were genuinely standalone lines (e.g. footnotes, captions)
    if (unmatchedScripts.length) {
      const extraRows = groupIntoRows(unmatchedScripts);
      extraRows.forEach((er) => rows.push(er));
    }

    // 4. Secondary check: merge rare full-size detached single-script rows into their host row
    rows.sort((a, b) => b.y - a.y);
    const mergedIndices = new Set();
    const scriptOnlyTokenRe = /^[0-9+\-−–()°A-Za-z]{1,4}$/;

    for (let i = 0; i < rows.length; i++) {
      if (mergedIndices.has(i)) continue;
      const row = rows[i];
      if (row.chunks.length === 0 || row.chunks.length > 8) continue;
      const allShortScripts = row.chunks.every((ch) => scriptOnlyTokenRe.test(ch.trimmed));
      if (!allShortScripts) continue;

      // Check immediate neighbor rows above/below
      const neighborIndices = [i - 1, i + 1].filter((n) => n >= 0 && n < rows.length && !mergedIndices.has(n));
      let hostIdx = -1;
      let hostRole = null;

      for (const nIdx of neighborIndices) {
        const host = rows[nIdx];
        if (host.chunks.length <= row.chunks.length) continue;
        const fs = host.fontSize || bodyFontSize;
        const dy = row.y - host.y;
        let role = null;
        if (dy < -fs * 0.1 && dy >= -fs * 0.65) role = 'sub';
        else if (dy > fs * 0.15 && dy <= fs * 0.85) role = 'sup';
        if (!role) continue;

        // Every chunk in this detached row must sit right next to a base chunk in host
        const allAlign = row.chunks.every((sc) =>
          host.chunks.some(
            (hc) => !hc.scriptType && sc.x >= hc.endX - fs * 0.5 && sc.x <= hc.endX + fs * 1.4
          )
        );
        if (allAlign) {
          hostIdx = nIdx;
          hostRole = role;
          break;
        }
      }

      if (hostIdx !== -1) {
        row.chunks.forEach((ch) => {
          rows[hostIdx].chunks.push({ ...ch, scriptType: hostRole });
        });
        mergedIndices.add(i);
      }
    }

    // 5. Render each surviving row in reading order (top-to-bottom, left-to-right; sub before sup at same X)
    const lines = [];
    rows.forEach((row, rIdx) => {
      if (mergedIndices.has(rIdx)) return;

      row.chunks.sort((a, b) => {
        if (Math.abs(a.x - b.x) <= 2.2) {
          const rank = (c) => (c.scriptType === null ? 0 : c.scriptType === 'sub' ? 1 : 2);
          const diff = rank(a) - rank(b);
          if (diff !== 0) return diff;
        }
        return a.x - b.x;
      });

      const fs = row.fontSize || bodyFontSize;
      const spaceThreshold = Math.max(1.8, fs * 0.22);
      const colThreshold = Math.max(16, fs * 1.6);

      let lineStr = '';
      let prevEnd = null;
      let prevScriptType = null;

      row.chunks.forEach((ch, idx) => {
        const nextCh = row.chunks[idx + 1];
        const nextGap = nextCh ? nextCh.x - ch.endX : Infinity;
        const nextStartsAlpha = Boolean(
          nextCh && !nextCh.scriptType && nextGap <= spaceThreshold && /^[A-Za-z]/.test(nextCh.str)
        );

        const chunkText = ch.scriptType
          ? formatScriptText(ch.str, ch.scriptType, nextStartsAlpha)
          : ch.str;

        if (!chunkText) return;

        if (prevEnd !== null) {
          const gap = ch.x - prevEnd;
          // Attached subscripts/superscripts do not get a leading space unless far away
          const isAttachedScript = Boolean(ch.scriptType) && gap < fs * 0.45;
          const isStackedSupAfterSub = prevScriptType === 'sub' && ch.scriptType === 'sup' && gap < fs * 0.45;

          if ((isAttachedScript || isStackedSupAfterSub) && /[A-Za-z0-9\)\]°Δ∆α-ωΑ-Ω₀-₉] $/.test(lineStr)) {
            lineStr = lineStr.slice(0, -1);
          }

          if (
            !isAttachedScript &&
            !isStackedSupAfterSub &&
            gap > spaceThreshold &&
            !lineStr.endsWith(' ') &&
            !chunkText.startsWith(' ')
          ) {
            lineStr += gap > colThreshold ? '   ' : ' ';
          }
        }

        lineStr += chunkText;
        prevEnd = prevEnd === null ? ch.endX : Math.max(prevEnd, ch.endX);
        prevScriptType = ch.scriptType;
      });

      const cleaned = cleanText(lineStr);
      if (
        cleaned &&
        !/^file:\/\/\//i.test(cleaned) &&
        !/^(?:trang\s*)?\d{1,3}\s*\/\s*\d{1,3}$/i.test(cleaned)
      ) {
        lines.push({
          text: cleaned,
          raw: lineStr,
          markedOptionKeys: [],
          isAllBold: false
        });
      }
    });

    return lines;
  }

  /**
   * Extract structured line objects from a PDF ArrayBuffer using PDF.js
   * Groups text items by visual baseline (Y coordinate), re-attaches sub/sup scripts,
   * and sorts left-to-right (X coordinate).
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
      const pageLines = reconstructPdfPageLines(textContent.items || []);
      pageLines.forEach((l) => allLines.push(l));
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
    generateSampleDocxBlob,
    reconstructPdfPageLines,
    formatScriptText,
    formatFormulaHtml
  };
})();
