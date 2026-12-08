# One-time setup for the showcase deployment (Windows PowerShell 5.1 or 7).
#
#   irm https://raw.githubusercontent.com/Kukutx/Chimera/main/labs/php-lab/showcase/setup-cloudflare.ps1 | iex
#
# 1. Takes the Cloudflare account to deploy to from the repository variable CLOUDFLARE_ACCOUNT_ID (asks for it the
#    first time) and opens the page where you create an API token for that account.
# 2. Asks for the token (hidden input), checks that it can manage Pages on exactly that account, and saves it as the
#    GitHub secret CLOUDFLARE_API_TOKEN, with the repository variables CLOUDFLARE_ACCOUNT_ID and
#    CLOUDFLARE_PAGES_PROJECT that the workflow reads.
# 3. Starts the "php-lab showcase" workflow and prints the live URL.
#
# In a fork, set $env:CHIMERA_REPO = '<owner>/<name>' first. $env:CLOUDFLARE_ACCOUNT_ID and
# $env:CLOUDFLARE_PAGES_PROJECT override the repository variables.
# The token is never printed and never written to disk. Requires the GitHub CLI (gh), logged in.

$ErrorActionPreference = 'Stop'
$Repo = if ($env:CHIMERA_REPO) { $env:CHIMERA_REPO } else { 'Kukutx/Chimera' }

function Step($text) { Write-Host "`n== $text" -ForegroundColor Cyan }
function Get-RepoVariable([string]$Name) {
    $value = & { $ErrorActionPreference = 'Continue'; gh variable get $Name --repo $Repo 2>$null }
    if ($LASTEXITCODE -eq 0 -and $value) { return ([string]$value).Trim() }
    return ''
}

Step 'Checking the GitHub CLI'
gh auth status 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'gh is not logged in. Run "gh auth login" first.' }

$AccountId = if ($env:CLOUDFLARE_ACCOUNT_ID) { $env:CLOUDFLARE_ACCOUNT_ID } else { Get-RepoVariable 'CLOUDFLARE_ACCOUNT_ID' }
if (-not $AccountId) {
    Write-Host 'The account ID is in the Cloudflare dashboard URL (dash.cloudflare.com/<account ID>) and on the account home page.'
    $AccountId = Read-Host 'Cloudflare account ID to deploy to'
}
$AccountId = $AccountId.Trim()
if ($AccountId -notmatch '^[0-9a-f]{32}$') { throw "'$AccountId' is not a Cloudflare account ID (32 hexadecimal characters)." }
$Project = if ($env:CLOUDFLARE_PAGES_PROJECT) { $env:CLOUDFLARE_PAGES_PROJECT } else { Get-RepoVariable 'CLOUDFLARE_PAGES_PROJECT' }
if (-not $Project) { $Project = 'php-lab' }
$Api = "https://api.cloudflare.com/client/v4/accounts/$AccountId"
Write-Host "Repository $Repo, Cloudflare account $AccountId, Pages project $Project."

Step 'Create a Cloudflare API token'
Write-Host @"
A browser tab will open on account $AccountId (check the account name at the top left).
  1. Click "Create Token" -> "Create Custom Token" (Get started).
  2. Name: php-lab showcase
  3. Permissions: Account | Cloudflare Pages | Edit
  4. Continue to summary -> Create Token, then copy the token.
If that page opens on another account, use My Profile -> API Tokens instead and set
"Account Resources" to Include -> this account only.
"@
Start-Process "https://dash.cloudflare.com/$AccountId/api-tokens"

$headers = $null
for ($try = 1; $try -le 3 -and -not $headers; $try++) {
    $secure = Read-Host -AsSecureString 'Paste the token here (input is hidden) and press Enter'
    $bstr   = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    $token  = ([Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)).Trim()
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)

    $h = @{ Authorization = "Bearer $token" }
    try {
        $r = Invoke-RestMethod -Uri "$Api/pages/projects" -Headers $h -Method Get
        if ($r.success) { $headers = $h; Write-Host "Token OK: it can manage Pages on account $AccountId." -ForegroundColor Green }
    } catch {
        Write-Host "This token cannot access Pages on account $AccountId. Check the account and the 'Cloudflare Pages: Edit' permission, then try again." -ForegroundColor Yellow
    }
}
if (-not $headers) { throw 'No valid token, nothing was changed.' }

Step 'Saving the token and the deploy settings in GitHub'
$token | gh secret set CLOUDFLARE_API_TOKEN --repo $Repo
if ($LASTEXITCODE -ne 0) { throw 'gh secret set failed.' }
$token = $null
gh variable set CLOUDFLARE_ACCOUNT_ID --repo $Repo --body $AccountId
if ($LASTEXITCODE -ne 0) { throw 'gh variable set CLOUDFLARE_ACCOUNT_ID failed.' }
gh variable set CLOUDFLARE_PAGES_PROJECT --repo $Repo --body $Project
if ($LASTEXITCODE -ne 0) { throw 'gh variable set CLOUDFLARE_PAGES_PROJECT failed.' }

Step 'Starting the deploy workflow'
gh workflow run php-lab-showcase.yml --repo $Repo --ref main
if ($LASTEXITCODE -ne 0) { throw 'gh workflow run failed.' }
$runId = $null
for ($i = 0; $i -lt 20 -and -not $runId; $i++) {
    Start-Sleep -Seconds 3
    # Parse JSON in PowerShell: Windows PowerShell 5.1 strips the inner quotes of a --jq filter.
    $run = gh run list --repo $Repo --workflow php-lab-showcase.yml --event workflow_dispatch --limit 1 --json databaseId,status | ConvertFrom-Json
    if ($run -and $run[0].status -ne 'completed') { $runId = $run[0].databaseId }
}
if (-not $runId) { throw "Could not find the new run. Check https://github.com/$Repo/actions" }
gh run watch $runId --repo $Repo --exit-status
if ($LASTEXITCODE -ne 0) { throw "The workflow failed: https://github.com/$Repo/actions/runs/$runId" }

$p = Invoke-RestMethod -Uri "$Api/pages/projects/$Project" -Headers $headers -Method Get
Write-Host "`nDone. Live site: https://$($p.result.subdomain)" -ForegroundColor Green
