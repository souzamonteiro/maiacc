#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '..');
const REX_JS = path.join(PROJECT_ROOT, 'parser-generator', 'REx.js');
const PARSER_GENERATOR_JS = path.join(PROJECT_ROOT, 'parser-generator', 'parser-generator.js');

function showUsage() {
  console.log(`Usage: ${path.basename(process.argv[1] || 'tREx.js')} [options] <grammar-file> [output-parser-file]

Options:
  --ebnf                 Treat <grammar-file> as EBNF and convert it to XML first
  --xml                  Treat <grammar-file> as XML grammar (default)
  --to-xml <xml-file>    XML output path when using --ebnf
  --only-xml             Convert EBNF to XML only, do not generate parser
  --language <name>      Parser output language: javascript (default) or cpp98
  -h, --help             Show this help message`);
}

function main() {
  if (!fs.existsSync(REX_JS) || !fs.existsSync(PARSER_GENERATOR_JS)) {
    console.error(`Required parser generator files were not found relative to '${SCRIPT_DIR}'.`);
    process.exit(1);
  }

  const args = process.argv.slice(2);
  let inputFormat = 'xml';
  let formatExplicit = false;
  let onlyXml = false;
  let xmlOutputFile = '';
  let language = 'javascript';
  const positional = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--ebnf') {
      inputFormat = 'ebnf';
      formatExplicit = true;
    } else if (arg === '--xml') {
      inputFormat = 'xml';
      formatExplicit = true;
    } else if (arg === '--only-xml') {
      onlyXml = true;
    } else if (arg === '--language') {
      if (i + 1 >= args.length || !args[i + 1]) {
        console.error('Missing value for --language.');
        showUsage();
        process.exit(1);
      }
      language = args[++i];
      if (language !== 'javascript' && language !== 'cpp98') {
        console.error(`Unsupported parser output language: '${language}'.`);
        process.exit(1);
      }
    } else if (arg === '--to-xml') {
      if (i + 1 >= args.length || !args[i + 1]) {
        console.error('Missing value for --to-xml.');
        showUsage();
        process.exit(1);
      }
      xmlOutputFile = args[++i];
    } else if (arg === '-h' || arg === '--help') {
      showUsage();
      process.exit(0);
    } else if (arg === '--') {
      positional.push(...args.slice(i + 1));
      break;
    } else if (arg.startsWith('-')) {
      console.error(`Unknown option: ${arg}`);
      showUsage();
      process.exit(1);
    } else {
      positional.push(arg);
    }
  }

  if (positional.length < 1) {
    showUsage();
    process.exit(1);
  }

  const grammarFile = positional[0];
  const outputFile = positional[1] || (language === 'cpp98' ? 'parser.cpp' : 'parser.js');

  if (!formatExplicit && /\.(ebnf)$/i.test(grammarFile)) {
    inputFormat = 'ebnf';
  }

  if (!fs.existsSync(grammarFile) || !fs.statSync(grammarFile).isFile()) {
    console.error(`Grammar file '${grammarFile}' not found.`);
    process.exit(1);
  }

  if (onlyXml && inputFormat !== 'ebnf') {
    console.error('The --only-xml option requires --ebnf.');
    process.exit(1);
  }
  if (xmlOutputFile && inputFormat !== 'ebnf') {
    console.error('The --to-xml option requires --ebnf.');
    process.exit(1);
  }

  let grammarXmlFile = grammarFile;
  if (inputFormat === 'ebnf') {
    if (!xmlOutputFile) {
      const parsed = path.parse(grammarFile);
      xmlOutputFile = path.join(parsed.dir, `${parsed.name}.xml`);
    }

    console.log(`Converting EBNF to XML: '${grammarFile}' -> '${xmlOutputFile}'`);
    try {
      const xmlContent = execFileSync(process.execPath, [REX_JS, grammarFile], {
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024
      });
      fs.writeFileSync(xmlOutputFile, xmlContent, 'utf8');
    } catch {
      try {
        fs.rmSync(xmlOutputFile, { force: true });
      } catch {
        // ignore
      }
      console.error('Failed to convert EBNF to XML.');
      process.exit(1);
    }

    if (onlyXml) {
      console.log(`XML file created: '${xmlOutputFile}'`);
      process.exit(0);
    }
    grammarXmlFile = xmlOutputFile;
  }

  console.log(`Generating parser: '${grammarXmlFile}' -> '${outputFile}'`);
  execFileSync(
    process.execPath,
    [PARSER_GENERATOR_JS, '--language', language, grammarXmlFile, outputFile],
    { stdio: 'inherit' }
  );
}

main();
