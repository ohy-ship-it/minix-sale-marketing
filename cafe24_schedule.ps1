# 카페24 애널리틱스(30일 기여) 적재를 하루 세 번 자동으로 돌리게 등록한다.
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File cafe24_schedule.ps1
#   powershell -NoProfile -ExecutionPolicy Bypass -File cafe24_schedule.ps1 -At 08:40,12:40
#   powershell -NoProfile -ExecutionPolicy Bypass -File cafe24_schedule.ps1 -Remove
#
# GFA 적재(09:00 · 14:00 · 19:00)와 같은 크롬을 쓰므로 시각을 엇갈려 둔다.
# 'StartWhenAvailable' 이라 그 시각에 PC 가 꺼져 있었으면 켤 때 따라 돈다.
# 크롬 창이 떠야 하므로 '로그온한 동안에만' 돈다.

param(
    [string[]]$At = @("08:30", "13:30", "18:30"),
    [string]$TaskName = "카페24 UTM 30일 적재",
    [switch]$Remove
)

$ErrorActionPreference = "Stop"

$folder = $PSScriptRoot
if (-not $folder) { $folder = (Get-Location).Path }
$batch = Join-Path $folder "cafe24_utm_load.bat"
$At = @($At | ForEach-Object { $_ -split '[,\s]+' } | Where-Object { $_ })

if ($Remove) {
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
    "지웠습니다: $TaskName"
    exit 0
}

if (-not (Test-Path $batch)) {
    "cafe24_utm_load.bat 을 찾을 수 없습니다: $batch"
    exit 1
}

$action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument "/c `"$batch`"" -WorkingDirectory $folder
$trigger = @($At | ForEach-Object { New-ScheduledTaskTrigger -Daily -At $_ })
$settings = New-ScheduledTaskSettingsSet `
    -StartWhenAvailable `
    -DontStopIfGoingOnBatteries `
    -AllowStartIfOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Hours 1) `
    -MultipleInstances IgnoreNew
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" `
    -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger `
    -Settings $settings -Principal $principal -Force | Out-Null

$info = Get-ScheduledTaskInfo -TaskName $TaskName
""
"등록했습니다: $TaskName"
"  매일 $($At -join ' · ') · 놓치면 다음 부팅 때 따라 실행"
"  다음 실행 예정: $($info.NextRunTime)"
""
"지금 한 번 돌려 보려면:  Start-ScheduledTask -TaskName '$TaskName'"
"등록을 지우려면:         이 스크립트를 -Remove 로 실행"
