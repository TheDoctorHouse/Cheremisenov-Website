param(
    [string]$ConfigPath = (Join-Path $PSScriptRoot 'deploy.config.json')
)

$ErrorActionPreference = 'Stop'
$config = Get-Content -LiteralPath $ConfigPath -Raw | ConvertFrom-Json
$SshHost = $config.sshHost
if ($SshHost -notmatch '^[a-zA-Z0-9_@.-]+$' -or $SshHost.StartsWith('-')) {
    throw 'SshHost must be an SSH alias or user@host.'
}

$settings = @($config.deploymentRoot, $config.homePath, $config.projectsPath, $config.composePath, $config.containerName, $config.imageName)
if (@($settings | Where-Object { $_ -isnot [string] -or [string]::IsNullOrWhiteSpace($_) }).Count -gt 0) {
    throw 'Deployment config must contain all required non-empty string settings.'
}
# SSH sends a command string to the remote shell, so quote each argument for that shell.
function ConvertTo-ShellArgument([string]$Value) {
    return "'" + $Value.Replace("'", "'`"'`"'") + "'"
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
        $remoteArguments = @($remoteArchive, $release) + $settings | ForEach-Object { ConvertTo-ShellArgument $_ }
        $remoteCommand = "sed 's/\r`$//' | bash -s -- " + ($remoteArguments -join ' ')
        Get-Content -LiteralPath $remoteScript -Raw | & ssh $SshHost $remoteCommand
        if ($LASTEXITCODE -ne 0) { throw "Deployment failed. Check the output above; the server archive may remain at $remoteArchive." }
        Write-Host 'Deployment completed.'
    } finally {
        Pop-Location
    }
} finally {
    if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive -Force }
}
