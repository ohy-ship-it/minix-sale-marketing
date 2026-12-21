@echo off
chcp 65001 >nul
cd /d "%~dp0"

rem 카페24 30일 기여 자동 적재를 등록한다. 두 번 눌러 실행하면 된다.
rem   기본: 하루 세 번 (08:30 · 13:30 · 18:30)
rem   시각을 바꾸려면:  cafe24_schedule.bat 08:40,12:40

rem ps1 을 -File 로 넘기면 적재 PC 의 PowerShell 이 한글을 깨뜨려 읽어 문법 오류가 났다 (12/21).
rem 그래서 파일을 UTF-8 로 직접 읽어 실행한다. 폴더는 위 cd 로 맞춰 두었다(스크립트가 현재 폴더를 쓴다).
set "PS1=%~dp0cafe24_schedule.ps1"
if "%~1"=="" (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "& ([scriptblock]::Create((Get-Content -Raw -Encoding UTF8 -LiteralPath $env:PS1)))"
) else (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "& ([scriptblock]::Create((Get-Content -Raw -Encoding UTF8 -LiteralPath $env:PS1))) -At '%~1'"
)
if errorlevel 1 (
  echo.
  echo 등록하지 못했습니다. 이 파일을 오른쪽 클릭 - 관리자 권한으로 실행해 보세요.
)
pause
