#!/usr/bin/env node
/**
 * 横向溢出检查：确保小程序样式不会超出 750rpx 屏宽。
 * 规则来源：AGENTS.md「布局约束」章节。
 * 用法：npm run lint:layout
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const SCREEN_RPX = 750;
const SCREEN_PX_375PT = 375;
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'miniprogram_npm']);

const errors = [];
const warnings = [];

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      walk(full);
    } else if (entry.endsWith('.wxss')) {
      checkWxss(full);
    }
  }
}

/** 把 wxss 拆成 { selector, body, line } 规则块 */
function parseRules(text) {
  const rules = [];
  const pattern = /([^{}]+)\{([^{}]*)\}/g;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    const selector = match[1].trim().replace(/\s+/g, ' ');
    const body = match[2];
    const offset = match.index + (match[1].length - match[1].trimStart().length);
    const line = text.slice(0, offset).split('\n').length;
    rules.push({ selector, body, line });
  }
  return rules;
}

function checkWxss(file) {
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  const text = readFileSync(file, 'utf8');
  const rawLines = text.split('\n');
  /** 同一行写 /* layout-ok: 理由 *\/ 可豁免该规则块 */
  const suppressed = (line) => (rawLines[line - 1] ?? '').includes('layout-ok');

  text.split('\n').forEach((lineText, index) => {
    const line = index + 1;
    if (/overflow-x\s*:\s*(scroll|auto)/.test(lineText)) {
      errors.push({
        rel,
        line,
        rule: '横向滚动必须用 <scroll-view scroll-x>',
        detail: `CSS 里写了 ${lineText.trim()}`,
      });
    }
  });

  for (const rule of parseRules(text)) {
    const body = rule.body.replace(/\s+/g, ' ');
    const where = `${rel}:${rule.line} (${rule.selector})`;
    if (suppressed(rule.line)) continue;

    for (const decl of rule.body.split(';')) {
      const clean = decl.replace(/\s+/g, ' ').trim();
      if (!clean) continue;
      const [rawProp, rawValue] = clean.split(':');
      if (!rawValue) continue;
      const prop = rawProp.trim();
      const value = rawValue.trim();

      if (['width', 'min-width', 'flex-basis'].includes(prop)) {
        const rpx = value.match(/^([\d.]+)rpx$/);
        if (rpx && Number(rpx[1]) > SCREEN_RPX) {
          errors.push({
            rel,
            line: rule.line,
            rule: '固定宽度不得超过一屏 750rpx',
            detail: `${where} 写了 ${prop}: ${value}`,
          });
        }
        const px = value.match(/^([\d.]+)px$/);
        if (px && Number(px[1]) > SCREEN_PX_375PT) {
          errors.push({
            rel,
            line: rule.line,
            rule: '固定像素宽度不得超过 375px',
            detail: `${where} 写了 ${prop}: ${value}`,
          });
        }
      }

      if (['margin-left', 'margin-right', 'left', 'right'].includes(prop) && /^-\d/.test(value)) {
        const entry = {
          rel,
          line: rule.line,
          rule: '禁止水平负偏移，会撑出屏外',
          detail: `${where} 写了 ${prop}: ${value}`,
        };
        if (body.includes('position: fixed')) {
          warnings.push(entry);
        } else {
          errors.push(entry);
        }
      }

      if (prop === 'grid-template-columns') {
        const repeat = value.match(/repeat\(\s*(\d+)\s*,\s*([\d.]+)rpx\s*\)/);
        if (repeat && Number(repeat[1]) * Number(repeat[2]) > SCREEN_RPX) {
          errors.push({
            rel,
            line: rule.line,
            rule: '网格列宽总和不得超过 750rpx',
            detail: `${where} 写了 ${prop}: ${value}（合计 ${Number(repeat[1]) * Number(repeat[2])}rpx）`,
          });
        }
      }

      if (prop === 'white-space' && value === 'nowrap' && !body.includes('text-overflow') && !body.includes('overflow: hidden')) {
        warnings.push({
          rel,
          line: rule.line,
          rule: 'nowrap 需配合省略号或 scroll-view 父级',
          detail: `${where} 未设置 overflow: hidden + text-overflow: ellipsis，请确认父级是横向 scroll-view`,
        });
      }
    }
  }
}

walk(ROOT);

const label = (item) => `  ${item.rel}:${item.line}  ${item.rule}\n      ${item.detail}`;

if (warnings.length > 0) {
  console.log(`⚠️  ${warnings.length} 处需要人工确认：`);
  console.log(warnings.map(label).join('\n'));
  console.log('');
}

if (errors.length > 0) {
  console.log(`❌ ${errors.length} 处会破坏布局：`);
  console.log(errors.map(label).join('\n'));
  console.log('');
  console.log('修复参考：AGENTS.md「布局约束」章节。');
  process.exit(1);
}

console.log(`✅ 横向溢出检查通过（0 错误，${warnings.length} 个提示）`);
