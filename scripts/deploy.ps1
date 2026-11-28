param(
    [string]$SshHost = 'verse'
)

$ErrorActionPreference = 'Stop'
if ($SshHost -notmatch '^[a-zA-Z0-9_@.-]+$' -or $SshHost.StartsWith('-')) {
    throw 'SshHost must be an SSH alias or user@host.'
}

$root = Split-Path -Parent $PSScriptRoot
$release = [guid]::NewGuid().ToString('N')
$archive = Join-Path ([System.IO.Path]::GetTempPath()) "cheremisenov-$release.tar.gz"
$remoteArchive = "/tmp/cheremisenov-$release.tar.gz"
$remoteScript = Join-Path $PSScriptRoot 'deploy-remote.sh'

try {
    Push-Location $root
    try {
        Write-Host 'Building the site...'
        & npm.cmd run build
        if ($LASTEXITCODE -ne 0) { throw 'Build failed; nothing was uploaded.' }
        Write-Host 'Packing the build...'
        & tar -czf $archive -C (Join-Path $root 'dist') .
        if ($LASTEXITCODE -ne 0) { throw 'Could not create the deployment archive.' }
        Write-Host "Uploading to $SshHost..."
        & scp $archive ("{0}:{1}" -f $SshHost, $remoteArchive)
        if ($LASTEXITCODE -ne 0) { throw 'Upload failed; the live site was not changed.' }
        Write-Host 'Installing on the server...'
        # Remove Windows carriage returns before Bash reads the script.
        Get-Content -LiteralPath $remoteScript -Raw | & ssh $SshHost "sed 's/\r`$//' | bash -s -- '$remoteArchive' '$release'"
        if ($LASTEXITCODE -ne 0) { throw "Deployment failed. Check the output above; the server archive may remain at $remoteArchive." }
        Write-Host 'Deployment completed.'
    } finally {
        Pop-Location
    }
} finally {
    if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive -Force }
}
