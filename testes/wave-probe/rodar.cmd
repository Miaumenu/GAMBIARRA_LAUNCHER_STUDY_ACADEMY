@echo off
rem Compila e roda o teste. Saida em %TEMP%\wave-probe. Requer Visual Studio 2022 (C++) e Windows SDK 10.0.26100.
setlocal
set "SRC=%~dp0"
set "OUT=%TEMP%\wave-probe"
set "DXC=C:\Program Files (x86)\Windows Kits\10\bin\10.0.26100.0\x64\dxc.exe"
if not exist "%OUT%" mkdir "%OUT%"
call "C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat" >nul || exit /b 1

for %%W in (0 1) do (
  call :cs ingenuo 64 0 %%W || exit /b 1
  call :cs meia    32 0 %%W || exit /b 1
  call :cs pareado 64 1 %%W || exit /b 1
)
cl /nologo /std:c++17 /EHsc /O2 /W3 "%SRC%probe.cpp" /Fo"%OUT%\probe.obj" /Fe"%OUT%\probe.exe" d3d12.lib dxgi.lib || exit /b 1
"%OUT%\probe.exe" "%OUT%" || exit /b 1

"%DXC%" -nologo -T cs_6_0 -E main -Fo "%OUT%\descritor.cso" "%SRC%descritor.hlsl" || exit /b 1
cl /nologo /std:c++17 /EHsc /O2 /W3 "%SRC%descritor.cpp" /Fo"%OUT%\descritor.obj" /Fe"%OUT%\descritor.exe" d3d12.lib dxgi.lib || exit /b 1
"%OUT%\descritor.exe" "%OUT%"
exit /b %errorlevel%

:cs
set SUF=alu
if "%4"=="1" set SUF=wave
"%DXC%" -nologo -T cs_6_0 -E main -D THREADS=%2 -D PAIRED=%3 -D WAVEHEAVY=%4 -Fo "%OUT%\%1_%SUF%.cso" "%SRC%wave.hlsl"
exit /b %errorlevel%
