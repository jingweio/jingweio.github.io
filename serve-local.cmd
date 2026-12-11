@echo off
rem Local preview server for Windows: runs ./serve-local.sh inside WSL Ubuntu.
rem Fixed address: http://localhost:4000  (live reload on 35729). Stop with Ctrl-C.
rem Usage: serve-local.cmd   (from PowerShell: .\serve-local.cmd)
rem This never touches the live site.
wsl.exe -d Ubuntu-24.04 --cd "%~dp0." --exec bash ./serve-local.sh %*
