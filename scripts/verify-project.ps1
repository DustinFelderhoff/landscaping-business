# Deterministic project structure check for the agent-project scaffold.
# Exit 0 on PASS, exit 1 on FAIL. No network, no model calls, no randomness.
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$errors = @()

$required = @(
    'AGENTS.md',
    'opencode.jsonc',
    'STATE.md',
    'docs/ARCHITECTURE.md',
    'docs/BUILD-LOG.md',
    'memory/MEMORY.md',
    'logs/ledger.jsonl',
    'logs/errors.jsonl',
    'scripts/verify-project.ps1'
)
foreach ($rel in $required) {
    if (-not (Test-Path -LiteralPath (Join-Path $root $rel) -PathType Leaf)) {
        $errors += "missing required file: $rel"
    }
}

function Get-Frontmatter {
    param([string[]]$Lines)
    $fm = @{}
    if ($Lines.Count -eq 0 -or $Lines[0].Trim() -ne '---') { return $null }
    $end = -1
    for ($i = 1; $i -lt $Lines.Count; $i++) {
        if ($Lines[$i].Trim() -eq '---') { $end = $i; break }
    }
    if ($end -lt 0) { return $null }
    for ($i = 1; $i -lt $end; $i++) {
        if ($Lines[$i] -match '^([A-Za-z0-9_-]+):\s*(.*)$') {
            $fm[$Matches[1]] = $Matches[2].Trim().Trim('"', "'")
        }
    }
    $fm['__raw__'] = ($Lines[0..$end] -join "`n")
    return $fm
}

$editDeny = '(?ms)-\s*action:\s*edit\s*\n\s*resource:\s*["'']\*["'']\s*\n\s*effect:\s*deny'
$subagentDeny = '(?ms)-\s*action:\s*subagent\s*\n\s*resource:\s*["'']\*["'']\s*\n\s*effect:\s*deny'

$agentCount = 0
$agentDir = Join-Path $root '.opencode\agents'
if (Test-Path -LiteralPath $agentDir -PathType Container) {
    Get-ChildItem -LiteralPath $agentDir -Filter '*.md' -File |
        Where-Object { $_.Name -ne 'README.md' } |
        ForEach-Object {
            $agentCount++
            $rel = ".opencode/agents/$($_.Name)"
            $fm = Get-Frontmatter -Lines ([string[]](Get-Content -LiteralPath $_.FullName))
            if ($null -eq $fm) { $errors += "$rel missing frontmatter"; return }
            if (-not $fm.ContainsKey('description') -or -not $fm['description']) { $errors += "$rel missing description" }
            if (-not $fm.ContainsKey('mode') -or @('primary', 'subagent', 'all') -notcontains $fm['mode']) {
                $errors += "$rel mode must be primary, subagent, or all"
            }
            if ($fm['__raw__'] -notmatch $editDeny) {
                $errors += "$rel must deny edit `"*`" before narrower allows"
            }
            if ($fm['__raw__'] -notmatch $subagentDeny) {
                $errors += "$rel must deny subagent"
            }
        }
}

$skillCount = 0
$skillDir = Join-Path $root '.opencode\skills'
if (Test-Path -LiteralPath $skillDir -PathType Container) {
    Get-ChildItem -LiteralPath $skillDir -Directory | ForEach-Object {
        $skillCount++
        $rel = ".opencode/skills/$($_.Name)/SKILL.md"
        $file = Join-Path $_.FullName 'SKILL.md'
        if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { $errors += "missing $rel"; return }
        $fm = Get-Frontmatter -Lines ([string[]](Get-Content -LiteralPath $file))
        if ($null -eq $fm) { $errors += "$rel missing frontmatter"; return }
        if (-not $fm.ContainsKey('name') -or $fm['name'] -ne $_.Name) {
            $errors += "$rel frontmatter name must match folder '$($_.Name)'"
        }
        if (-not $fm.ContainsKey('description') -or -not $fm['description']) {
            $errors += "$rel missing description"
        }
    }
}

if ($errors.Count -gt 0) {
    foreach ($e in $errors) { Write-Output "FAIL: $e" }
    exit 1
}

Write-Output "PASS: project structure verified ($agentCount agent(s), $skillCount skill(s))"
exit 0
