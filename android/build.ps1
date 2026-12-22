$ErrorActionPreference='Stop'
$w=$PSScriptRoot
$sdk='C:\Users\mithu\AppData\Local\Android\Sdk'
$jbr='C:\Program Files\Android\Android Studio\jbr'
$b="$sdk\build-tools\36.0.0"
$platform="$sdk\platforms\android-36\android.jar"
$env:JAVA_HOME=$jbr
$env:PATH="$jbr\bin;$env:PATH"
function Check([string]$step){if($LASTEXITCODE -ne 0){throw "$step failed ($LASTEXITCODE)"}}
foreach($p in @('build\gen','build\classes','build\dex')){ New-Item -ItemType Directory -Path "$w\$p" -Force | Out-Null}
& "$b\aapt2.exe" compile --dir "$w\res" -o "$w\build\resources.zip"; Check "Resource compile"
& "$b\aapt2.exe" link -I $platform --manifest "$w\AndroidManifest.xml" --java "$w\build\gen" -o "$w\build\base.apk" "$w\build\resources.zip"; Check "Resource link"
$java=@(Get-ChildItem "$w\src","$w\build\gen" -Filter *.java -Recurse | Select-Object -ExpandProperty FullName)
& "$jbr\bin\javac.exe" --release 8 -classpath $platform -d "$w\build\classes" $java; Check "Java compile"
& "$jbr\bin\jar.exe" cf "$w\build\classes.jar" -C "$w\build\classes" .; Check "Class package"
& "$b\d8.bat" --lib $platform --min-api 26 --output "$w\build\dex" "$w\build\classes.jar"; Check "Dex compile"
& "$jbr\bin\jar.exe" uf "$w\build\base.apk" -C "$w\build\dex" classes.dex; Check "DEX insertion"
& "$b\zipalign.exe" -f -p 4 "$w\build\base.apk" "$w\build\aligned.apk"; Check "APK alignment"
$passfile="$w\private\pass.dpapi"
$keystore="$w\private\clayver-test-signing.p12"
if(!(Test-Path $keystore)){
    $bytes=New-Object byte[] 32
    [Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
    $password=[Convert]::ToBase64String($bytes)
    $password | ConvertTo-SecureString -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $passfile
    $env:CLAYVER_SIGN_PASS=$password
    & "$jbr\bin\keytool.exe" -genkeypair -keystore $keystore -storetype PKCS12 -alias clayver -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Clayver Android Test" -storepass:env CLAYVER_SIGN_PASS -keypass:env CLAYVER_SIGN_PASS; Check "Signing key generation"
}else{
    $sec=Get-Content -LiteralPath $passfile | ConvertTo-SecureString
    $env:CLAYVER_SIGN_PASS=[Net.NetworkCredential]::new('', $sec).Password
}
try{
    & "$b\apksigner.bat" sign --ks $keystore --ks-key-alias clayver --ks-pass env:CLAYVER_SIGN_PASS --key-pass env:CLAYVER_SIGN_PASS --out "$w\build\Clayver-1.0.0-test.apk" "$w\build\aligned.apk"; Check "APK signature"
}finally{Remove-Item Env:CLAYVER_SIGN_PASS -ErrorAction SilentlyContinue}
& "$b\apksigner.bat" verify --verbose --print-certs "$w\build\Clayver-1.0.0-test.apk"; Check "Signature verification"
& "$b\zipalign.exe" -c -p 4 "$w\build\Clayver-1.0.0-test.apk"; Check "Alignment verification"
& "$b\aapt.exe" dump badging "$w\build\Clayver-1.0.0-test.apk"; Check "Manifest verification"
Get-Item "$w\build\Clayver-1.0.0-test.apk" | Select-Object FullName,Length
Get-FileHash "$w\build\Clayver-1.0.0-test.apk" -Algorithm SHA256
