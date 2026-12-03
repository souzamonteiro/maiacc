#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SCRIPT_DIR = __dirname;

function showUsage() {
  console.log(`Usage: node build.js [options] [input-ebnf-file]

Options:
  --no-promote    Generate and validate parser, but do not overwrite rex-parser.js
  -h, --help      Show this help message`);
}

function main() {
  let noPromote = false;
  let inputEbnf = '';
  const args = process.argv.slice(2);

  for (const arg of args) {
    if (arg === '--no-promote') {
      noPromote = true;
    } else if (arg === '-h' || arg === '--help') {
      showUsage();
      process.exit(0);
    } else if (arg.startsWith('-')) {
      console.error(`Unknown option: ${arg}`);
      showUsage();
      process.exit(1);
    } else if (inputEbnf) {
      console.error(`Unexpected extra argument: ${arg}`);
      showUsage();
      process.exit(1);
    } else {
      inputEbnf = arg;
    }
  }

  if (!inputEbnf) {
    inputEbnf = path.resolve(SCRIPT_DIR, '..', 'grammar', 'REx.ebnf');
  }
  const outputXml = path.join(SCRIPT_DIR, 'rex-grammar-selfhost.xml');
  const outputParserTmp = path.join(SCRIPT_DIR, `rex-parser-candidate.${process.pid}.js`);
  const outputParserSafe = path.join(SCRIPT_DIR, 'rex-parser-next.js');
  const outputParserFinal = path.join(SCRIPT_DIR, 'rex-parser.js');

  if (!fs.existsSync(inputEbnf)) {
    console.error(`Input EBNF file not found: ${inputEbnf}`);
    process.exit(1);
  }

  try {
    console.log('[1/4] Generating XML from EBNF (self-hosted REx)...');
    const xmlOut = execFileSync(process.execPath, [path.join(SCRIPT_DIR, 'REx.js'), inputEbnf], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024
    });
    fs.writeFileSync(outputXml, xmlOut, 'utf8');

    console.log('[2/4] Generating parser from XML...');
    execFileSync(process.execPath, [path.join(SCRIPT_DIR, 'parser-generator.js'), outputXml, outputParserTmp], {
      stdio: 'inherit'
    });

    console.log('[3/4] Validating generated parser...');
    const Parser = require(outputParserTmp);
    const input = fs.readFileSync(inputEbnf, 'utf8');
    new Parser(input).parse();
    console.log('Validation OK: generated parser parsed the input grammar.');

    if (noPromote) {
      console.log('[4/4] No promote mode enabled. Writing candidate parser to rex-parser-next.js');
      fs.copyFileSync(outputParserTmp, outputParserSafe);
    } else {
      console.log('[4/4] Promoting generated parser to rex-parser.js...');
      fs.renameSync(outputParserTmp, outputParserFinal);
    }

    console.log('Build completed successfully.');
    console.log(`Generated XML: ${outputXml}`);
    if (noPromote) {
      console.log(`Generated parser (not promoted): ${outputParserSafe}`);
    } else {
      console.log(`Generated parser: ${outputParserFinal}`);
    }
  } finally {
    try {
      fs.rmSync(outputParserTmp, { force: true });
    } catch {
      // ignore
    }
  }
}

main();
