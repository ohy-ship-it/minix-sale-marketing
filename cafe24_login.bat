@echo off
chcp 65001 >nul
cd /d "%~dp0"

rem 적재용 크롬(포트 9222)에 카페24 관리자 화면을 연다. 로그인이 풀렸을 때 누른다.
rem GFA 적재와 같은 크롬 · 같은 프로필을 쓴다. 이미 떠 있으면 그 창에 탭만 하나 더 연다.

set PORT=9222
set PROFILE=%LOCALAPPDATA%\gfa-chrome-profile
set ADMIN=https://minixstore.cafe24.com/disp/admin/shop1/menu/cafe24analytics?type=channel-analysis-utm
set CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe
if not exist "%CHROME%" set CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe
if not exist "%CHROME%" set CHROME=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe
if not exist "%CHROME%" (
  echo 크롬을 찾지 못했습니다. 크롬이 설치되어 있는지 확인해 주세요.
  pause
  exit /b 1
)

rem 같은 프로필로 다시 부르면 떠 있는 창에 탭이 열리고, 없으면 디버깅 포트를 열고 새로 뜬다.
start "" "%CHROME%" --remote-debugging-port=%PORT% --user-data-dir="%PROFILE%" ^
  --disable-blink-features=AutomationControlled "%ADMIN%"

echo.
echo  열린 크롬 창에서 카페24 관리자(minixstore)에 로그인해 주세요.
echo   · 'Session이 종료되었거나…' 알림이 뜨면 확인을 누르고 로그인하면 됩니다
echo   · 로그인한 뒤 **창은 닫지 말고 최소화**만 해 두세요
echo.
timeout /t 8 >nul
exit /b 0
