# Reliable Hourly Collector Setup (`cron-job.org` + GitHub `workflow_dispatch`)

GitHub Actions `schedule` crons are best-effort and can skip or delay runs by hours on free/new repositories. To guarantee hourly runs of [`.github/workflows/collect.yml`](../.github/workflows/collect.yml), trigger `workflow_dispatch` from a free external scheduler like **cron-job.org**.

## 1. Create a fine-grained GitHub Personal Access Token (PAT)

1. Go to **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Set **Repository access** to **Only select repositories** → `Anekenonso/Half-Life`.
3. Under **Repository permissions**, grant:
   - **Actions**: `Read and write`
4. Generate and copy the token (keep it private; never commit it).

## 2. Configure `cron-job.org` (Free)

Create a new cronjob at https://cron-job.org with:

- **Title:** `Half-Life Hourly Collector`
- **URL:**
  ```text
  https://api.github.com/repos/Anekenonso/Half-Life/actions/workflows/collect.yml/dispatches
  ```
- **Execution schedule:** Every hour (e.g., `Every 1 hour` at minute `:07`)
- **Request method:** `POST`
- **Headers:**
  - `Accept`: `application/vnd.github+json`
  - `Authorization`: `Bearer YOUR_GITHUB_PAT`
  - `X-GitHub-Api-Version`: `2022-11-28`
  - `User-Agent`: `half-life-cron`
  - `Content-Type`: `application/json`
- **Request body:**
  ```json
  {"ref":"master"}
  ```

GitHub responds with `204 No Content`, which `cron-job.org` marks as successful.

## 3. Test once from PowerShell before enabling

```powershell
$headers = @{
  "Accept"               = "application/vnd.github+json"
  "Authorization"        = "Bearer YOUR_GITHUB_PAT"
  "X-GitHub-Api-Version" = "2022-11-28"
  "User-Agent"           = "half-life-cron"
  "Content-Type"         = "application/json"
}
Invoke-WebRequest -Method Post `
  -Uri "https://api.github.com/repos/Anekenonso/Half-Life/actions/workflows/collect.yml/dispatches" `
  -Headers $headers `
  -Body '{"ref":"master"}'
```

Verify a new `workflow_dispatch` run starts under **GitHub → Actions → collect**.
