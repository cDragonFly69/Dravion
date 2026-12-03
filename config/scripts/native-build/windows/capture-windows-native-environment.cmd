@echo off
chcp 65001 >nul
call "%TAVRO_WINDOWS_VSDEVCMD%" -no_logo -arch=%TAVRO_WINDOWS_NATIVE_ARCH% -host_arch=%TAVRO_WINDOWS_NATIVE_ARCH%
if errorlevel 1 exit /b 1
echo TAVRO_WINDOWS_NATIVE_ENVIRONMENT
set
