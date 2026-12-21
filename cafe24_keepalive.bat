@echo off
chcp 65001 >nul
cd /d "%~dp0"

rem 카페24 관리자 로그인 유지 — 작업 스케줄러가 20분마다 부른다 (cafe24_schedule.ps1 이 등록한다).
rem GFA 지켜보기(gfa_watch.bat)와 같은 방식: cmd 로 bat 을 부르고 그 안에서 py 를 쓴다.
rem pyw.exe 를 바로 부르게 했더니 적재 PC 작업 스케줄러가 못 찾았다 (12/21).

set PYTHONIOENCODING=utf-8
py cafe24_keepalive.py >> cafe24-keepalive-detail.log 2>&1
exit /b %errorlevel%
