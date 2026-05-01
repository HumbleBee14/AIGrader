param(
    [string]$Url,
    [string]$StudentName,
    [string]$FileName,
    [string]$ManifestPath,
    [string]$OutputDir = ".\downloads",
    [switch]$Overwrite
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Get-SafeFilePart {
    param([string]$Value)

    if ([string]::IsNullOrWhiteSpace($Value)) {
        return ""
    }

    $invalid = [System.IO.Path]::GetInvalidFileNameChars()
    $safe = -join ($Value.ToCharArray() | ForEach-Object {
        if ($invalid -contains $_) { "_" } else { $_ }
    })

    return ($safe -replace "\s+", " ").Trim()
}

function Get-DownloadItemsFromManifest {
    param([string]$Path)

    $items = @()
    $lineNumber = 0

    foreach ($rawLine in Get-Content -Path $Path) {
        $lineNumber += 1
        $line = $rawLine.Trim()

        if (-not $line -or $line.StartsWith("#")) {
            continue
        }

        $parts = $line -split "`t"

        if ($parts.Count -eq 1) {
            $items += [pscustomobject]@{
                StudentName = ""
                FileName = ""
                Url = $parts[0].Trim()
            }
            continue
        }

        if ($parts.Count -lt 3) {
            throw "Manifest line $lineNumber must be either a URL or tab-separated: StudentName<TAB>FileName<TAB>Url"
        }

        $items += [pscustomobject]@{
            StudentName = $parts[0].Trim()
            FileName = $parts[1].Trim()
            Url = $parts[2].Trim()
        }
    }

    return $items
}

function Get-TargetPath {
    param(
        [string]$BaseOutputDir,
        [string]$Student,
        [string]$Name,
        [string]$SourceUrl,
        [int]$Index
    )

    $safeStudent = Get-SafeFilePart $Student
    $safeName = Get-SafeFilePart $Name

    if (-not $safeName) {
        try {
            $uri = [System.Uri]$SourceUrl
            $leaf = [System.IO.Path]::GetFileName($uri.AbsolutePath)
            if ($leaf) {
                $safeName = Get-SafeFilePart $leaf
            }
        }
        catch {
        }
    }

    if (-not $safeName) {
        $safeName = "submission_$Index.pdf"
    }

    if ($safeStudent) {
        $safeName = "$safeStudent`__$safeName"
    }

    return Join-Path $BaseOutputDir $safeName
}

if (-not $Url -and -not $ManifestPath) {
    throw "Provide either -Url for a single download or -ManifestPath for a batch download."
}

if ($Url -and $ManifestPath) {
    throw "Use either -Url or -ManifestPath, not both."
}

$resolvedOutputDir = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputDir)
New-Item -ItemType Directory -Force -Path $resolvedOutputDir | Out-Null

$items = @(
    if ($Url) {
        [pscustomobject]@{
            StudentName = $StudentName
            FileName = $FileName
            Url = $Url
        }
    }
    else {
        $resolvedManifest = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($ManifestPath)
        Get-DownloadItemsFromManifest -Path $resolvedManifest
    }
)

if ($items.Count -eq 0) {
    throw "No download items were found."
}

$results = @()

for ($i = 0; $i -lt $items.Count; $i++) {
    $item = $items[$i]
    $targetPath = Get-TargetPath `
        -BaseOutputDir $resolvedOutputDir `
        -Student $item.StudentName `
        -Name $item.FileName `
        -SourceUrl $item.Url `
        -Index ($i + 1)

    if ((Test-Path -LiteralPath $targetPath) -and -not $Overwrite) {
        Write-Host "Skipping existing file: $targetPath"
        $results += [pscustomobject]@{
            StudentName = $item.StudentName
            FileName = [System.IO.Path]::GetFileName($targetPath)
            Url = $item.Url
            TargetPath = $targetPath
            Status = "Skipped"
        }
        continue
    }

    Write-Host "Downloading: $($item.Url)"
    Invoke-WebRequest -Uri $item.Url -OutFile $targetPath

    $results += [pscustomobject]@{
        StudentName = $item.StudentName
        FileName = [System.IO.Path]::GetFileName($targetPath)
        Url = $item.Url
        TargetPath = $targetPath
        Status = "Downloaded"
    }
}

$results | Format-Table -AutoSize
