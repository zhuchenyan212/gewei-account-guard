#!/usr/bin/env node
// gewei-account-guard MCP server: stdio JSON-RPC, Node stdlib only.
// Serves the skill's rules and templates as MCP tools and resources.

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';

const SERVER_NAME = 'gewei-account-guard-mcp';
const SERVER_VERSION = '1.0.0';
const DEFAULT_PROTOCOL = '2024-11-05';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL_DIR = process.env.GEWEI_SKILL_DIR
  ? resolve(process.env.GEWEI_SKILL_DIR)
  : join(REPO_ROOT, 'skills', 'gewei-account-guard');

const FILES = {
  skill: ['SKILL.md', 'text/markdown', '技能说明与完整工作流'],
  risk_rules: ['references/risk-rules.md', 'text/markdown', '风险评分规则与红黄绿动作'],
  ban_triage: ['references/ban-triage.md', 'text/markdown', '封禁/限制类型判断'],
  appeal_checklist: ['references/appeal-checklist.md', 'text/markdown', '申诉材料清单与陈述模板'],
  recovery_sop: ['references/recovery-sop.md', 'text/markdown', '7 天恢复 SOP'],
  intake_form: ['assets/intake-form.md', 'text/markdown', '账号体检问诊表'],
  report_template: ['assets/report-template.md', 'text/markdown', '风险体检报告模板'],
  incident_review: ['assets/incident-review.md', 'text/markdown', '事件复盘模板'],
  health_check_csv: ['assets/account-health-check.csv', 'text/csv', '账号健康巡检台账'],
};

function readText(key) {
  const [rel] = FILES[key];
  return readFileSync(join(SKILL_DIR, rel), 'utf8');
}

function splitSections(text) {
  const sections = [];
  let title = '';
  let buf = [];
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('## ') && !line.startsWith('### ')) {
      if (title || buf.length) sections.push([title, buf.join('\n').trim()]);
      title = line.slice(3).trim();
      buf = [];
    } else {
      buf.push(line);
    }
  }
  if (title || buf.length) sections.push([title, buf.join('\n').trim()]);
  return sections.filter(([, body]) => body);
}

function tokens(query) {
  const q = query.trim().toLowerCase().replace(/[–—]/g, '-');
  const out = new Set(q.match(/[a-z0-9_-]{2,}/g) || []);
  const cjk = q.replace(/[^\u4e00-\u9fff]/g, '');
  for (let i = 0; i < cjk.length - 1; i += 1) out.add(cjk.slice(i, i + 2));
  return [...out];
}

function score(text, toks) {
  const low = text.toLowerCase().replace(/[–—]/g, '-');
  let s = 0;
  for (const t of toks) {
    let idx = 0;
    while ((idx = low.indexOf(t, idx)) !== -1) {
      s += 1;
      idx += t.length;
    }
  }
  return s;
}

function matchSections(docText, query, limit = 3) {
  const toks = tokens(query);
  if (!toks.length) return [];
  return splitSections(docText)
    .map(([title, body]) => [score(body, toks) + 3 * score(title, toks), title, body])
    .filter(([s]) => s >= 1)
    .sort((a, b) => b[0] - a[0])
    .slice(0, limit);
}

function searchKnowledge(query, limit = 3) {
  const toks = tokens(query);
  if (!toks.length) return [];
  const hits = [];
  for (const key of Object.keys(FILES)) {
    let text;
    try {
      text = readText(key);
    } catch {
      continue;
    }
    for (const [title, body] of splitSections(text)) {
      const s = score(body, toks) + 3 * score(title, toks);
      if (s > 0) hits.push([s, key, FILES[key][0], title, body]);
    }
  }
  return hits.sort((a, b) => b[0] - a[0]).slice(0, limit);
}

function fmtSections(rel, matches) {
  const parts = matches.map(([, title, body]) => `## ${title}\n\n${body}`);
  return `来源: ${rel}\n\n${parts.join('\n\n---\n\n')}`;
}

const toolResult = (text) => ({ content: [{ type: 'text', text }] });

const TOOLS = [
  {
    name: 'get_intake_questions',
    description:
      '获取个微账号体检的问诊清单：最少必要信息（5 项关键问题）与完整问诊表，用于向用户收集账号情况。',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_risk_rules',
    description:
      '获取风险评分规则：评分因子、绿/黄/红风险等级与对应动作、证据规则与常见误判，用于对账号做启发式风险分级（非平台官方结论）。',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'triage_ban_type',
    description:
      '根据用户描述的提示文本或症状（如「限制登录」「辅助验证失败」「加好友受限」「群发被限制」），从封禁/限制类型判断手册中检索最相关的类型、自助处理与官方申诉路径。',
    inputSchema: {
      type: 'object',
      properties: {
        symptoms: {
          type: 'string',
          description: '用户看到的提示原文或症状描述（简体中文，可含关键词）',
          maxLength: 2000,
        },
      },
      required: ['symptoms'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_appeal_checklist',
    description:
      '获取申诉材料清单与申诉陈述模板；可按场景检索（如「限制登录」「功能限制」「临时封禁」「永久封禁」「辅助验证」）。',
    inputSchema: {
      type: 'object',
      properties: {
        scenario: { type: 'string', description: '可选：申诉场景关键词；留空返回完整清单', maxLength: 200 },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_recovery_sop',
    description:
      '获取 7 天恢复 SOP（Day 0 止损到 Day 6–7 复盘）；可按天检索（如 Day 0、Day 2–3、复盘、观察指标），留空返回完整 SOP。',
    inputSchema: {
      type: 'object',
      properties: {
        day: {
          type: 'string',
          description: "可选：天数或关键环节，如 'Day 0'、'4'、'复盘'、'观察指标'",
          maxLength: 50,
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_report_template',
    description: '获取账号风险体检报告模板（风险等级、证据、整改动作、7 天观察指标与边界声明）。',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_incident_review_template',
    description: '获取封号/限制事件复盘模板（原因假设、证据、改进项、负责人）。',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_weekly_health_checklist',
    description: '获取账号健康每周巡检台账（CSV：检查项、权重、当前值、建议值、是否通过、备注）。',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'search_knowledge',
    description:
      '在整套个微账号体检知识库（风险规则、封禁判断、申诉清单、恢复 SOP、模板）中按关键词检索，返回最相关段落。适合「辅助验证一直失败怎么办」这类快速问答。',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '检索关键词或问题（简体中文）', maxLength: 500 },
        limit: { type: 'integer', description: '返回段落数，默认 3，最大 5', minimum: 1, maximum: 5 },
      },
      required: ['query'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

function callTool(name, args) {
  switch (name) {
    case 'get_intake_questions':
      return toolResult(readText('intake_form'));
    case 'get_risk_rules':
      return toolResult(readText('risk_rules'));
    case 'get_report_template':
      return toolResult(readText('report_template'));
    case 'get_incident_review_template':
      return toolResult(readText('incident_review'));
    case 'get_weekly_health_checklist':
      return toolResult(readText('health_check_csv'));
    case 'triage_ban_type': {
      const symptoms = String(args.symptoms || '').trim();
      if (!symptoms) throw new Error('symptoms 不能为空');
      const doc = readText('ban_triage');
      const matches = matchSections(doc, symptoms, 4);
      if (!matches.length) return toolResult(`未匹配到具体类型。请阅读完整判断手册：\n\n${doc}`);
      return toolResult(`${fmtSections(FILES.ban_triage[0], matches)}\n\n---\n\n完整手册:\n${doc}`);
    }
    case 'get_appeal_checklist': {
      const scenario = String(args.scenario || '').trim();
      const doc = readText('appeal_checklist');
      if (!scenario) return toolResult(doc);
      const matches = matchSections(doc, scenario, 3);
      if (!matches.length) return toolResult(doc);
      return toolResult(`${fmtSections(FILES.appeal_checklist[0], matches)}\n\n---\n\n完整清单:\n${doc}`);
    }
    case 'get_recovery_sop': {
      const day = String(args.day || '').trim();
      const doc = readText('recovery_sop');
      if (!day) return toolResult(doc);
      const digit = day.match(/\d+/);
      if (digit) {
        const byDay = splitSections(doc)
          .filter(([title]) => title.includes(digit[0]))
          .map(([title, body]) => [0, title, body]);
        if (byDay.length) {
          return toolResult(`${fmtSections(FILES.recovery_sop[0], byDay)}\n\n---\n\n完整 SOP:\n${doc}`);
        }
      }
      const matches = matchSections(doc, day, 3);
      if (!matches.length) return toolResult(doc);
      return toolResult(`${fmtSections(FILES.recovery_sop[0], matches)}\n\n---\n\n完整 SOP:\n${doc}`);
    }
    case 'search_knowledge': {
      const query = String(args.query || '').trim();
      if (!query) throw new Error('query 不能为空');
      let limit = Number(args.limit) || 3;
      if (!Number.isInteger(limit) || limit < 1 || limit > 5) limit = 3;
      const hits = searchKnowledge(query, limit);
      if (!hits.length) {
        return toolResult(
          '知识库中未找到相关段落。可尝试更具体的关键词，如「辅助验证」「加好友受限」「临时封禁」「申诉材料」。',
        );
      }
      const parts = hits.map(([s, , rel, title, body]) => {
        const snippet = body.length <= 1500 ? body : `${body.slice(0, 1500)}…`;
        return `### ${title}\n来源: ${rel}（相关度 ${s}）\n\n${snippet}`;
      });
      return toolResult(parts.join('\n\n---\n\n'));
    }
    default:
      throw new Error(`未知工具: ${name}`);
  }
}

function listResources() {
  return Object.entries(FILES).map(([key, [rel, mime, desc]]) => ({
    uri: `gewei://${key}`,
    name: key,
    title: desc,
    mimeType: mime,
    description: `${desc}（${rel}）`,
  }));
}

function readResource(uri) {
  const key = uri.startsWith('gewei://') ? uri.slice('gewei://'.length) : '';
  if (!FILES[key]) throw new Error(`未知资源: ${uri}`);
  const [rel, mime] = FILES[key];
  return { contents: [{ uri, mimeType: mime, text: readText(key) }] };
}

function handleRequest(req) {
  const method = req.method || '';
  const params = req.params || {};

  if (method === 'initialize') {
    return {
      protocolVersion: params.protocolVersion || DEFAULT_PROTOCOL,
      capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
      serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
      instructions:
        '个微账号体检与封号自救知识库。先收集最少必要信息，再按风险规则定级、按封禁手册判断类型，最后输出报告、申诉清单、7 天 SOP 与复盘模板。不代申诉、不承诺解封。',
    };
  }
  if (method === 'ping') return {};
  if (method === 'tools/list') return { tools: TOOLS };
  if (method === 'tools/call') {
    const name = params.name || '';
    const args = params.arguments || {};
    if (typeof args !== 'object' || args === null) throw new Error('arguments 必须是对象');
    try {
      return callTool(name, args);
    } catch (err) {
      return { content: [{ type: 'text', text: `调用失败: ${err.message}` }], isError: true };
    }
  }
  if (method === 'resources/list') return { resources: listResources() };
  if (method === 'resources/read') return readResource(params.uri || '');
  if (method === 'prompts/list') return { prompts: [] };
  const err = new Error(`方法不存在: ${method}`);
  err.code = -32601;
  throw err;
}

function writeMsg(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    writeMsg({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
    return;
  }
  if (!req || typeof req !== 'object' || !('method' in req) || !('id' in req)) return;
  try {
    writeMsg({ jsonrpc: '2.0', id: req.id, result: handleRequest(req) });
  } catch (err) {
    const code = err.code === -32601 ? -32601 : -32603;
    writeMsg({ jsonrpc: '2.0', id: req.id, error: { code, message: String(err.message || err) } });
  }
});
