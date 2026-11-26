param(
    [Parameter(Mandatory = $true)]
    [string]$RemotePath,
    [string]$SshHost = 'verse'
)

$ErrorActionPreference = 'Stop'
# Restrict paths so they can be safely passed to the remote shell.
if ($RemotePath -notmatch '^/[a-zA-Z0-9_./-]+$' -or $RemotePath -match '(^|/)\.\.(/|$)' -or $RemotePath -eq '/') {
    throw 'RemotePath must be an absolute path containing only letters, digits, _, -, ., and /; / and .. are not allowed.'
}
if ($SshHost -notmatch '^[a-zA-Z0-9_@.-]+$' -or $SshHost.StartsWith('-')) {
    throw 'SshHost must be an SSH alias or user@host.'
}

$root = Split-Path -Parent $PSScriptRoot
$archive = Join-Path ([System.IO.Path]::GetTempPath()) ("site-deploy-{0}.tar" -f [guid]::NewGuid().ToString('N'))
$remoteArchive = '/tmp/' + [System.IO.Path]::GetFileName($archive)
try {
    Push-Location $root
    try {
        & npm run build
        if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
        & tar -cf $archive -C (Join-Path $root 'dist') .
        if ($LASTEXITCODE -ne 0) { throw 'Could not create the deployment archive.' }
        & scp $archive ("{0}:{1}" -f $SshHost, $remoteArchive)
        if ($LASTEXITCODE -ne 0) { throw 'Upload failed.' }
        & ssh $SshHost "mkdir -p '$RemotePath' && tar -xf '$remoteArchive' -C '$RemotePath' && rm -f '$remoteArchive'"
        if ($LASTEXITCODE -ne 0) { throw "Deployment failed. The archive may remain on the server at $remoteArchive." }
        Write-Host "Deployed to ${SshHost}:${RemotePath}"
    } finally {
        Pop-Location
    }
} finally {
    if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive -Force }
}
