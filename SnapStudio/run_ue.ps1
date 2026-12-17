param([string]$task='import_ue',[int]$limit=1000,[switch]$render,[string]$engine='D:\UE_5.9')
$ErrorActionPreference='Stop'
$base=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$project=Join-Path $base 'UE59\Anatomy.uproject'
$script=Join-Path $base "SnapStudio\$task.py"
$folder=Join-Path $base 'work\native\studio'
foreach ($dir in 'AppData','Local','User','Temp','DDC') { New-Item -ItemType Directory -Force (Join-Path $folder $dir) | Out-Null }
$env:APPDATA="$folder\AppData"
$env:LOCALAPPDATA="$folder\Local"
$env:DOTNET_CLI_HOME="$folder\User"
$env:TEMP="$folder\Temp"
$env:TMP="$folder\Temp"
$exe=Join-Path $engine 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$log="$folder\$task.log"
$run=if ($render) { "-ExecutePythonScript=`"$script`" -RenderOffscreen -windowed -ResX=1600 -ResY=960 -NoVSync -NoScreenMessages -NoLoadStartupPackages" } else { "-run=pythonscript -script=`"$script`" -nullrhi" }
$parameters="`"$project`" $run -multiprocess -unattended -nop4 -NoSplash -nosound -stdout -NoAnalytics -NoLiveCoding -NoTrace -NoZenAutoLaunch -DDC=(Local) -LocalDataCachePath=`"$folder\DDC`" -UserDir=`"$folder\User`" -abslog=`"$log`" -NoAssetRegistryCache -NoCrashDialog -NoLogTimes -FORCELOGFLUSH"
$p=Start-Process -FilePath $exe -ArgumentList $parameters -WorkingDirectory $base -WindowStyle Hidden -PassThru -RedirectStandardOutput "$folder\$task.out" -RedirectStandardError "$folder\$task.err"
try {
  if (!$p.WaitForExit($limit*1000)){throw "Editor time limit reached. Check $log"}
  Get-Content -LiteralPath $log -Tail 8
  if ($p.ExitCode -ne 0){throw "Unreal returned $($p.ExitCode)"}
} finally {
  if(!$p.HasExited){$p.Kill($true);$p.WaitForExit(5000)}
}
