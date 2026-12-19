@echo off
setlocal
pushd "%~dp0"
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $dest=Join-Path ([Environment]::GetFolderPath('Desktop')) 'discordbot'; if(Test-Path -LiteralPath $dest){throw 'Desktop discordbot already exists. No files copied.'}; New-Item -ItemType Directory -Path $dest | Out-Null; foreach($name in @('index.js','game.js','commands.js','state.js','package.json','README.md','COMMANDS.md','.env.example','.gitignore','test','Copy-to-Desktop.cmd')){Copy-Item -LiteralPath $name -Destination $dest -Recurse -Force}; Write-Host ('Copied to '+$dest); Invoke-Item -LiteralPath $dest"
popd
pause
