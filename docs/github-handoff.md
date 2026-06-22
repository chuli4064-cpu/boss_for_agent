# GitHub 交付说明

## 当前状态

- 本地仓库还没有提交历史。
- 当前没有配置 `origin` 远端。
- 当前环境没有 `gh` 命令。
- 当前沙箱对 `.git` 目录只有读取权限，创建分支和提交需要额外授权。

## 建议分支

```text
codex/internal-site-agent-platform
```

## 建议提交信息

```text
Implement internal site agent platform
```

## 建议拉取请求标题

```text
[codex] Implement internal site agent platform
```

## 建议拉取请求正文

```markdown
## Summary

- Build a minimal internal mobile site agent platform with a Python backend and native web frontend.
- Add action-manifest driven orchestration, permission checks, audit logs, and high-risk confirmation tokens.
- Add an agent community UI, sample expense-system integration, scaffold script, manifest validator, and embed-site-agent skill.
- Add GitHub Actions CI for compile checks, tests, manifest validation, and skill metadata validation.

## Validation

- python -m unittest discover -s tests
- python scripts/validate_manifest.py data/manifests/expense-system.json
- quick_validate.py skills/embed-site-agent
- node --check static/sdk/agent-sdk.js
- node --check static/app.js
```

## 发布前命令

```powershell
git remote add origin <owner/repo-url>
git switch -c codex/internal-site-agent-platform
git add .github .gitignore README.md backend data docs scripts skills static tests
git commit -m "Implement internal site agent platform"
git push -u origin codex/internal-site-agent-platform
gh pr create --draft --title "[codex] Implement internal site agent platform" --body-file docs\github-handoff.md
```

如果不用 `gh`，可在 GitHub 页面上从 `codex/internal-site-agent-platform` 分支手动创建草稿拉取请求。
