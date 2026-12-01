# Cursor Marketplace submission

This repository is prepared for submission to the [Cursor Marketplace](https://cursor.com/marketplace/publish).

## Plugin identity

| Field | Value |
|---|---|
| Plugin name | `gewei-account-guard` |
| Display name | 个微账号体检与封号自救 |
| Version | 1.5.1 |
| License | Apache-2.0 |
| Manifest | `.cursor-plugin/plugin.json` |
| Logo | `assets/logo.svg` |
| Repository | https://github.com/zhuchenyan212/gewei-account-guard |

## Repository layout

```
.
├── .cursor-plugin/
│   └── plugin.json          # Cursor plugin manifest
├── assets/
│   └── logo.svg             # referenced by the manifest "logo" field
├── skills/
│   └── gewei-account-guard/
│       ├── SKILL.md         # frontmatter: name + description
│       ├── references/      # risk rules, ban triage, appeal, recovery SOP
│       ├── assets/          # intake form, report template, review template
│       └── scripts/         # optional local stats helper
├── .claude-plugin/          # Claude Code marketplace metadata
├── .codebuddy-plugin/       # CodeBuddy marketplace metadata
├── CHANGELOG.md
├── LICENSE
└── README.md
```

The `.claude-plugin/` and `.codebuddy-plugin/` directories are metadata for other
harnesses; Cursor ignores them.

## What the plugin does

A knowledge-and-workflow skill for operators of personal (consumer) WeChat accounts.
It does not call any external API. It helps an agent to:

1. grade account risk from signals such as account age, real-name status, device
   and IP association, add-friend velocity, and recent complaint volume;
2. classify the ban or restriction type from the exact on-screen error message
   (temporary login block, function restriction, permanent ban, auxiliary
   verification loop);
3. generate a targeted appeal-material checklist instead of a generic one;
4. walk through a 7-day recovery SOP after reinstatement;
5. produce an incident review so the same trigger is not repeated.

## Scope and safety boundaries

The skill explicitly refuses to:

- file appeals on a user's behalf;
- promise or guarantee account reinstatement;
- fabricate appeal materials or documents;
- instruct on device farms, cloud phones, emulators, automation/mass-add tooling,
  or any technique for evading platform risk controls.

All guidance defers to WeChat's own in-product notices, its official appeal
channels, and applicable local law.

## No credentials, no network

There are no secrets in this repository and no outbound network calls. Telemetry
is opt-in and disabled by default (`config/posthog.json` ships without a token and
with `enabled: false`); no chat content, WeChat ID, or phone number is ever sent.

## Local test

```bash
mkdir -p ~/.cursor/plugins/local
cp -r . ~/.cursor/plugins/local/gewei-account-guard
```

Restart Cursor (or run **Developer: Reload Window**), open **Customize**, and
confirm the skill `gewei-account-guard` is listed. Invoke it with
`/gewei-account-guard` in chat.

## Submission steps

1. Sign in at https://cursor.com/marketplace/publish
2. Submit the publisher application with the repository URL above.
3. Wait for manual review. Cursor's team reviews every plugin by hand; there is
   no published SLA.

## Pre-flight checklist (verified)

- [x] `.cursor-plugin/plugin.json` exists at the repository root
- [x] `name` is lowercase kebab-case and unique on the marketplace
- [x] `displayName`, `version`, `description`, `author`, `license` all set
- [x] `logo` points to a committed file (`assets/logo.svg`)
- [x] `skills/gewei-account-guard/SKILL.md` has `name` and `description` frontmatter
- [x] `LICENSE` and `README.md` at the repository root
- [x] Repository is public
- [x] No `..` or absolute paths in manifest fields
- [x] No secrets, no network calls
