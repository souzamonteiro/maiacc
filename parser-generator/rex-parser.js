class Lexer {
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
    this.tokenPatterns = [    { type: 'TOKEN__3C__3F_', regex: /^<\?/ },    { type: 'TOKEN__3F__3E_', regex: /^\?>/ },    { type: 'TOKEN__3A__3A__3D_', regex: /^::=/ },    { type: 'TOKEN__7C_', regex: /^\|/ },    { type: 'TOKEN__2F_', regex: /^\// },    { type: 'TOKEN__3F_', regex: /^\?/ },    { type: 'TOKEN__2A_', regex: /^\*/ },    { type: 'TOKEN__2B_', regex: /^\+/ },    { type: 'TOKEN__28_', regex: /^\(/ },    { type: 'TOKEN__29_', regex: /^\)/ },    { type: 'TOKEN__3C__3F_TOKENS_3F__3E_', regex: /^<\?TOKENS\?>/ },    { type: 'TOKEN__2E_', regex: /^\./ },    { type: 'TOKEN__26_', regex: /^&/ },    { type: 'TOKEN__2D_', regex: /^-/ },    { type: 'TOKEN__24_', regex: /^\$/ },    { type: 'TOKEN__5B_', regex: /^\[/ },    { type: 'TOKEN__5B__5E_', regex: /^\[\^/ },    { type: 'TOKEN__5D_', regex: /^\]/ },    { type: 'TOKEN__2F__2A_', regex: /^\/\*/ },    { type: 'TOKEN_ws', regex: /^ws/ },    { type: 'TOKEN__3A_', regex: /^:/ },    { type: 'TOKEN_explicit', regex: /^explicit/ },    { type: 'TOKEN_definition', regex: /^definition/ },    { type: 'TOKEN__2A__2F_', regex: /^\*\// },    { type: 'TOKEN__3E__3E_', regex: /^>>/ },    { type: 'TOKEN__3C__3C_', regex: /^<</ },    { type: 'TOKEN__5C__5C_', regex: /^\\\\/ },    { type: 'TOKEN__3D__3D_', regex: /^==/ },    { type: 'TOKEN__3C__3F_ENCORE_3F__3E_', regex: /^<\?ENCORE\?>/ },    { type: 'Name', regex: /^(?:[A-Z]|_|[a-z]|[\u00c0-\u00d6]|[\u00d8-\u00f6]|[\u00f8-\u02ff]|[\u0370-\u037d]|[\u037f-\u1fff]|[\u200c-\u200d]|[\u2070-\u218f]|[\u2c00-\u2fef]|[\u3001-\ud7ff]|[\uf900-\ufdcf]|[\ufdf0-\ufffd]|(?:[\ud800][\udc00-\udfff]|[\ud801-\udb7e][\udc00-\udfff]|[\udb7f][\udc00-\udfff]))(?:(?:(?:[A-Z]|_|[a-z]|[\u00c0-\u00d6]|[\u00d8-\u00f6]|[\u00f8-\u02ff]|[\u0370-\u037d]|[\u037f-\u1fff]|[\u200c-\u200d]|[\u2070-\u218f]|[\u2c00-\u2fef]|[\u3001-\ud7ff]|[\uf900-\ufdcf]|[\ufdf0-\ufffd]|(?:[\ud800][\udc00-\udfff]|[\ud801-\udb7e][\udc00-\udfff]|[\udb7f][\udc00-\udfff]))|-|\.|[0-9]|·|[\u0300-\u036f]|[\u203f-\u2040]))*/ },    { type: 'Space', regex: /^(?:(?:(?:\u0009|\u000d| ))+|\u000a)/ },    { type: 'StringLiteral', regex: /^(?:"(?:[^"\u0009\u000a\u000d])*"|'(?:[^'\u0009\u000a\u000d])*')/ },    { type: 'CaretName', regex: /^\^(?:(?:[A-Z]|_|[a-z]|[\u00c0-\u00d6]|[\u00d8-\u00f6]|[\u00f8-\u02ff]|[\u0370-\u037d]|[\u037f-\u1fff]|[\u200c-\u200d]|[\u2070-\u218f]|[\u2c00-\u2fef]|[\u3001-\ud7ff]|[\uf900-\ufdcf]|[\ufdf0-\ufffd]|(?:[\ud800][\udc00-\udfff]|[\ud801-\udb7e][\udc00-\udfff]|[\udb7f][\udc00-\udfff]))(?:(?:(?:[A-Z]|_|[a-z]|[\u00c0-\u00d6]|[\u00d8-\u00f6]|[\u00f8-\u02ff]|[\u0370-\u037d]|[\u037f-\u1fff]|[\u200c-\u200d]|[\u2070-\u218f]|[\u2c00-\u2fef]|[\u3001-\ud7ff]|[\uf900-\ufdcf]|[\ufdf0-\ufffd]|(?:[\ud800][\udc00-\udfff]|[\ud801-\udb7e][\udc00-\udfff]|[\udb7f][\udc00-\udfff]))|-|\.|[0-9]|·|[\u0300-\u036f]|[\u203f-\u2040]))*)?/ },    { type: 'CharCode', regex: /^#x(?:[0-9a-fA-F])+/ },    { type: 'Char', regex: /^(?:[\ud800-\udbff][\udc00-\udfff]|[^\u0009\u000a\u000d#\]]|#(?=[^0-9a-fA-F]))/ },    { type: 'CharRange', regex: /^(?:[\ud800-\udbff][\udc00-\udfff]|[^\u0009\u000a\u000d#\]]|#(?=[^0-9a-fA-F]))-(?:[\ud800-\udbff][\udc00-\udfff]|[^\u0009\u000a\u000d#\]]|#(?=[^0-9a-fA-F]))/ },    { type: 'CharCodeRange', regex: /^#x(?:[0-9a-fA-F])+-#x(?:[0-9a-fA-F])+/ },    { type: 'EquivalenceLookAhead', regex: /^(?=(?:\[(?:(?:[\ud800-\udbff][\udc00-\udfff]|[^\u0009\u000a\u000d#\]]|#(?=[^0-9a-fA-F]))|#x(?:[0-9a-fA-F])+|(?:[\ud800-\udbff][\udc00-\udfff]|[^\u0009\u000a\u000d#\]]|#(?=[^0-9a-fA-F]))-(?:[\ud800-\udbff][\udc00-\udfff]|[^\u0009\u000a\u000d#\]]|#(?=[^0-9a-fA-F]))|#x(?:[0-9a-fA-F])+-#x(?:[0-9a-fA-F])+)\](?:(?:(?:(?:(?:(?:\u0009|\u000d| ))+|\u000a)|\/\/(?:[^\u000a])*(?:\u000a)?|\/\*(?:(?:(?:[\s\S])*))\*\/))+)?==))/ },    { type: 'skip', regex: /^(?:[\u0009\u000A\u000D\u0020]+|\/\/[^\n]*\n?|\/\*(?!\s*ws\s*:)[\s\S]*?\*\/)+/, skip: true },    ];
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

      if (ch === '\\') {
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
          if (c === '\\') {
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
          const nlPos = input.indexOf('\n', pos + 1);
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
        throw new Error(`Unexpected character at position ${baseOffset + pos}: '${input[pos]}'`);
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
          const nlPos = fullInput.indexOf('\n', searchFrom);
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
}

class Parser {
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
    return `Syntax error: expected ${err.expected}, got ${err.found}`;
  }
  parse() {
    if (!this.parseGrammar()) {
      const err = this._lastError || this.errors[this.errors.length - 1];
      throw new Error(err ? `Expected '${err.expected}', got '${err.found}'` : this.getErrorMessage());
    }
    const next = this.peek();
    if (!next && this.position === this.tokens.length) {
      return undefined;
    }
    if (!next || next.type !== 'EOF') {
      throw new Error(`Unexpected token at end: ${next ? next.type : 'EOF(consumed)'}`);
    }
    return undefined;
  }
  parseGrammar() {
    const __memoStart = this.position;
    const __memoKey = 'Grammar@' + __memoStart;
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
      this.eventHandler.startNonterminal('Grammar', this.position);
    }
    const __ok = this._parseGrammarBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('Grammar', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('Grammar', this.position);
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

  _parseGrammarBody() {
    if (!this.parseProlog()) { return false; }
    if (!this.parseSyntaxDefinition()) { return false; }
    // Optional: try parsing LexicalDefinition
    {
      const savePos = this.position;
      const saveMark = this.markEventState();
      if (!this.parseLexicalDefinition()) {
        this.position = savePos;
        this.restoreEventState(saveMark);
      }
    }
    // Optional: try parsing Encore
    {
      const savePos = this.position;
      const saveMark = this.markEventState();
      if (!this.parseEncore()) {
        this.position = savePos;
        this.restoreEventState(saveMark);
      }
    }
    if (!this.consume('EOF')) { return false; }

    return true;
  }
  parseProlog() {
    const __memoStart = this.position;
    const __memoKey = 'Prolog@' + __memoStart;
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
      this.eventHandler.startNonterminal('Prolog', this.position);
    }
    const __ok = this._parsePrologBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('Prolog', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('Prolog', this.position);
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

  _parsePrologBody() {
    while (true) {
      const savePos = this.position;
      const saveMark = this.markEventState();
      if (!this.parseProcessingInstruction()) {
        this.position = savePos;
        this.restoreEventState(saveMark);
        break;
      }
      if (this.position === savePos) break;
    }

    return true;
  }
  parseProcessingInstruction() {
    const __memoStart = this.position;
    const __memoKey = 'ProcessingInstruction@' + __memoStart;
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
      this.eventHandler.startNonterminal('ProcessingInstruction', this.position);
    }
    const __ok = this._parseProcessingInstructionBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('ProcessingInstruction', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('ProcessingInstruction', this.position);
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

  _parseProcessingInstructionBody() {
    if (!this.consume('TOKEN__3C__3F_')) { return false; }
    if (!this.consume('Name')) { return false; }
    // Group ?
    {
      const _optStart = this.position;
      const _optMark = this.markEventState();
      let _ok_1 = true;
    if (!this.consume('Space')) { _ok_1 = false; } else { while (this.match('Space')) { /* one or more */ } }
      if (_ok_1) {
    if (this.match('DirPIContents')) { /* optional token matched */ }
      }
      if (!_ok_1) {
        this.position = _optStart;
        this.restoreEventState(_optMark);
      }
    }
    if (!this.consume('TOKEN__3F__3E_')) { return false; }

    return true;
  }
  parseSyntaxDefinition() {
    const __memoStart = this.position;
    const __memoKey = 'SyntaxDefinition@' + __memoStart;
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
      this.eventHandler.startNonterminal('SyntaxDefinition', this.position);
    }
    const __ok = this._parseSyntaxDefinitionBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('SyntaxDefinition', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('SyntaxDefinition', this.position);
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

  _parseSyntaxDefinitionBody() {
    {
      let count = 0;
      while (true) {
        const savePos = this.position;
        const saveMark = this.markEventState();
        if (!this.parseSyntaxProduction()) {
          this.position = savePos;
          this.restoreEventState(saveMark);
          break;
        }
        if (this.position === savePos) break;
        count++;
      }
      if (count === 0) {
        return false;
      }
    }

    return true;
  }
  parseSyntaxProduction() {
    const __memoStart = this.position;
    const __memoKey = 'SyntaxProduction@' + __memoStart;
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
      this.eventHandler.startNonterminal('SyntaxProduction', this.position);
    }
    const __ok = this._parseSyntaxProductionBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('SyntaxProduction', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('SyntaxProduction', this.position);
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

  _parseSyntaxProductionBody() {
    if (!this.consume('Name')) { return false; }
    if (!this.consume('TOKEN__3A__3A__3D_')) { return false; }
    if (!this.parseSyntaxChoice()) { return false; }
    while (true) {
      const savePos = this.position;
      const saveMark = this.markEventState();
      if (!this.parseOption()) {
        this.position = savePos;
        this.restoreEventState(saveMark);
        break;
      }
      if (this.position === savePos) break;
    }

    return true;
  }
  parseSyntaxChoice() {
    const __memoStart = this.position;
    const __memoKey = 'SyntaxChoice@' + __memoStart;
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
      this.eventHandler.startNonterminal('SyntaxChoice', this.position);
    }
    const __ok = this._parseSyntaxChoiceBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('SyntaxChoice', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('SyntaxChoice', this.position);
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

  _parseSyntaxChoiceBody() {
    if (!this.parseSyntaxSequence()) { return false; }
    // Group ?
    {
      const _optStart = this.position;
      const _optMark = this.markEventState();
      let _ok_1 = true;
      let _matchedAlt = false;
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_2 = true;
    // Group +
    {
      let _count = 0;
      while (true) {
        const _loopStart = this.position;
        const _loopMark = this.markEventState();
        let _ok_3 = true;
    if (!this.consume('TOKEN__7C_')) { _ok_3 = false; }
      if (_ok_3) {
    if (!this.parseSyntaxSequence()) { _ok_3 = false; }
      }
        if (!_ok_3) {
          this.position = _loopStart;
          this.restoreEventState(_loopMark);
          break;
        }
        if (this.position === _loopStart) break;
        _count++;
      }
      if (_count === 0) { _ok_2 = false; }
    }
        if (_ok_2) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_4 = true;
    // Group +
    {
      let _count = 0;
      while (true) {
        const _loopStart = this.position;
        const _loopMark = this.markEventState();
        let _ok_5 = true;
    if (!this.consume('TOKEN__2F_')) { _ok_5 = false; }
      if (_ok_5) {
    if (!this.parseSyntaxSequence()) { _ok_5 = false; }
      }
        if (!_ok_5) {
          this.position = _loopStart;
          this.restoreEventState(_loopMark);
          break;
        }
        if (this.position === _loopStart) break;
        _count++;
      }
      if (_count === 0) { _ok_4 = false; }
    }
        if (_ok_4) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) { _ok_1 = false; }
      if (!_ok_1) {
        this.position = _optStart;
        this.restoreEventState(_optMark);
      }
    }

    return true;
  }
  parseSyntaxSequence() {
    const __memoStart = this.position;
    const __memoKey = 'SyntaxSequence@' + __memoStart;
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
      this.eventHandler.startNonterminal('SyntaxSequence', this.position);
    }
    const __ok = this._parseSyntaxSequenceBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('SyntaxSequence', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('SyntaxSequence', this.position);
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

  _parseSyntaxSequenceBody() {
    while (true) {
      const savePos = this.position;
      const saveMark = this.markEventState();
      if (!this.parseSyntaxItem()) {
        this.position = savePos;
        this.restoreEventState(saveMark);
        break;
      }
        // Stop at statement boundaries so next headers/operators are not absorbed.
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
      if (this.position === savePos) break;
    }

    return true;
  }
  parseSyntaxItem() {
    const __memoStart = this.position;
    const __memoKey = 'SyntaxItem@' + __memoStart;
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
      this.eventHandler.startNonterminal('SyntaxItem', this.position);
    }
    const __ok = this._parseSyntaxItemBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('SyntaxItem', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('SyntaxItem', this.position);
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

  _parseSyntaxItemBody() {
    if (!this.parseSyntaxPrimary()) { return false; }
    // Group ?
    {
      const _optStart = this.position;
      const _optMark = this.markEventState();
      let _ok_1 = true;
      let _matchedAlt = false;
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_2 = true;
    if (!this.consume('TOKEN__3F_')) { _ok_2 = false; }
        if (_ok_2) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_3 = true;
    if (!this.consume('TOKEN__2A_')) { _ok_3 = false; }
        if (_ok_3) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_4 = true;
    if (!this.consume('TOKEN__2B_')) { _ok_4 = false; }
        if (_ok_4) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) { _ok_1 = false; }
      if (!_ok_1) {
        this.position = _optStart;
        this.restoreEventState(_optMark);
      }
    }

    return true;
  }
  parseSyntaxPrimary() {
    const __memoStart = this.position;
    const __memoKey = 'SyntaxPrimary@' + __memoStart;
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
      this.eventHandler.startNonterminal('SyntaxPrimary', this.position);
    }
    const __ok = this._parseSyntaxPrimaryBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('SyntaxPrimary', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('SyntaxPrimary', this.position);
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

  _parseSyntaxPrimaryBody() {
    const _ruleStart = this.position;
    let _matched = false;
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_1 = true;
    if (!this.parseNameOrString()) { _ok_1 = false; }
      if (_ok_1) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_2 = true;
    if (!this.consume('TOKEN__28_')) { _ok_2 = false; }
      if (_ok_2) {
    if (!this.parseSyntaxChoice()) { _ok_2 = false; }
      }
      if (_ok_2) {
    if (!this.consume('TOKEN__29_')) { _ok_2 = false; }
      }
      if (_ok_2) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_3 = true;
    if (!this.parseProcessingInstruction()) { _ok_3 = false; }
      if (_ok_3) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      return false;
    }

    return true;
  }
  parseLexicalDefinition() {
    const __memoStart = this.position;
    const __memoKey = 'LexicalDefinition@' + __memoStart;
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
      this.eventHandler.startNonterminal('LexicalDefinition', this.position);
    }
    const __ok = this._parseLexicalDefinitionBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('LexicalDefinition', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('LexicalDefinition', this.position);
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

  _parseLexicalDefinitionBody() {
    if (!this.consume('TOKEN__3C__3F_TOKENS_3F__3E_')) { return false; }
    // Group *
    while (true) {
      const _loopStart = this.position;
      const _loopMark = this.markEventState();
      let _ok_1 = true;
      let _matchedAlt = false;
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_2 = true;
    if (!this.parseLexicalProduction()) { _ok_2 = false; }
        if (_ok_2) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_3 = true;
    if (!this.parsePreference()) { _ok_3 = false; }
        if (_ok_3) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_4 = true;
    if (!this.parseDelimiter()) { _ok_4 = false; }
        if (_ok_4) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_5 = true;
    if (!this.parseEquivalence()) { _ok_5 = false; }
        if (_ok_5) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) { _ok_1 = false; }
      if (!_ok_1) {
        this.position = _loopStart;
        this.restoreEventState(_loopMark);
        break;
      }
      if (this.position === _loopStart) break;
    }

    return true;
  }
  parseLexicalProduction() {
    const __memoStart = this.position;
    const __memoKey = 'LexicalProduction@' + __memoStart;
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
      this.eventHandler.startNonterminal('LexicalProduction', this.position);
    }
    const __ok = this._parseLexicalProductionBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('LexicalProduction', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('LexicalProduction', this.position);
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

  _parseLexicalProductionBody() {
    // Group
    {
      let _matchedAlt = false;
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_1 = true;
    if (!this.consume('Name')) { _ok_1 = false; }
        if (_ok_1) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_2 = true;
    if (!this.consume('TOKEN__2E_')) { _ok_2 = false; }
        if (_ok_2) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) { return false; }
    }
    if (this.match('TOKEN__3F_')) { /* optional matched */ }
    if (!this.consume('TOKEN__3A__3A__3D_')) { return false; }
    if (!this.parseContextChoice()) { return false; }
    while (true) {
      const savePos = this.position;
      const saveMark = this.markEventState();
      if (!this.parseOption()) {
        this.position = savePos;
        this.restoreEventState(saveMark);
        break;
      }
      if (this.position === savePos) break;
    }

    return true;
  }
  parseContextChoice() {
    const __memoStart = this.position;
    const __memoKey = 'ContextChoice@' + __memoStart;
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
      this.eventHandler.startNonterminal('ContextChoice', this.position);
    }
    const __ok = this._parseContextChoiceBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('ContextChoice', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('ContextChoice', this.position);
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

  _parseContextChoiceBody() {
    if (!this.parseContextExpression()) { return false; }
    // Group *
    while (true) {
      const _loopStart = this.position;
      const _loopMark = this.markEventState();
      let _ok_1 = true;
    if (!this.consume('TOKEN__7C_')) { _ok_1 = false; }
      if (_ok_1) {
    if (!this.parseContextExpression()) { _ok_1 = false; }
      }
      if (!_ok_1) {
        this.position = _loopStart;
        this.restoreEventState(_loopMark);
        break;
      }
      if (this.position === _loopStart) break;
    }

    return true;
  }
  parseLexicalChoice() {
    const __memoStart = this.position;
    const __memoKey = 'LexicalChoice@' + __memoStart;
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
      this.eventHandler.startNonterminal('LexicalChoice', this.position);
    }
    const __ok = this._parseLexicalChoiceBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('LexicalChoice', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('LexicalChoice', this.position);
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

  _parseLexicalChoiceBody() {
    if (!this.parseLexicalSequence()) { return false; }
    // Group *
    while (true) {
      const _loopStart = this.position;
      const _loopMark = this.markEventState();
      let _ok_1 = true;
    if (!this.consume('TOKEN__7C_')) { _ok_1 = false; }
      if (_ok_1) {
    if (!this.parseLexicalSequence()) { _ok_1 = false; }
      }
      if (!_ok_1) {
        this.position = _loopStart;
        this.restoreEventState(_loopMark);
        break;
      }
      if (this.position === _loopStart) break;
    }

    return true;
  }
  parseContextExpression() {
    const __memoStart = this.position;
    const __memoKey = 'ContextExpression@' + __memoStart;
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
      this.eventHandler.startNonterminal('ContextExpression', this.position);
    }
    const __ok = this._parseContextExpressionBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('ContextExpression', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('ContextExpression', this.position);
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

  _parseContextExpressionBody() {
    if (!this.parseLexicalSequence()) { return false; }
    // Group ?
    {
      const _optStart = this.position;
      const _optMark = this.markEventState();
      let _ok_1 = true;
    if (!this.consume('TOKEN__26_')) { _ok_1 = false; }
      if (_ok_1) {
    if (!this.parseLexicalItem()) { _ok_1 = false; }
      }
      if (!_ok_1) {
        this.position = _optStart;
        this.restoreEventState(_optMark);
      }
    }

    return true;
  }
  parseLexicalSequence() {
    const __memoStart = this.position;
    const __memoKey = 'LexicalSequence@' + __memoStart;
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
      this.eventHandler.startNonterminal('LexicalSequence', this.position);
    }
    const __ok = this._parseLexicalSequenceBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('LexicalSequence', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('LexicalSequence', this.position);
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

  _parseLexicalSequenceBody() {
    const _ruleStart = this.position;
    let _matched = false;
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_1 = true;
    if (!this.parseLexicalItem()) { _ok_1 = false; }
      if (_ok_1) {
    // Group
    {
      let _matchedAlt = false;
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_2 = true;
    if (!this.consume('TOKEN__2D_')) { _ok_2 = false; }
      if (_ok_2) {
    if (!this.parseLexicalItem()) { _ok_2 = false; }
      }
        if (_ok_2) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_3 = true;
    while (true) {
      const savePos = this.position;
      const saveMark = this.markEventState();
      if (!this.parseLexicalItem()) {
        this.position = savePos;
        this.restoreEventState(saveMark);
        break;
      }
        // Stop at statement boundaries so next headers/operators are not absorbed.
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
      if (this.position === savePos) break;
    }
        if (_ok_3) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) { _ok_1 = false; }
    }
      }
      if (_ok_1) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_4 = true;
      if (_ok_4) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      return false;
    }

    return true;
  }
  parseLexicalItem() {
    const __memoStart = this.position;
    const __memoKey = 'LexicalItem@' + __memoStart;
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
      this.eventHandler.startNonterminal('LexicalItem', this.position);
    }
    const __ok = this._parseLexicalItemBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('LexicalItem', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('LexicalItem', this.position);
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

  _parseLexicalItemBody() {
    if (!this.parseLexicalPrimary()) { return false; }
    // Group ?
    {
      const _optStart = this.position;
      const _optMark = this.markEventState();
      let _ok_1 = true;
      let _matchedAlt = false;
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_2 = true;
    if (!this.consume('TOKEN__3F_')) { _ok_2 = false; }
        if (_ok_2) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_3 = true;
    if (!this.consume('TOKEN__2A_')) { _ok_3 = false; }
        if (_ok_3) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_4 = true;
    if (!this.consume('TOKEN__2B_')) { _ok_4 = false; }
        if (_ok_4) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) { _ok_1 = false; }
      if (!_ok_1) {
        this.position = _optStart;
        this.restoreEventState(_optMark);
      }
    }

    return true;
  }
  parseLexicalPrimary() {
    const __memoStart = this.position;
    const __memoKey = 'LexicalPrimary@' + __memoStart;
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
      this.eventHandler.startNonterminal('LexicalPrimary', this.position);
    }
    const __ok = this._parseLexicalPrimaryBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('LexicalPrimary', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('LexicalPrimary', this.position);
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

  _parseLexicalPrimaryBody() {
    const _ruleStart = this.position;
    let _matched = false;
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_1 = true;
    // Group
    {
      let _matchedAlt = false;
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_2 = true;
    if (!this.consume('Name')) { _ok_2 = false; }
        if (_ok_2) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_3 = true;
    if (!this.consume('TOKEN__2E_')) { _ok_3 = false; }
        if (_ok_3) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) { _ok_1 = false; }
    }
      if (_ok_1) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_4 = true;
    if (!this.consume('StringLiteral')) { _ok_4 = false; }
      if (_ok_4) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_5 = true;
    if (!this.consume('TOKEN__28_')) { _ok_5 = false; }
      if (_ok_5) {
    if (!this.parseLexicalChoice()) { _ok_5 = false; }
      }
      if (_ok_5) {
    if (!this.consume('TOKEN__29_')) { _ok_5 = false; }
      }
      if (_ok_5) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_6 = true;
    if (!this.consume('TOKEN__24_')) { _ok_6 = false; }
      if (_ok_6) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_7 = true;
    if (!this.consume('CharCode')) { _ok_7 = false; }
      if (_ok_7) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_8 = true;
    if (!this.parseCharClass()) { _ok_8 = false; }
      if (_ok_8) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      return false;
    }

    return true;
  }
  parseNameOrString() {
    const __memoStart = this.position;
    const __memoKey = 'NameOrString@' + __memoStart;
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
      this.eventHandler.startNonterminal('NameOrString', this.position);
    }
    const __ok = this._parseNameOrStringBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('NameOrString', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('NameOrString', this.position);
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

  _parseNameOrStringBody() {
    const _ruleStart = this.position;
    let _matched = false;
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_1 = true;
    if (!this.consume('Name')) { _ok_1 = false; }
      if (_ok_1) {
    // Optional: try parsing Context
    {
      const savePos = this.position;
      const saveMark = this.markEventState();
      if (!this.parseContext()) {
        this.position = savePos;
        this.restoreEventState(saveMark);
      }
    }
      }
      if (_ok_1) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_2 = true;
    if (!this.consume('StringLiteral')) { _ok_2 = false; }
      if (_ok_2) {
    // Optional: try parsing Context
    {
      const savePos = this.position;
      const saveMark = this.markEventState();
      if (!this.parseContext()) {
        this.position = savePos;
        this.restoreEventState(saveMark);
      }
    }
      }
      if (_ok_2) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      return false;
    }

    return true;
  }
  parseContext() {
    const __memoStart = this.position;
    const __memoKey = 'Context@' + __memoStart;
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
      this.eventHandler.startNonterminal('Context', this.position);
    }
    const __ok = this._parseContextBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('Context', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('Context', this.position);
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

  _parseContextBody() {
    if (!this.consume('CaretName')) { return false; }

    return true;
  }
  parseCharClass() {
    const __memoStart = this.position;
    const __memoKey = 'CharClass@' + __memoStart;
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
      this.eventHandler.startNonterminal('CharClass', this.position);
    }
    const __ok = this._parseCharClassBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('CharClass', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('CharClass', this.position);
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

  _parseCharClassBody() {
    // Group
    {
      let _matchedAlt = false;
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_1 = true;
    if (!this.consume('TOKEN__5B_')) { _ok_1 = false; }
        if (_ok_1) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_2 = true;
    if (!this.consume('TOKEN__5B__5E_')) { _ok_2 = false; }
        if (_ok_2) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) { return false; }
    }
    // Group +
    {
      let _count = 0;
      while (true) {
        const _loopStart = this.position;
        const _loopMark = this.markEventState();
        let _ok_3 = true;
      let _matchedAlt = false;
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_4 = true;
    if (!this.consume('Char')) { _ok_4 = false; }
        if (_ok_4) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_5 = true;
    if (!this.consume('CharCode')) { _ok_5 = false; }
        if (_ok_5) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_6 = true;
    if (!this.consume('CharRange')) { _ok_6 = false; }
        if (_ok_6) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_7 = true;
    if (!this.consume('CharCodeRange')) { _ok_7 = false; }
        if (_ok_7) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) { _ok_3 = false; }
        if (!_ok_3) {
          this.position = _loopStart;
          this.restoreEventState(_loopMark);
          break;
        }
        if (this.position === _loopStart) break;
        _count++;
      }
      if (_count === 0) { return false; }
    }
    if (!this.consume('TOKEN__5D_')) { return false; }

    return true;
  }
  parseOption() {
    const __memoStart = this.position;
    const __memoKey = 'Option@' + __memoStart;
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
      this.eventHandler.startNonterminal('Option', this.position);
    }
    const __ok = this._parseOptionBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('Option', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('Option', this.position);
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

  _parseOptionBody() {
    if (!this.consume('TOKEN__2F__2A_')) { return false; }
    while (this.match('Space')) { /* zero or more */ }
    if (!this.consume('TOKEN_ws')) { return false; }
    if (!this.consume('TOKEN__3A_')) { return false; }
    while (this.match('Space')) { /* zero or more */ }
    // Group
    {
      let _matchedAlt = false;
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_1 = true;
    if (!this.consume('TOKEN_explicit')) { _ok_1 = false; }
        if (_ok_1) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_2 = true;
    if (!this.consume('TOKEN_definition')) { _ok_2 = false; }
        if (_ok_2) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) { return false; }
    }
    while (this.match('Space')) { /* zero or more */ }
    if (!this.consume('TOKEN__2A__2F_')) { return false; }

    return true;
  }
  parsePreference() {
    const __memoStart = this.position;
    const __memoKey = 'Preference@' + __memoStart;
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
      this.eventHandler.startNonterminal('Preference', this.position);
    }
    const __ok = this._parsePreferenceBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('Preference', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('Preference', this.position);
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

  _parsePreferenceBody() {
    if (!this.parseNameOrString()) { return false; }
    // Group
    {
      let _matchedAlt = false;
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_1 = true;
    if (!this.consume('TOKEN__3E__3E_')) { _ok_1 = false; }
      if (_ok_1) {
    {
      let count = 0;
      while (true) {
        const savePos = this.position;
        const saveMark = this.markEventState();
        if (!this.parseNameOrString()) {
          this.position = savePos;
          this.restoreEventState(saveMark);
          break;
        }
        // Stop at statement boundaries so next headers/operators are not absorbed.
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
        if (this.position === savePos) break;
        count++;
      }
      if (count === 0) {
        _ok_1 = false;
      }
    }
      }
        if (_ok_1) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_2 = true;
    if (!this.consume('TOKEN__3C__3C_')) { _ok_2 = false; }
      if (_ok_2) {
    {
      let count = 0;
      while (true) {
        const savePos = this.position;
        const saveMark = this.markEventState();
        if (!this.parseNameOrString()) {
          this.position = savePos;
          this.restoreEventState(saveMark);
          break;
        }
        // Stop at statement boundaries so next headers/operators are not absorbed.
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
        if (this.position === savePos) break;
        count++;
      }
      if (count === 0) {
        _ok_2 = false;
      }
    }
      }
        if (_ok_2) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) { return false; }
    }

    return true;
  }
  parseDelimiter() {
    const __memoStart = this.position;
    const __memoKey = 'Delimiter@' + __memoStart;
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
      this.eventHandler.startNonterminal('Delimiter', this.position);
    }
    const __ok = this._parseDelimiterBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('Delimiter', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('Delimiter', this.position);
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

  _parseDelimiterBody() {
    if (!this.consume('Name')) { return false; }
    if (!this.consume('TOKEN__5C__5C_')) { return false; }
    {
      let count = 0;
      while (true) {
        const savePos = this.position;
        const saveMark = this.markEventState();
        if (!this.parseNameOrString()) {
          this.position = savePos;
          this.restoreEventState(saveMark);
          break;
        }
        // Stop at statement boundaries so next headers/operators are not absorbed.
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
        if (this.position === savePos) break;
        count++;
      }
      if (count === 0) {
        return false;
      }
    }

    return true;
  }
  parseEquivalence() {
    const __memoStart = this.position;
    const __memoKey = 'Equivalence@' + __memoStart;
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
      this.eventHandler.startNonterminal('Equivalence', this.position);
    }
    const __ok = this._parseEquivalenceBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('Equivalence', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('Equivalence', this.position);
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

  _parseEquivalenceBody() {
    if (!this.consume('EquivalenceLookAhead')) { return false; }
    if (!this.parseEquivalenceCharRange()) { return false; }
    if (!this.consume('TOKEN__3D__3D_')) { return false; }
    if (!this.parseEquivalenceCharRange()) { return false; }

    return true;
  }
  parseEquivalenceCharRange() {
    const __memoStart = this.position;
    const __memoKey = 'EquivalenceCharRange@' + __memoStart;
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
      this.eventHandler.startNonterminal('EquivalenceCharRange', this.position);
    }
    const __ok = this._parseEquivalenceCharRangeBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('EquivalenceCharRange', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('EquivalenceCharRange', this.position);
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

  _parseEquivalenceCharRangeBody() {
    const _ruleStart = this.position;
    let _matched = false;
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_1 = true;
    if (!this.consume('StringLiteral')) { _ok_1 = false; }
      if (_ok_1) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      const _ruleMark = this.markEventState();
      let _ok_2 = true;
    if (!this.consume('TOKEN__5B_')) { _ok_2 = false; }
      if (_ok_2) {
    // Group
    {
      let _matchedAlt = false;
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_3 = true;
    if (!this.consume('Char')) { _ok_3 = false; }
        if (_ok_3) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_4 = true;
    if (!this.consume('CharCode')) { _ok_4 = false; }
        if (_ok_4) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_5 = true;
    if (!this.consume('CharRange')) { _ok_5 = false; }
        if (_ok_5) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) {
        const _altStart = this.position;
        const _altMark = this.markEventState();
        let _ok_6 = true;
    if (!this.consume('CharCodeRange')) { _ok_6 = false; }
        if (_ok_6) {
          _matchedAlt = true;
        } else {
          this.position = _altStart;
          this.restoreEventState(_altMark);
        }
      }
      if (!_matchedAlt) { _ok_2 = false; }
    }
      }
      if (_ok_2) {
    if (!this.consume('TOKEN__5D_')) { _ok_2 = false; }
      }
      if (_ok_2) {
        _matched = true;
      } else {
        this.position = _ruleStart;
        this.restoreEventState(_ruleMark);
      }
    }
    if (!_matched) {
      return false;
    }

    return true;
  }
  parseEncore() {
    const __memoStart = this.position;
    const __memoKey = 'Encore@' + __memoStart;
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
      this.eventHandler.startNonterminal('Encore', this.position);
    }
    const __ok = this._parseEncoreBody();
    if (!__ok) {
      if (this.failureMemo.size > 200000) {
        this.failureMemo.clear();
      }
      this.failureMemo.add(__memoKey);
    }
    if (this.eventHandler) {
      if (__ok && typeof this.eventHandler.endNonterminal === 'function') {
        this.eventHandler.endNonterminal('Encore', this.position);
      }
      if (!__ok && typeof this.eventHandler.abortNonterminal === 'function') {
        this.eventHandler.abortNonterminal('Encore', this.position);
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

  _parseEncoreBody() {
    if (!this.consume('TOKEN__3C__3F_ENCORE_3F__3E_')) { return false; }
    while (true) {
      const savePos = this.position;
      const saveMark = this.markEventState();
      if (!this.parseProcessingInstruction()) {
        this.position = savePos;
        this.restoreEventState(saveMark);
        break;
      }
      if (this.position === savePos) break;
    }

    return true;
  }
}

module.exports = Parser;