@echo off
chcp 65001 >nul
cd /d "%~dp0"

rem 카페24 30일 기여 자동 적재를 등록한다. 두 번 눌러 실행하면 된다.
rem   기본: 하루 세 번 (08:30 · 13:30 · 18:30)
rem   시각을 바꾸려면:  cafe24_schedule.bat 08:40,12:40

if "%~1"=="" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0cafe24_schedule.ps1"
) else (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0cafe24_schedule.ps1" -At "%~1"
)
if errorlevel 1 (
  echo.
  echo 등록하지 못했습니다. 이 파일을 오른쪽 클릭 - 관리자 권한으로 실행해 보세요.
)
pause
