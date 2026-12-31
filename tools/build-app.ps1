# Packs index.html and everything in src into one program. Needs nothing but Windows.
param([string]$Out = (Join-Path $PSScriptRoot '..\Late Na Ko.exe'))
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Out = [IO.Path]::GetFullPath($Out)

$compiler = 'Framework64', 'Framework' | ForEach-Object { "$env:WINDIR\Microsoft.NET\$_\v4.0.30319\csc.exe" } | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $compiler) { Write-Host 'The Windows compiler was not found. Turn on ".NET Framework 4.8" in Windows Features, then try again.'; exit 1 }

$options = @('/nologo', '/target:winexe', '/optimize', "/win32icon:`"$root\src\icon.ico`"", "/out:`"$Out`"", "`"$root\tools\LateNaKo.cs`"")
foreach ($file in @(Get-Item "$root\index.html") + @(Get-ChildItem "$root\src" -Recurse -File)) {
  $options += "`"/resource:$($file.FullName),$($file.FullName.Substring($root.Length + 1).Replace('\', '/'))`""
}
$list = [IO.Path]::GetTempFileName()
try {
  [IO.File]::WriteAllLines($list, [string[]]$options, [Text.Encoding]::UTF8)
  & $compiler "@$list"
  $failed = $LASTEXITCODE -ne 0
} finally { Remove-Item $list }
if ($failed) { Write-Host 'The app was not built. If the game is open, close it with Alt+F4 and try again.'; exit 1 }
Write-Host "Done: $Out"
