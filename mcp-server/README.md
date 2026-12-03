# gewei-account-guard MCP Server

面向个人微信号 / 个微运营者的「账号体检 + 封号自救」知识库 MCP Server。把 gewei-account-guard Skill 的规则与模板（风险分级、封禁类型判断、申诉材料清单、7 天恢复 SOP、报告/复盘模板、巡检台账）以 MCP 工具和资源的形式提供给任意 MCP 客户端（Claude Desktop、Cursor、Claude Code、Cline、Windsurf 等）。

- 零依赖：仅用 Node.js 标准库（Node 18+），stdio 传输
- 只读：不采集、不上报、不写文件；不代申诉、不承诺解封
- 数据来源：本仓库 `skills/gewei-account-guard/` 下的 Markdown / CSV 文档

## 运行

```bash
node mcp-server/server.mjs
```

克隆本仓库后，用绝对路径配置到你的 MCP 客户端即可。

## 客户端配置示例

Claude Desktop（`claude_desktop_config.json`）或 Cursor（`.cursor/mcp.json`）：

```json
{
  "mcpServers": {
    "gewei-account-guard": {
      "command": "node",
      "args": ["/ABS/PATH/gewei-account-guard/mcp-server/server.mjs"]
    }
  }
}
```

Claude Code：

```bash
claude mcp add gewei-account-guard -- node /ABS/PATH/gewei-account-guard/mcp-server/server.mjs
```

可选环境变量：`GEWEI_SKILL_DIR` 指定 Skill 数据目录（默认 `../skills/gewei-account-guard`）。

## 工具

| 工具 | 说明 |
| --- | --- |
| `get_intake_questions` | 问诊清单：最少必要信息（5 项）与完整问诊表 |
| `get_risk_rules` | 风险评分规则：评分因子、绿/黄/红等级与动作、证据规则 |
| `triage_ban_type` | 按提示文本/症状检索封禁/限制类型与处理路径 |
| `get_appeal_checklist` | 申诉材料清单与陈述模板（可按场景检索） |
| `get_recovery_sop` | 7 天恢复 SOP（可按天检索，如 `Day 2-3`） |
| `get_report_template` | 风险体检报告模板 |
| `get_incident_review_template` | 事件复盘模板 |
| `get_weekly_health_checklist` | 每周巡检台账（CSV） |
| `search_knowledge` | 全知识库关键词检索，返回最相关段落 |

## 资源

`resources/list` 暴露 `gewei://<key>`（`skill`、`risk_rules`、`ban_triage`、`appeal_checklist`、`recovery_sop`、`intake_form`、`report_template`、`incident_review`、`health_check_csv`），可直接读取原文。

## 自测

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"search_knowledge","arguments":{"query":"辅助验证失败"}}}' \
  | node mcp-server/server.mjs
```

## 边界

不代申诉、不承诺解封、不指导规避平台风控。所有建议以微信客户端提示、官方申诉入口和当地法律为准。详见仓库根目录 README 的「边界与免责声明」。
