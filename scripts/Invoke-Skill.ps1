<#
.SYNOPSIS
PowerShell runner for standalone skill repository llm-context-engineering-compaction.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/llm-context-engineering-compaction'
)

$ErrorActionPreference = 'Stop'
$SkillId = '183'
$SkillSlug = 'llm-context-engineering-compaction'
$RepoUrl = 'https://github.com/vbc-official/llm-context-engineering-compaction.git'

$RequiredInputs = @(
    @{ Field = 'Model Context Limit'; Detail = 'Hard token ceiling and empirical ''effective reasoning'' ceiling for the target model.' },
    @{ Field = 'Pinned Invariants'; Detail = 'Items that must never be compacted (system prompt, active user goal, safety rules, current task list).' },
    @{ Field = 'Turn & Tool Profile'; Detail = 'Average tokens per user turn, assistant turn, and raw tool response.' },
    @{ Field = 'External Storage'; Detail = 'Pointer store (files, DB, artifact IDs) where full raw outputs can be offloaded.' }
)
$Checklist = @(
    'Token budget allocator table per prompt component.',
    'Tool-output offloading and aging policy.',
    'Structured compaction prompt and schema (`KeyDecisions`, `VerifiedFacts`, `OpenQuestions`).',
    'Multi-turn compaction stress test verifying constraint retention.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Context Window Budgeting, Summarization, and State Compaction'
            Category = 'AI, LLM & Agent Engineering'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
