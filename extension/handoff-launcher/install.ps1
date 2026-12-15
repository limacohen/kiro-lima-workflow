# Packages this folder as a VSIX (in %TEMP%) and installs it into Kiro. Windows PowerShell 5.1 compatible.
$ErrorActionPreference = 'Stop'

$manifest = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'package.json') | ConvertFrom-Json
$vsix = Join-Path $env:TEMP "$($manifest.name)-$($manifest.version).vsix"
$kiro = Join-Path $env:LOCALAPPDATA 'Programs\Kiro\bin\kiro.cmd'
$description = [System.Security.SecurityElement]::Escape($manifest.description)

$contentTypes = @'
<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension=".json" ContentType="application/json" />
  <Default Extension=".js" ContentType="application/javascript" />
  <Default Extension=".vsixmanifest" ContentType="text/xml" />
</Types>
'@

$vsixManifest = @"
<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
  <Metadata>
    <Identity Language="en-US" Id="$($manifest.name)" Version="$($manifest.version)" Publisher="$($manifest.publisher)" />
    <DisplayName>$($manifest.displayName)</DisplayName>
    <Description xml:space="preserve">$description</Description>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="$($manifest.engines.vscode)" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="ui" />
    </Properties>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code" />
  </Installation>
  <Dependencies />
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />
  </Assets>
</PackageManifest>
"@

$utf8 = New-Object System.Text.UTF8Encoding $false
$entries = [ordered]@{
    '[Content_Types].xml'    = $utf8.GetBytes($contentTypes)
    'extension.vsixmanifest' = $utf8.GetBytes($vsixManifest)
    'extension/package.json' = [System.IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'package.json'))
    'extension/extension.js' = [System.IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'extension.js'))
}

Add-Type -AssemblyName System.IO.Compression
$zip = New-Object System.IO.Compression.ZipArchive ([System.IO.File]::Create($vsix)), ([System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($name in $entries.Keys) {
        $stream = $zip.CreateEntry($name).Open()
        try { $stream.Write($entries[$name], 0, $entries[$name].Length) } finally { $stream.Dispose() }
    }
} finally {
    $zip.Dispose()
}

& $kiro --install-extension $vsix --force
if ($LASTEXITCODE -ne 0) { throw "Kiro could not install $vsix (exit $LASTEXITCODE)" }
