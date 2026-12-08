@echo off
rem Maven bootstrap for Windows: downloads Maven 3.9.9 on first run into .mvn\wrapper.
setlocal
set MVN_VERSION=3.9.9
set WRAP_DIR=%~dp0.mvn\wrapper
set MVN_HOME=%WRAP_DIR%\apache-maven-%MVN_VERSION%
if not exist "%MVN_HOME%\bin\mvn.cmd" (
  echo Downloading Maven %MVN_VERSION% ...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; New-Item -ItemType Directory -Force -Path '%WRAP_DIR%' | Out-Null; Invoke-WebRequest -Uri 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/%MVN_VERSION%/apache-maven-%MVN_VERSION%-bin.zip' -OutFile '%WRAP_DIR%\maven.zip'; Expand-Archive -Path '%WRAP_DIR%\maven.zip' -DestinationPath '%WRAP_DIR%' -Force; Remove-Item '%WRAP_DIR%\maven.zip'"
  if errorlevel 1 (
    echo Failed to download Maven. Check your internet connection or install Maven manually.
    exit /b 1
  )
)
call "%MVN_HOME%\bin\mvn.cmd" %*
endlocal
