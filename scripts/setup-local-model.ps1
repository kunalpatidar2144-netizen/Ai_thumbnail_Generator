$ErrorActionPreference = 'Stop'
$projectRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
Push-Location $projectRoot

try {
    & py -3.14 -m venv .venv
    if ($LASTEXITCODE -ne 0) {
        throw 'Python 3.14 is required. Install it from python.org, then rerun this script.'
    }

    $python = Join-Path $projectRoot '.venv\Scripts\python.exe'
    & $python -m pip install --upgrade pip
    if ($LASTEXITCODE -ne 0) {
        throw 'Could not upgrade pip in the local model environment.'
    }

    & $python -m pip install torch==2.15.0+cpu --index-url https://download.pytorch.org/whl/cpu
    if ($LASTEXITCODE -ne 0) {
        throw 'Could not install CPU-only PyTorch.'
    }

    & $python -m pip install -r requirements-local.txt
    if ($LASTEXITCODE -ne 0) {
        throw 'Could not install local image model dependencies.'
    }

    Write-Output 'Local image model dependencies are ready.'
}
finally {
    Pop-Location
}
