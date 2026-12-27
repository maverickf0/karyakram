Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
appDir = fso.GetParentFolderName(WScript.ScriptFullName)
psScript = fso.BuildPath(appDir, "launch-karyakram-suchi.ps1")

' Window style 0 = completely hidden (no PowerShell or CMD flash!)
shell.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & psScript & """", 0, False
