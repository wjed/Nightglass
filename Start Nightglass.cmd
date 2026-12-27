@echo off
setlocal
title Nightglass - Local demo
python "%~dp0serve.py" %*
if errorlevel 1 pause
