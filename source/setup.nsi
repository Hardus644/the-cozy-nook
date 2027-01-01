Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma
Name "The Cozy Nook"
OutFile "out17/The Cozy Nook Setup.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\The Cozy Nook"
BrandingText "The Cozy Nook"
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "WinVer.nsh"
!include "x64.nsh"
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\TheCozyNook"
!define MUI_FINISHPAGE_TITLE "The Cozy Nook is ready"
!define MUI_FINISHPAGE_TEXT "There is an icon on your desktop and in the Start menu. Your library is kept when you update."
!define MUI_FINISHPAGE_RUN "$INSTDIR\The Cozy Nook.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Play now"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
VIProductVersion "1.6.0.0"
VIAddVersionKey "ProductName" "The Cozy Nook"
VIAddVersionKey "FileDescription" "The Cozy Nook Setup"
VIAddVersionKey "FileVersion" "1.6"
VIAddVersionKey "LegalCopyright" ""
!macro CLOSED un
Function ${un}Closed
  again:
  ${If} ${FileExists} "$INSTDIR\The Cozy Nook.exe"
    ClearErrors
    FileOpen $0 "$INSTDIR\The Cozy Nook.exe" a
    ${If} ${Errors}
      MessageBox MB_RETRYCANCEL|MB_ICONINFORMATION "The Cozy Nook is open. Please close the game, then press Retry." /SD IDCANCEL IDRETRY again
      Abort
    ${EndIf}
    FileClose $0
  ${EndIf}
FunctionEnd
!macroend
!insertmacro CLOSED ""
!insertmacro CLOSED "un."
Function .onInit
  ${IfNot} ${RunningX64}
  ${OrIfNot} ${AtLeastWin10}
    MessageBox MB_OK|MB_ICONSTOP "The Cozy Nook needs 64-bit Windows 10 or newer." /SD IDOK
    Abort
  ${EndIf}
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\The Cozy Nook"
FunctionEnd
Section
  Call Closed
  SetOutPath "$INSTDIR"
  File /r "The Cozy Nook/*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\The Cozy Nook.lnk" "$INSTDIR\The Cozy Nook.exe"
  CreateShortcut "$SMPROGRAMS\The Cozy Nook.lnk" "$INSTDIR\The Cozy Nook.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "The Cozy Nook"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "1.6"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\The Cozy Nook.exe"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  WriteRegDWORD HKCU "${KEY}" "EstimatedSize" 320000
SectionEnd
Section "Uninstall"
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\The Cozy Nook"
  Call un.Closed
  Delete "$DESKTOP\The Cozy Nook.lnk"
  Delete "$SMPROGRAMS\The Cozy Nook.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
