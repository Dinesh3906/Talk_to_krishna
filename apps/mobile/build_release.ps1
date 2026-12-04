$ErrorActionPreference = 'Stop'

$env:GRADLE_USER_HOME = 'D:\.gradle'
$env:ANDROID_HOME = 'C:\Users\chala\AppData\Local\Android\Sdk'
$env:JAVA_HOME = 'C:\Program Files\Microsoft\jdk-17.0.18.8-hotspot'
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:PATH"

$appJson = Get-Content 'd:\talk to krisna\apps\mobile\app.json' | ConvertFrom-Json
$version = $appJson.expo.version
$versionCode = $appJson.expo.android.versionCode

Set-Location -Path 'd:\talk to krisna\apps\mobile\android'

$apk = 'd:\talk to krisna\apps\mobile\android\app\build\outputs\apk\release\app-release.apk'
$aab = 'd:\talk to krisna\apps\mobile\android\app\build\outputs\bundle\release\app-release.aab'
$rootApk = 'd:\talk to krisna\talk-to-krishna.apk'
$rootAab = 'd:\talk to krisna\talk-to-krishna-release.aab'
$releaseApk = "d:\talk to krisna\releases\talk-to-krishna-v$version-b$versionCode.apk"
$releaseAab = "d:\talk to krisna\releases\talk-to-krishna-v$version-b$versionCode.aab"

if (Test-Path $apk) { Remove-Item -Path $apk -Force -ErrorAction SilentlyContinue }
if (Test-Path $aab) { Remove-Item -Path $aab -Force -ErrorAction SilentlyContinue }
if (Test-Path $rootApk) { Remove-Item -Path $rootApk -Force -ErrorAction SilentlyContinue }
if (Test-Path $rootAab) { Remove-Item -Path $rootAab -Force -ErrorAction SilentlyContinue }
if (Test-Path $releaseApk) { Remove-Item -Path $releaseApk -Force -ErrorAction SilentlyContinue }
if (Test-Path $releaseAab) { Remove-Item -Path $releaseAab -Force -ErrorAction SilentlyContinue }

Write-Host "=== Building Talk to Krishna v$version (versionCode: $versionCode) ==="
Write-Host "=== Starting assembleRelease for Native Android APK ==="
& .\gradlew.bat -g D:\.gradle --project-cache-dir D:\.gradle\project-cache assembleRelease --console=plain

Write-Host "=== Starting bundleRelease for Google Play Store AAB ==="
& .\gradlew.bat -g D:\.gradle --project-cache-dir D:\.gradle\project-cache bundleRelease --console=plain

Write-Host "=== Verifying Built Artifacts ==="

if (Test-Path $apk) {
    Copy-Item -Path $apk -Destination $rootApk -Force
    Copy-Item -Path $apk -Destination $releaseApk -Force
    $apkItem = Get-Item $rootApk
    Write-Host "SUCCESS: Release APK generated at $rootApk and $releaseApk ($([math]::Round($apkItem.Length/1MB,2)) MB)"
} else {
    Write-Error "ERROR: APK not found at $apk"
}

if (Test-Path $aab) {
    Copy-Item -Path $aab -Destination $rootAab -Force
    Copy-Item -Path $aab -Destination $releaseAab -Force
    $aabItem = Get-Item $rootAab
    Write-Host "SUCCESS: Release AAB generated at $rootAab and $releaseAab ($([math]::Round($aabItem.Length/1MB,2)) MB)"
} else {
    Write-Error "ERROR: AAB not found at $aab"
}

Write-Host "=== Checking Certificate Fingerprints on Generated Bundle ==="
& "$env:JAVA_HOME\bin\keytool.exe" -printcert -jarfile $rootAab | Select-String -Pattern "SHA1:|SHA256:|Owner:"

Write-Host "=== Checking for Connected Android Devices ==="
$devices = & "$env:ANDROID_HOME\platform-tools\adb.exe" devices
if ($devices -match 'ZD222MB89X') {
    Write-Host "Deploying to connected Motorola Moto g64 5G (ZD222MB89X)..."
    & "$env:ANDROID_HOME\platform-tools\adb.exe" -s ZD222MB89X install -r $rootApk
    & "$env:ANDROID_HOME\platform-tools\adb.exe" -s ZD222MB89X shell am start -n com.talktokrishna.ai/.MainActivity
} elseif ($devices -match '\tdevice') {
    Write-Host "Deploying to connected device..."
    & "$env:ANDROID_HOME\platform-tools\adb.exe" install -r $rootApk
    & "$env:ANDROID_HOME\platform-tools\adb.exe" shell am start -n com.talktokrishna.ai/.MainActivity
} else {
    Write-Host "No ADB device connected. Skipping physical device deployment."
}

Write-Host "=== Build Completed Successfully! ==="

