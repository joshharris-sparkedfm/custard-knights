# Run from the project with PowerShell. Stages sprite output for review.
param(
 [string]$Blender = 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe',
 [switch]$BakeSheets
)
$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$Work = Join-Path $Root 'build/remodel'
New-Item -ItemType Directory -Path $Work -Force | Out-Null
function Invoke-CustardBlender([string]$Script, [string[]]$Arguments) {
    & $Blender --background --factory-startup --python-exit-code 1 -P (Join-Path $PSScriptRoot $Script) -- @Arguments
    if ($LASTEXITCODE -ne 0) {throw "Blender failed for $Script with $Arguments"}
}
$originalVisor = $env:CK_VISOR_STYLE
$originalFilter = $env:CK_FRAME_FILTER
try {
    $env:CK_VISOR_STYLE = 'closed'
    $env:CK_FRAME_FILTER = ''
    Invoke-CustardBlender 'visor_bake.py' @($Work,'640','editable')
    foreach ($name in 'bakery_cast.py','valley.py','story_props.py') {
        Invoke-CustardBlender $name @()
    }
    if ($BakeSheets) {
        $helms = 'helm_great,helm_sallet,helm_horned,helm_crest,helm_kettle,helm_barbute'
        foreach ($kind in 'knight','hero','chicken') {
            $cell = if ($kind -eq 'hero') {'384'} else {'160'}
            $mode = if ($kind -eq 'knight') {'sheet'} else {$kind}
            $env:CK_VISOR_STYLE = 'closed'
            Invoke-CustardBlender 'visor_bake.py' @((Join-Path $Work $kind),$cell,$mode,'all')
            if ($kind -ne 'chicken') {
                $env:CK_VISOR_STYLE = 'open'
                Invoke-CustardBlender 'visor_bake.py' @((Join-Path $Work "$kind-open"),$cell,$mode,$helms)
            }
        }
        python (Join-Path $PSScriptRoot 'pack_remodel.py')
        if ($LASTEXITCODE -ne 0) {throw 'Sprite packing failed'}
    }
} finally {
    $env:CK_VISOR_STYLE = $originalVisor
    $env:CK_FRAME_FILTER = $originalFilter
}
