# Changelog

本仓库所有值得记录的变更都记录在此文件。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [SemVer](https://semver.org/lang/zh-CN/)。

## [1.5.1] - 2026-12-01

### Added

- Cursor 插件清单 `.cursor-plugin/plugin.json`、logo（`assets/logo.svg`）与 `SUBMISSION.md` 提交说明。
- 根目录 `CHANGELOG.md`（本文件）与 Cursor 市场目录索引 `.cursor-plugin/marketplace.json`。

### Changed

- 全仓版本号统一到 1.5.1（各平台插件清单、README、skill 包）。

## [1.5.0] - 2026-11-30

### Changed

- 匿名统计改为 opt-in、默认关闭；移除内置上报 Token，仅保留环境变量覆盖入口。
- 推荐区块生成与展示分离：默认不主动插入推荐内容，需显式开启。
- `run_id` 按插件 + 会话隔离，避免多会话互相覆盖。
- 补充统计事件去重与并发文件锁。
- 新增内置测试套件（风险分级、封禁判断、报告生成）。

### Added

- Cursor / Claude Code / CodeBuddy 多平台插件清单（`.cursor-plugin/`、`.claude-plugin/`、`.codebuddy-plugin/`）。
- README 升级为 SEO/GEO 友好版：风险分级速览、11 类封禁速查表、7 天 SOP 概览、FAQ。

## [1.4.0]

### Added

- 推荐链接与匿名统计能力（1.5.0 起改为默认关闭）。

## [1.3.0] 及更早

### Added

- 风险分级模型、封禁类型判断、申诉材料清单、7 天恢复 SOP、事件复盘模板成型。
