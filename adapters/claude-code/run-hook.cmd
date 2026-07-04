:<<'__BASH_SECTION__'
@echo off
setlocal enableextensions
rem ============================================================
rem  run-hook.cmd - cross-platform hook launcher (cmd.exe + bash)
rem  Windows: locate bash from Git for Windows, run named hook.
rem  Unix:    the batch block above is a no-op heredoc; the bash
rem           block below resolves the dir and execs the hook.
rem ============================================================
set "HOOK=%~1"
set "SCRIPT_DIR=%~dp0"
set "SCRIPT_DIR=%SCRIPT_DIR:~0,-1%"

set "BASH_EXE="
for %%P in ("%ProgramFiles%\Git\bin\bash.exe" "%ProgramFiles(x86)%\Git\bin\bash.exe" "%LOCALAPPDATA%\Programs\Git\bin\bash.exe") do (
  if exist "%%~P" set "BASH_EXE=%%~P"
)

if "%BASH_EXE%"=="" (
  rem No bash available on Windows - exit silently, never break the session.
  exit /b 0
)

"%BASH_EXE%" "%SCRIPT_DIR%\%HOOK%" %2 %3 %4 %5 %6 %7 %8 %9
exit /b %errorlevel%
__BASH_SECTION__
#!/usr/bin/env bash
if [ -z "${BASH_VERSION:-}" ]; then
  command -v bash >/dev/null 2>&1 && exec bash "$0" "$@"
fi
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOOK="${1:-}"
if [ -z "$HOOK" ] || [ ! -f "$SCRIPT_DIR/$HOOK" ]; then
  exit 0
fi
shift
exec bash "$SCRIPT_DIR/$HOOK" "$@"
