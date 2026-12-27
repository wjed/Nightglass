@echo off
setlocal
title Nightglass - Live case review
python "%~dp0serve.py" --live %*
if errorlevel 1 pause
