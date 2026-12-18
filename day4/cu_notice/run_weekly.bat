@echo off
rem 이 파일이 있는 폴더에서 실행합니다. python 경로가 다르면 PY 를 바꾸세요.
cd /d "%~dp0"
set PY=python
echo ===== %date% %time% ===== >> log.txt
"%PY%" collect.py >> log.txt 2>&1 || exit /b 1
"%PY%" report.py  >> log.txt 2>&1
