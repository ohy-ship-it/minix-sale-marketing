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
    [string]$KeepTaskName = "카페24 로그인 유지",
    [int]$KeepMinutes = 20,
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
    if (Get-ScheduledTask -TaskName $KeepTaskName -ErrorAction SilentlyContinue) {
        Unregister-ScheduledTask -TaskName $KeepTaskName -Confirm:$false
        "지웠습니다: $KeepTaskName"
    }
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

# 로그인 유지 (12/16) — 적재 사이 5시간 동안 카페24 관리자 로그인이 풀려 다음 회차가 실패했다.
# 20분마다 적재용 크롬에 관리자 화면을 잠깐 열었다 닫아 세션을 살려 둔다. pyw 라 창이 뜨지 않는다.
$keep = Join-Path $folder "cafe24_keepalive.py"
if (Test-Path $keep) {
    # 'pyw.exe' 라고만 쓰면 적재 PC 의 작업 스케줄러가 못 찾아 매번 0x80070002 로 실패했다 (12/21).
    # 손으로 'py' 가 도는 그 파이썬의 pythonw.exe 를 전체 경로로 적는다 (셀레니움이 깔린 바로 그 파이썬).
    # 사용자 폴더가 한글(C:\Users\공용)이면 파이썬이 찍은 경로가 깨져 못 찾았다 (12/21) — 양쪽을 UTF-8 로 맞춘다
    $pyw = ""
    try {
        [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
        $pyw = (& py -X utf8 -c "import sys, os; print(os.path.join(os.path.dirname(sys.executable), 'pythonw.exe'))" | Select-Object -Last 1).Trim()
    } catch {}
    if (-not $pyw -or -not (Test-Path $pyw)) {
        $found = Get-Command pyw.exe, pythonw.exe -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($found) { $pyw = $found.Source }
    }
    if (-not $pyw) {
        "파이썬(pythonw.exe)을 찾지 못해 '$KeepTaskName' 을 등록하지 못했습니다 — 명령창에서 py 가 되는지 확인해 주세요"
        exit 1
    }
    "  로그인 유지에 쓸 파이썬: $pyw"
    $keepAction = New-ScheduledTaskAction -Execute $pyw -Argument "`"$keep`"" -WorkingDirectory $folder
    $keepTrigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) `
        -RepetitionInterval (New-TimeSpan -Minutes $KeepMinutes)
    $keepSettings = New-ScheduledTaskSettingsSet `
        -DontStopIfGoingOnBatteries `
        -AllowStartIfOnBatteries `
        -ExecutionTimeLimit (New-TimeSpan -Minutes 5) `
        -MultipleInstances IgnoreNew
    Register-ScheduledTask -TaskName $KeepTaskName -Action $keepAction -Trigger $keepTrigger `
        -Settings $keepSettings -Principal $principal -Force | Out-Null
    ""
    "등록했습니다: $KeepTaskName"
    "  ${KeepMinutes}분마다 카페24 관리자 화면을 잠깐 열어 로그인을 유지합니다"
    "  결과(바뀔 때만): cafe24-keepalive.log"
}
""
"지금 한 번 돌려 보려면:  Start-ScheduledTask -TaskName '$TaskName'"
"등록을 지우려면:         이 스크립트를 -Remove 로 실행"
