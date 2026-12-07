// templates/javascript.js
module.exports = {
  // Lexer header
  lexerHeader: `class Lexer {
  constructor(input) {
    this.input = input;
    this.position = 0;
    this.tokens = [];
    this.charClassDepth = 0;
    this.templateDepth = 0;
    this.templateBraceDepthStack = [];
    this._bucketsReady = false;
    this._firstCharBuckets = null;
    this._hasPureWs = false;
    this._wsSpace = false;
    this._wsTab = false;
    this._wsLf = false;
    this._wsCr = false;
    this._hasParenComment = false;
    this.tokenPatterns = [`,
  
  // Token definition
  token: `    { type: '{{name}}', regex: /^{{pattern}}/ },`,
  
  // Token that should be skipped (whitespace)
  skipToken: `    { type: 'skip', regex: /^{{pattern}}/, skip: true },`,
  
  // Lexer footer
  lexerFooter: `    ];
  }

  isTemplateSpanPattern(pos, kind) {
    // Deterministic scan to avoid regex escaping issues in generated code.
    if (this.input[pos] !== '}') return false;
    const BACKTICK = String.fromCharCode(96);
    const max = Math.min(this.input.length, pos + 256);
    let i = pos + 1;
    while (i < max) {
      const ch = this.input[i];
      const next = this.input[i + 1];

      if (ch === '\\\\') {
        i += 2;
        continue;
      }

      if (ch === '$' && next === '{') {
        return kind === 'TemplateMiddle';
      }

      if (ch === BACKTICK) {
        return kind === 'TemplateTail';
      }

      i++;
    }
    return false;
  }

  enterTemplateSpan() {
    this.templateDepth++;
    this.templateBraceDepthStack.push(0);
  }

  exitTemplateSpan() {
    if (this.templateDepth > 0) {
      this.templateDepth--;
    }
    if (this.templateBraceDepthStack.length > 0) {
      this.templateBraceDepthStack.pop();
    }
  }

  currentTemplateBraceDepth() {
    return this.templateBraceDepthStack.length === 0
      ? 0
      : this.templateBraceDepthStack[this.templateBraceDepthStack.length - 1];
  }

  incrementTemplateBraceDepth() {
    if (this.templateBraceDepthStack.length > 0) {
      this.templateBraceDepthStack[this.templateBraceDepthStack.length - 1] += 1;
    }
  }

  decrementTemplateBraceDepth() {
    const index = this.templateBraceDepthStack.length - 1;
    if (index >= 0 && this.templateBraceDepthStack[index] > 0) {
      this.templateBraceDepthStack[index] -= 1;
    }
  }
  
  _isHexDigit(code) {
    return (code >= 48 && code <= 57) || (code >= 65 && code <= 70) || (code >= 97 && code <= 102);
  }

  _hexVal(code) {
    if (code >= 48 && code <= 57) return code - 48;
    if (code >= 65 && code <= 70) return code - 55;
    return code - 87;
  }

  _pushCaseCode(arr, code, ignoreCase) {
    if (code >= 0 && code < 128) {
      arr.push(code);
      if (ignoreCase) {
        if (code >= 65 && code <= 90) arr.push(code + 32);
        else if (code >= 97 && code <= 122) arr.push(code - 32);
      }
    }
  }

  _extractLiteral(src, ignoreCase) {
    if (ignoreCase || !src || src.charCodeAt(0) !== 94) return '';
    let out = '';
    let i = 1;
    const len = src.length;
    while (i < len) {
      const c = src.charCodeAt(i);
      let ch = '';
      if (c === 92) {
        i++;
        if (i >= len) return '';
        const esc = src.charCodeAt(i);
        if (esc === 110) ch = String.fromCharCode(10);
        else if (esc === 114) ch = String.fromCharCode(13);
        else if (esc === 116) ch = String.fromCharCode(9);
        else if (esc === 102) ch = String.fromCharCode(12);
        else if (esc === 118) ch = String.fromCharCode(11);
        else if (esc === 120) {
          if (i + 2 >= len || !this._isHexDigit(src.charCodeAt(i + 1)) || !this._isHexDigit(src.charCodeAt(i + 2))) return '';
          ch = String.fromCharCode((this._hexVal(src.charCodeAt(i + 1)) * 16) + this._hexVal(src.charCodeAt(i + 2)));
          i += 2;
        } else if (esc === 117) {
          if (i + 4 >= len || src.charCodeAt(i + 1) === 123) return '';
          let u = 0;
          for (let k = 1; k <= 4; k++) {
            const hc = src.charCodeAt(i + k);
            if (!this._isHexDigit(hc)) return '';
            u = (u * 16) + this._hexVal(hc);
          }
          ch = String.fromCharCode(u);
          i += 4;
        } else if (
          esc === 100 || esc === 68 || esc === 119 || esc === 87 ||
          esc === 115 || esc === 83 || esc === 98 || esc === 66 ||
          esc === 112 || esc === 80 || esc === 107 || esc === 99 ||
          (esc >= 48 && esc <= 57)
        ) {
          return '';
        } else {
          ch = String.fromCharCode(esc);
        }
        i++;
      } else if (
        c === 46 || c === 42 || c === 43 || c === 63 ||
        c === 91 || c === 93 || c === 40 || c === 41 ||
        c === 123 || c === 125 || c === 124 || c === 94 || c === 36
      ) {
        return '';
      } else {
        ch = String.fromCharCode(c);
        i++;
      }
      if (i < len) {
        const next = src.charCodeAt(i);
        if (next === 63 || next === 42 || next === 43 || next === 123) return '';
      }
      out += ch;
    }
    return out;
  }

  _analyzeLeadingChars(src, ignoreCase) {
    if (!src || src.length < 2 || src.charCodeAt(0) !== 94) return null;
    const len = src.length;
    let parenDepth = 0;
    let inBracket = false;
    let k = 1;
    while (k < len) {
      const kc = src.charCodeAt(k);
      if (kc === 92) {
        k += 2;
        continue;
      }
      if (inBracket) {
        if (kc === 93) inBracket = false;
      } else {
        if (kc === 91) inBracket = true;
        else if (kc === 40) parenDepth++;
        else if (kc === 41 && parenDepth > 0) parenDepth--;
        else if (kc === 124 && parenDepth === 0) return null;
      }
      k++;
    }

    const isOptionalAt = (idx) => {
      if (idx >= len) return false;
      const nc = src.charCodeAt(idx);
      if (nc === 63 || nc === 42) return true;
      if (nc === 123 && idx + 1 < len && src.charCodeAt(idx + 1) === 48) return true;
      return false;
    };

    const codes = [];
    const c1 = src.charCodeAt(1);
    if (c1 === 91) {
      if (len < 4 || src.charCodeAt(2) === 94) return null;
      let j = 2;
      let closed = false;
      const items = [];
      while (j < len) {
        const jc = src.charCodeAt(j);
        if (jc === 93) {
          closed = true;
          j++;
          break;
        }
        if (jc === 92) {
          j++;
          if (j >= len) return null;
          const esc = src.charCodeAt(j);
          if (esc === 100) {
            for (let d = 48; d <= 57; d++) codes.push(d);
            items.push(-1);
          } else if (esc === 119) {
            for (let d = 48; d <= 57; d++) codes.push(d);
            for (let d = 65; d <= 90; d++) codes.push(d);
            codes.push(95);
            for (let d = 97; d <= 122; d++) codes.push(d);
            items.push(-1);
          } else if (esc === 115) {
            codes.push(9); codes.push(10); codes.push(11); codes.push(12); codes.push(13); codes.push(32);
            items.push(-1);
          } else if (esc === 110) { items.push(10); }
          else if (esc === 114) { items.push(13); }
          else if (esc === 116) { items.push(9); }
          else if (esc === 102) { items.push(12); }
          else if (esc === 118) { items.push(11); }
          else if (esc === 120) {
            if (j + 2 >= len || !this._isHexDigit(src.charCodeAt(j + 1)) || !this._isHexDigit(src.charCodeAt(j + 2))) return null;
            items.push((this._hexVal(src.charCodeAt(j + 1)) * 16) + this._hexVal(src.charCodeAt(j + 2)));
            j += 2;
          } else if (esc === 117) {
            if (j + 4 >= len || src.charCodeAt(j + 1) === 123) return null;
            let u = 0;
            for (let m = 1; m <= 4; m++) {
              const hc = src.charCodeAt(j + m);
              if (!this._isHexDigit(hc)) return null;
              u = (u * 16) + this._hexVal(hc);
            }
            if (u >= 128) return null;
            items.push(u);
            j += 4;
          } else if (esc === 68 || esc === 87 || esc === 83 || esc === 112 || esc === 80) {
            return null;
          } else {
            items.push(esc);
          }
          j++;
        } else {
          if (jc >= 128) return null;
          items.push(jc);
          j++;
        }
      }
      if (!closed || isOptionalAt(j)) return null;
      let idx = 0;
      while (idx < items.length) {
        const cur = items[idx];
        if (cur === -1) {
          idx++;
          continue;
        }
        if (idx + 2 < items.length && items[idx + 1] === 45 && items[idx + 2] >= 0) {
          const endCode = items[idx + 2];
          for (let r = cur; r <= endCode; r++) {
            this._pushCaseCode(codes, r, ignoreCase);
          }
          idx += 3;
        } else {
          this._pushCaseCode(codes, cur, ignoreCase);
          idx++;
        }
      }
      return codes;
    }

    if (c1 === 92) {
      if (len < 3) return null;
      const esc = src.charCodeAt(2);
      let nextIdx = 3;
      if (esc === 115) {
        if (isOptionalAt(nextIdx)) return null;
        return [9, 10, 11, 12, 13, 32];
      }
      if (esc === 100) {
        if (isOptionalAt(nextIdx)) return null;
        for (let d = 48; d <= 57; d++) codes.push(d);
        return codes;
      }
      if (esc === 119) {
        if (isOptionalAt(nextIdx)) return null;
        for (let d = 48; d <= 57; d++) codes.push(d);
        for (let d = 65; d <= 90; d++) codes.push(d);
        codes.push(95);
        for (let d = 97; d <= 122; d++) codes.push(d);
        return codes;
      }
      let chCode = -1;
      if (esc === 110) chCode = 10;
      else if (esc === 114) chCode = 13;
      else if (esc === 116) chCode = 9;
      else if (esc === 102) chCode = 12;
      else if (esc === 118) chCode = 11;
      else if (esc === 120) {
        if (len < 5 || !this._isHexDigit(src.charCodeAt(3)) || !this._isHexDigit(src.charCodeAt(4))) return null;
        chCode = (this._hexVal(src.charCodeAt(3)) * 16) + this._hexVal(src.charCodeAt(4));
        nextIdx = 5;
      } else if (esc === 117) {
        if (len < 7 || src.charCodeAt(3) === 123) return null;
        let u = 0;
        for (let m = 3; m <= 6; m++) {
          const hc = src.charCodeAt(m);
          if (!this._isHexDigit(hc)) return null;
          u = (u * 16) + this._hexVal(hc);
        }
        chCode = u;
        nextIdx = 7;
      } else if (
        esc === 83 || esc === 68 || esc === 87 || esc === 98 || esc === 66 ||
        esc === 112 || esc === 80 || esc === 107 || esc === 99 ||
        (esc >= 48 && esc <= 57)
      ) {
        return null;
      } else {
        chCode = esc;
      }
      if (chCode < 0 || chCode >= 128 || isOptionalAt(nextIdx)) return null;
      this._pushCaseCode(codes, chCode, ignoreCase);
      return codes;
    }

    if (
      c1 === 46 || c1 === 40 || c1 === 94 || c1 === 36 ||
      c1 === 42 || c1 === 43 || c1 === 63 || c1 === 123 || c1 >= 128
    ) {
      return null;
    }
    if (isOptionalAt(2)) return null;
    this._pushCaseCode(codes, c1, ignoreCase);
    return codes;
  }

  _ensureBuckets() {
    if (this._bucketsReady) return;
    const buckets = [];
    for (let i = 0; i < 128; i++) {
      buckets.push([]);
    }
    const patterns = this.tokenPatterns;
    for (let i = 0; i < patterns.length; i++) {
      const pat = patterns[i];
      if (pat.type === 'TemplateMiddle' || pat.type === 'TemplateTail') {
        continue;
      }
      const rawSrc = pat.regex && pat.regex.source ? String(pat.regex.source) : '';
      const ignoreCase = !!(pat.regex && pat.regex.ignoreCase);
      pat._literal = this._extractLiteral(rawSrc, ignoreCase);
      const codes = this._analyzeLeadingChars(rawSrc, ignoreCase);
      if (!codes) {
        for (let b = 0; b < 128; b++) {
          buckets[b].push(pat);
        }
      } else {
        const seen = [];
        for (let c = 0; c < codes.length; c++) {
          const code = codes[c];
          if (code >= 0 && code < 128 && seen.indexOf(code) < 0) {
            seen.push(code);
            buckets[code].push(pat);
          }
        }
      }
    }
    this._firstCharBuckets = buckets;

    const wsCodes = [32, 9, 10, 13];
    let hasPureWs = false;
    this._wsSpace = false;
    this._wsTab = false;
    this._wsLf = false;
    this._wsCr = false;
    for (let w = 0; w < 4; w++) {
      const code = wsCodes[w];
      const bucket = buckets[code];
      if (bucket.length > 0) {
        let allSkip = true;
        let anyMatches = false;
        const chStr = String.fromCharCode(code);
        for (let j = 0; j < bucket.length; j++) {
          if (!bucket[j].skip) {
            allSkip = false;
            break;
          }
          if (bucket[j].regex.test(chStr)) {
            anyMatches = true;
          }
        }
        if (allSkip && anyMatches) {
          hasPureWs = true;
          if (w === 0) this._wsSpace = true;
          else if (w === 1) this._wsTab = true;
          else if (w === 2) this._wsLf = true;
          else if (w === 3) this._wsCr = true;
        }
      }
    }
    this._hasPureWs = hasPureWs;

    let hasParenComment = false;
    const b40 = buckets[40];
    for (let j = 0; j < b40.length; j++) {
      const p40 = b40[j];
      if (!p40._literal && p40.regex && p40.regex.source && String(p40.regex.source).indexOf(';') >= 0) {
        hasParenComment = true;
        break;
      }
    }
    this._hasParenComment = hasParenComment;
    this._bucketsReady = true;
  }

  _matchLiteralAt(input, pos, len, lit) {
    const litLen = lit.length;
    if (pos + litLen > len) return false;
    for (let k = 0; k < litLen; k++) {
      if (input.charCodeAt(pos + k) !== lit.charCodeAt(k)) {
        return false;
      }
    }
    return true;
  }

  _tokenizeChunk(chunk, baseOffset, isFinalChunk) {
    const input = String(chunk || '');
    const len = input.length;
    let pos = 0;
    const hasPureWs = this._hasPureWs;
    const wsSpace = this._wsSpace;
    const wsTab = this._wsTab;
    const wsLf = this._wsLf;
    const wsCr = this._wsCr;
    const buckets = this._firstCharBuckets;
    const isGenericNameType = (type) => (
      type === 'Name' || type === 'NameChar' || type === 'NameStartChar'
    );

    while (pos < len) {
      let ch = input.charCodeAt(pos);

      if (this.charClassDepth === 0 && hasPureWs) {
        if (
          (ch === 32 && wsSpace) ||
          (ch === 9 && wsTab) ||
          (ch === 10 && wsLf) ||
          (ch === 13 && wsCr)
        ) {
          pos++;
          while (pos < len) {
            ch = input.charCodeAt(pos);
            if (
              (ch === 32 && wsSpace) ||
              (ch === 9 && wsTab) ||
              (ch === 10 && wsLf) ||
              (ch === 13 && wsCr)
            ) {
              pos++;
            } else {
              break;
            }
          }
          this.position = baseOffset + pos;
          continue;
        }
      }

      if (!isFinalChunk && this.templateDepth > 0 && ch === 125 && pos + 256 > len) {
        return baseOffset + pos;
      }

      if (!isFinalChunk) {
        if (ch === 47 && (pos + 1 >= len || (input.charCodeAt(pos + 1) === 42 && input.indexOf('*/', pos + 2) < 0))) {
          return baseOffset + pos;
        }
        if (this._hasParenComment && ch === 40 && (pos + 1 >= len || (input.charCodeAt(pos + 1) === 59 && input.indexOf(';)', pos + 2) < 0))) {
          return baseOffset + pos;
        }
        if (ch === 60 && (pos + 3 >= len || (input.charCodeAt(pos + 1) === 33 && input.charCodeAt(pos + 2) === 45 && input.charCodeAt(pos + 3) === 45 && input.indexOf('-->', pos + 4) < 0))) {
          return baseOffset + pos;
        }
        if ((ch === 34 || ch === 39 || ch === 96) && input.indexOf(input[pos], pos + 1) < 0) {
          return baseOffset + pos;
        }
      }

      let bestPattern = null;
      let bestLen = 0;
      const candidates = [];
      const remainingLen = len - pos;
      let windowSize = remainingLen < 4096 ? remainingLen : 4096;
      let lockWindow = false;
      const startCh = input[pos];
      if (startCh === '"' || startCh === "'" || startCh === String.fromCharCode(96)) {
        let j = pos + 1;
        while (j < len) {
          const c = input[j];
          if (c === '\\\\') {
            j += 2;
            continue;
          }
          if (c === startCh) {
            j++;
            break;
          }
          j++;
        }
        const needed = j - pos;
        if (needed > windowSize) {
          windowSize = needed < remainingLen ? needed : remainingLen;
        }
      } else if (startCh === '/') {
        if (input[pos + 1] === '*') {
          const closeComment = input.indexOf('*/', pos + 2);
          if (closeComment >= 0) {
            windowSize = closeComment + 2 - pos;
            lockWindow = true;
          }
        } else if (input[pos + 1] !== '/') {
          const nlPos = input.indexOf('\\n', pos + 1);
          const needed = nlPos >= 0 ? (nlPos + 1 - pos) : remainingLen;
          if (needed > windowSize) {
            windowSize = needed < remainingLen ? needed : remainingLen;
          }
        }
      } else if (this._hasParenComment && startCh === '(' && input[pos + 1] === ';') {
        const closeComment = input.indexOf(';)', pos + 2);
        if (closeComment >= 0) {
          windowSize = closeComment + 2 - pos;
          lockWindow = true;
        }
      }

      const activePatterns = ch < 128 ? buckets[ch] : this.tokenPatterns;

      while (true) {
        let remainingInput = null;
        bestPattern = null;
        bestLen = 0;
        candidates.length = 0;

        for (let pi = 0; pi < activePatterns.length; pi++) {
          const pattern = activePatterns[pi];
          if (pattern.type === 'TemplateMiddle' || pattern.type === 'TemplateTail') {
            continue;
          }

          let matchLen = 0;
          const lit = pattern._literal;
          if (lit && lit.length > 0 && !(this.templateDepth > 0 && pattern.type === 'TOKEN__7D_')) {
            if (this._matchLiteralAt(input, pos, len, lit)) {
              matchLen = lit.length;
            }
          } else {
            if (remainingInput === null) {
              remainingInput = windowSize === remainingLen
                ? (pos === 0 ? input : input.slice(pos))
                : input.slice(pos, pos + windowSize);
            }
            const regex = pattern.regex;
            let match = remainingInput.match(regex);
            while (!lockWindow && match && match.index === 0 && match[0].length === windowSize && pos + windowSize < len) {
              const nextWindowSize = windowSize * 2;
              windowSize = nextWindowSize < remainingLen ? nextWindowSize : remainingLen;
              remainingInput = input.slice(pos, pos + windowSize);
              match = remainingInput.match(regex);
            }
            if (match && match.index === 0 && match[0].length > 0) {
              matchLen = match[0].length;
            }
          }

          if (matchLen > 0) {
            let effectivePattern = pattern;
            let effectiveLen = matchLen;
            if (this.templateDepth > 0
              && pattern.type === 'TOKEN__7D_'
              && this.currentTemplateBraceDepth() === 0) {
              if (this.isTemplateSpanPattern(baseOffset + pos, 'TemplateMiddle')) {
                const templateMiddle = this.tokenPatterns.find((candidate) => candidate.type === 'TemplateMiddle');
                if (remainingInput === null) {
                  remainingInput = input.slice(pos, pos + windowSize);
                }
                let templateMatch = templateMiddle
                  ? remainingInput.match(templateMiddle.regex)
                  : null;
                while (templateMatch && templateMatch.index === 0 && templateMatch[0].length === windowSize && pos + windowSize < len) {
                  const nextWindowSize = windowSize * 2;
                  windowSize = nextWindowSize < remainingLen ? nextWindowSize : remainingLen;
                  remainingInput = input.slice(pos, pos + windowSize);
                  templateMatch = remainingInput.match(templateMiddle.regex);
                }
                if (templateMatch && templateMatch.index === 0 && templateMatch[0].length > 0) {
                  effectivePattern = templateMiddle;
                  effectiveLen = templateMatch[0].length;
                }
              } else if (this.isTemplateSpanPattern(baseOffset + pos, 'TemplateTail')) {
                const templateTail = this.tokenPatterns.find((candidate) => candidate.type === 'TemplateTail');
                if (remainingInput === null) {
                  remainingInput = input.slice(pos, pos + windowSize);
                }
                let templateMatch = templateTail
                  ? remainingInput.match(templateTail.regex)
                  : null;
                while (templateMatch && templateMatch.index === 0 && templateMatch[0].length === windowSize && pos + windowSize < len) {
                  const nextWindowSize = windowSize * 2;
                  windowSize = nextWindowSize < remainingLen ? nextWindowSize : remainingLen;
                  remainingInput = input.slice(pos, pos + windowSize);
                  templateMatch = remainingInput.match(templateTail.regex);
                }
                if (templateMatch && templateMatch.index === 0 && templateMatch[0].length > 0) {
                  effectivePattern = templateTail;
                  effectiveLen = templateMatch[0].length;
                }
              }
            }

            candidates.push({ pattern: effectivePattern, matchLen: effectiveLen });
            if (!bestPattern
                || effectiveLen > bestLen
                || (effectiveLen === bestLen && effectivePattern.skip && !bestPattern.skip)
                || (effectiveLen === bestLen
                    && bestPattern
                    && isGenericNameType(bestPattern.type)
                    && !isGenericNameType(effectivePattern.type))) {
              bestPattern = effectivePattern;
              bestLen = effectiveLen;
            }
          }
        }

        if (bestPattern || windowSize >= remainingLen) {
          break;
        }
        const nextWindowSize = windowSize * 2;
        windowSize = nextWindowSize < remainingLen ? nextWindowSize : remainingLen;
      }

      if (this.charClassDepth > 0 && candidates.length > 0) {
        let localBest = null;
        for (let ci = 0; ci < candidates.length; ci++) {
          const c = candidates[ci];
          const t = c.pattern.type;
          if (t === 'CharCodeRange' || t === 'CharRange' || t === 'CharCode' || t === 'Char' || t === 'TOKEN__5D_') {
            if (!localBest || c.matchLen > localBest.matchLen) {
              localBest = c;
            }
          }
        }
        if (localBest) {
          bestPattern = localBest.pattern;
          bestLen = localBest.matchLen;
        }
      }

      if (candidates.length > 0 && (ch === 32 || ch === 9 || ch === 10 || ch === 13 || ch === 12 || ch === 11)) {
        let localBest = null;
        for (let ci = 0; ci < candidates.length; ci++) {
          const c = candidates[ci];
          if (c.pattern.skip) {
            if (!localBest || c.matchLen > localBest.matchLen) {
              localBest = c;
            }
          }
        }
        if (localBest) {
          bestPattern = localBest.pattern;
          bestLen = localBest.matchLen;
        }
      }

      if (!bestPattern) {
        if (!isFinalChunk) {
          return baseOffset + pos;
        }
        throw new Error(\`Unexpected character at position \${baseOffset + pos}: '\${input[pos]}'\`);
      }

      if (!isFinalChunk && !bestPattern.skip && pos + bestLen === len) {
        return baseOffset + pos;
      }

      if (!bestPattern.skip) {
        const val = bestPattern._literal && bestPattern._literal.length === bestLen
          ? bestPattern._literal
          : input.slice(pos, pos + bestLen);
        const matchedToken = {
          type: bestPattern.type,
          value: val,
          start: baseOffset + pos,
          end: baseOffset + pos + bestLen
        };
        this.tokens.push(matchedToken);

        if (bestPattern.type === 'TOKEN__5B_' || bestPattern.type === 'TOKEN__5B__5E_') {
          this.charClassDepth++;
        } else if (bestPattern.type === 'TOKEN__5D_' && this.charClassDepth > 0) {
          this.charClassDepth--;
        } else if (bestPattern.type === 'TOKEN__7B_' && this.templateDepth > 0) {
          this.incrementTemplateBraceDepth();
        } else if (bestPattern.type === 'TOKEN__7D_' && this.templateDepth > 0) {
          this.decrementTemplateBraceDepth();
        } else if (bestPattern.type === 'TemplateHead') {
          this.enterTemplateSpan();
        } else if (bestPattern.type === 'TemplateTail') {
          this.exitTemplateSpan();
        }
      }

      pos += bestLen;
      this.position = baseOffset + pos;
    }
    return baseOffset + pos;
  }

  tokenize() {
    this._ensureBuckets();
    const fullInput = String(this.input || '');
    const fullLen = fullInput.length;
    if (fullLen <= 512) {
      this._tokenizeChunk(fullInput, 0, true);
    } else {
      let lineStart = 0;
      let linesPerChunk = 1;
      while (lineStart < fullLen) {
        let searchFrom = lineStart;
        let lineEnd = fullLen;
        for (let l = 0; l < linesPerChunk; l++) {
          const nlPos = fullInput.indexOf('\\n', searchFrom);
          if (nlPos < 0) {
            lineEnd = fullLen;
            break;
          }
          lineEnd = nlPos + 1;
          searchFrom = lineEnd;
          if (searchFrom >= fullLen) break;
        }
        const isFinal = lineEnd >= fullLen;
        const nextPos = this._tokenizeChunk(fullInput.slice(lineStart, lineEnd), lineStart, isFinal);
        if (nextPos < lineEnd && !isFinal) {
          lineStart = nextPos;
          linesPerChunk = linesPerChunk * 2;
        } else {
          lineStart = nextPos;
          linesPerChunk = 1;
        }
      }
    }

    this.position = fullLen;
    // Add EOF token
    this.tokens.push({
      type: 'EOF',
      value: '',
      start: this.position,
      end: this.position
    });

    return this.tokens;
  }
}`,
  
  booleanBacktracking: true,

  // Parser header
  parserHeader: `class Parser {
  constructor(input, eventHandler = null) {
    this.lexer = new Lexer(input);
    this.tokens = this.lexer.tokenize();
    this.position = 0;
    this.errors = [];
    this._lastError = null;
    this.eventHandler = eventHandler;
    this.failureMemo = new Set();
    this.successMemo = new Map();
    this._canMemoSuccess = !eventHandler || typeof eventHandler.appendNode === 'function';
  }
  
  peek(offset = 0) {
    return this.tokens[this.position + offset];
  }
  
  consume(expectedType) {
    const token = this.peek();
    if (!token || token.type !== expectedType) {
      const errObj = {
        expected: expectedType,
        found: token ? token.type : 'EOF',
        position: this.position
      };
      this._lastError = errObj;
      if (this.errors.length === 0 || this.position >= this.errors[this.errors.length - 1].position) {
        this.errors.length = 0;
        this.errors.push(errObj);
      }
      return false;
    }
    if (this.eventHandler && typeof this.eventHandler.terminal === 'function') {
      this.eventHandler.terminal(expectedType, token.value, this.position);
    }
    this.position++;
    return true;
  }
  
  match(expectedType) {
    const token = this.peek();
    if (token && token.type === expectedType) {
      if (this.eventHandler && typeof this.eventHandler.terminal === 'function') {
        this.eventHandler.terminal(expectedType, token.value, this.position);
      }
      this.position++;
      return true;
    }
    return false;
  }

  consumeContextual(expectedType) {
    const token = this.peek();
    if (token && token.type === expectedType) {
      return this.consume(expectedType);
    }

    const pattern = this.lexer.tokenPatterns.find((candidate) => candidate.type === expectedType);
    const match = pattern && token ? token.value.match(pattern.regex) : null;
    if (!match || match.index !== 0 || match[0].length !== token.value.length) {
      const errObj = {
        expected: expectedType,
        found: token ? token.type : 'EOF',
        position: this.position
      };
      this._lastError = errObj;
      if (this.errors.length === 0 || this.position >= this.errors[this.errors.length - 1].position) {
        this.errors.length = 0;
        this.errors.push(errObj);
      }
      return false;
    }

    if (this.eventHandler && typeof this.eventHandler.terminal === 'function') {
      this.eventHandler.terminal(token.type, token.value, this.position);
    }
    this.position++;
    return true;
  }

  markEventState() {
    if (this.eventHandler && typeof this.eventHandler.checkpoint === 'function') {
      return this.eventHandler.checkpoint();
    }
    return null;
  }

  restoreEventState(mark) {
    if (mark !== null && this.eventHandler && typeof this.eventHandler.restore === 'function') {
      this.eventHandler.restore(mark);
    }
  }
  
  getErrorMessage() {
    if (this.errors.length === 0) return 'No errors';
    const err = this.errors[0];
    return \`Syntax error: expected \${err.expected}, got \${err.found}\`;
  }`,
  
  // Entry parse method
  startRule: `
  parse() {
    if (!this.parse{{startRule}}()) {
      const err = this._lastError || this.errors[this.errors.length - 1];
      throw new Error(err ? \`Expected '\${err.expected}', got '\${err.found}'\` : this.getErrorMessage());
    }
    const next = this.peek();
    if (!next && this.position === this.tokens.length) {
      return undefined;
    }
    if (!next || next.type !== 'EOF') {
      throw new Error(\`Unexpected token at end: \${next ? next.type : 'EOF(consumed)'}\`);
    }
    return undefined;
  }`,
  
  // Rule function template
  ruleFunction: `
  parse{{ruleName}}() {
    const __memoStart = this.position;
    const __memoKey = '{{ruleName}}@' + __memoStart;
    if (this.failureMemo.has(__memoKey)) {
      return false;
    }
    if (this._canMemoSuccess) {
      const __memoHit = this.successMemo.get(__memoKey);
      if (__memoHit !== undefined) {
        this.position = __memoHit.endPos;
        if (this.eventHandler && __memoHit.node) {
          this.eventHandler.appendNode(__memoHit.node);
        }
        return true;
      }
    }
    if (this.eventHandler && typeof this.eventHandler.startNonterminal === 'function') {
      this.eventHandler.startNonterminal('{{ruleName}}', this.position);
    }
    const __ok = this._parse{{ruleName}}Body();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('{{ruleName}}', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('{{ruleName}}', this.position);
      }
    }
    if (__ok && this._canMemoSuccess) {
      if (this.successMemo.size > 200000) {
        this.successMemo.clear();
      }
      this.successMemo.set(__memoKey, {
        endPos: this.position,
        node: this.eventHandler ? this.eventHandler.lastClosedNode : null
      });
    }
    return __ok;
  }

  _parse{{ruleName}}Body() {
{{ruleBody}}
    return true;
  }`,
  
  // Sequence template (AND)
  sequence: `    // Sequence
    {{items}}`,
  
  // Alternatives template (OR)
  alternatives: `    // Alternatives
    {{#each alternatives}}
    if ({{condition}}) {
      {{body}}
    }{{#unless @last}} else {{/unless}}
    {{/each}}
    else {
      throw __BACKTRACK_ERROR;
    }`,
  
  // Consume token
  consumeToken: `    this.consume('{{token}}');`,
  
  // Optional match
  optional: `    if (this.match('{{token}}')) {
      // Optional matched
    }`,
  
  // Zero-or-more match
  zeroOrMore: `    while (this.match('{{token}}')) {
      // Zero or more matched
    }`,
  
  // One-or-more match
  oneOrMore: `    this.consume('{{token}}');
    while (this.match('{{token}}')) {
      // Additional matches
    }`,
  
  // Call rule
  parseRule: `    this.parse{{rule}}();`,

  // Rule body fragments
  emptyRule: `    // Empty rule`,
  alternativesHeader: `    const _ruleStart = this.position;
    let _matched = false;
`,
  alternativeTryBlock: `    if (!_matched) {
      const _ruleMark = this.markEventState();
      let {{okVar}} = true;
{{sequence}}      if ({{okVar}}) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
`,
  alternativesFailure: `    if (!_matched) {
      {{fail}}
    }
`,

  // Terminal item fragments
  terminalOptional: `    if (this.match('{{token}}')) { /* optional matched */ }
`,
  terminalZeroOrMore: `    while (this.match('{{token}}')) { /* zero or more matched */ }
`,
  terminalOneOrMore: `    if (!this.consume('{{token}}')) { {{fail}} } else { while (this.match('{{token}}')) { /* additional terminal matched */ } }
`,
  terminalDefault: `    if (!this.consume('{{token}}')) { {{fail}} }
`,

  // Lexical nonterminal fragments
  lexicalOptional: `    if (this.match('{{token}}')) { /* optional token matched */ }
`,
  lexicalZeroOrMore: `    while (this.match('{{token}}')) { /* zero or more */ }
`,
  lexicalOneOrMore: `    if (!this.consume('{{token}}')) { {{fail}} } else { while (this.match('{{token}}')) { /* one or more */ } }
`,
  lexicalDefault: `    if (!this.consume('{{token}}')) { {{fail}} }
`,

  // Contextual lexical references (REx: Name^token). A more specific token
  // may have won lexing, but its full text still has to satisfy Name's regex.
  contextualLexicalOptional: `    { const savePos = this.position; const saveMark = this.markEventState(); if (!this.consumeContextual('{{token}}')) { this.position = savePos; this.restoreEventState(saveMark); } }
`,
  contextualLexicalZeroOrMore: `    while (true) { const savePos = this.position; const saveMark = this.markEventState(); if (!this.consumeContextual('{{token}}')) { this.position = savePos; this.restoreEventState(saveMark); break; } }
`,
  contextualLexicalOneOrMore: `    if (!this.consumeContextual('{{token}}')) { {{fail}} } else { while (true) { const savePos = this.position; const saveMark = this.markEventState(); if (!this.consumeContextual('{{token}}')) { this.position = savePos; this.restoreEventState(saveMark); break; } } }
`,
  contextualLexicalDefault: `    if (!this.consumeContextual('{{token}}')) { {{fail}} }
`,

  // Nonterminal item fragments
  nonterminalOptional: `    // Optional: try parsing {{name}}
    {
      const savePos = this.position;
      const saveMark = this.markEventState();
      if (!this.parse{{name}}()) {
        this.position = savePos;
        this.restoreEventState(saveMark);
      }
    }
`,
  nonterminalBoundaryCheck: `        // Stop at statement boundaries so next headers/operators are not absorbed.
        const next = this.peek();
        if (next && (
          next.type === 'TOKEN__3A__3A__3D_' ||
          next.type === 'TOKEN__3C__3C_' ||
          next.type === 'TOKEN__3E__3E_' ||
          next.type === 'TOKEN__5C__5C_' ||
          next.type === 'TOKEN__3D__3D_'
        )) {
          this.position = savePos;
          this.restoreEventState(saveMark);
          break;
        }
`,
  nonterminalBoundaryGuardNames: ['SyntaxItem', 'LexicalItem', 'NameOrString'],
  nonterminalZeroOrMore: `    while (true) {
      const savePos = this.position;
      const saveMark = this.markEventState();
      if (!this.parse{{name}}()) {
        this.position = savePos;
        this.restoreEventState(saveMark);
        break;
      }
{{boundaryCheck}}      if (this.position === savePos) break;
    }
`,
  nonterminalOneOrMore: `    {
      let count = 0;
      while (true) {
        const savePos = this.position;
        const saveMark = this.markEventState();
        if (!this.parse{{name}}()) {
          this.position = savePos;
          this.restoreEventState(saveMark);
          break;
        }
{{boundaryCheck}}        if (this.position === savePos) break;
        count++;
      }
      if (count === 0) {
        {{fail}}
      }
    }
`,
  nonterminalDefault: `    if (!this.parse{{name}}()) { {{fail}} }
`,

  // Group item fragments
  groupAlternativesHeader: `      let _matchedAlt = false;
`,
  groupAlternativeTryBlock: `      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let {{okVar}} = true;
{{sequence}}        if ({{okVar}}) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
`,
  groupAlternativesFailure: `      if (!_matchedAlt) { {{fail}} }
`,
  groupZeroOrMore: `    // Group *
    while (true) {
      const _loopStart = this.position;
      const _loopMark = this.markEventState();
      let {{okVar}} = true;
{{attempt}}      if (!{{okVar}}) {
        this.position = _loopStart;
        this.restoreEventState(_loopMark);
        break;
      }
      if (this.position === _loopStart) break;
    }
`,
  groupOneOrMore: `    // Group +
    {
      let _count = 0;
      while (true) {
        const _loopStart = this.position;
        const _loopMark = this.markEventState();
        let {{okVar}} = true;
{{attempt}}        if (!{{okVar}}) {
          this.position = _loopStart;
          this.restoreEventState(_loopMark);
          break;
        }
        if (this.position === _loopStart) break;
        _count++;
      }
      if (_count === 0) { {{fail}} }
    }
`,
  groupOptional: `    // Group ?
    {
      const _optStart = this.position;
      const _optMark = this.markEventState();
      let {{okVar}} = true;
{{attempt}}      if (!{{okVar}}) {
        this.position = _optStart;
        this.restoreEventState(_optMark);
      }
    }
`,
  groupDefault: `    // Group
    {
{{attempt}}    }
`,
  
  // Parser footer
  parserFooter: `
}

module.exports = Parser;`
};
