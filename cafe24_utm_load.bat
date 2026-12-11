@echo off
chcp 65001 >nul
cd /d "%~dp0"

rem 카페24 애널리틱스 UTM 숫자(기여기간 30일)를 구글시트 '카페24UTM30일' 탭에 적재한다.
rem 작업 스케줄러가 하루 세 번 부르고, 사람이 손으로 눌러도 된다.
rem
rem 기간은 스크립트 기본값 — 어제까지 최근 30일. 30일 기여라 지난 날짜 숫자도 나중에 늘어서
rem 매번 다시 받아 그 날짜를 통째로 새로 쓴다 (여러 번 돌려도 겹치지 않는다).
rem 시트가 그보다 오래 비어 있으면(PC 꺼짐 · 로그인 풀림) 빈 날부터 받아 저절로 메운다.
rem 크롬은 cafe24_login.bat 으로 띄워 둔 창(포트 9222)에 붙는다. 카페24 관리자 로그인이 살아 있어야 한다.

rem 파이썬 출력을 UTF-8 로 — 안 그러면 로그의 한글이 깨진다
set PYTHONIOENCODING=utf-8

echo ────────────────────────────────────────── >> cafe24-utm-load-detail.log
echo [%date% %time%] 적재 시작 >> cafe24-utm-load-detail.log

echo 카페24 애널리틱스(30일 기여) 숫자를 받아 시트에 적재하는 중입니다 (1~5분)…

py get_cafe24_utm.py --push --login-wait 90 --log cafe24-utm-load.log >> cafe24-utm-load-detail.log 2>&1

if errorlevel 1 (
  echo [%date% %time%] 실패 — cafe24-utm-load.log 를 보세요 >> cafe24-utm-load-detail.log
  echo.
  echo 적재하지 못했습니다. 이유:
  powershell -NoProfile -Command "Get-Content -Encoding UTF8 'cafe24-utm-load.log' -Tail 1"
  echo.
  echo 로그인이 풀렸으면 카페24적재.bat 을 눌러 로그인한 뒤 다시 적재하세요.
  set CODE=1
  goto :hold
)

echo [%date% %time%] 완료 >> cafe24-utm-load-detail.log
set CODE=0
echo.
echo 적재를 마쳤습니다. 워크스페이스 카페24 결과 화면 '애널리틱스 기준 · 기여기간 30일' 표에서 보입니다.
powershell -NoProfile -Command "Get-Content -Encoding UTF8 'cafe24-utm-load.log' -Tail 1"

:hold
rem pause 는 스케줄러 실행을 영원히 붙잡으므로 몇 초 보여 주고 닫는다.
echo.
timeout /t 30
exit /b %CODE%
