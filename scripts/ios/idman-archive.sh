#!/usr/bin/env bash
# İdman: iOS uygulamasını paketler ve App Store Connect'e yükler (TestFlight'ta görünür).
#   TEAM_ID=ABCDE12345 scripts/ios/idman-archive.sh            paketle ve yükle
#   TEAM_ID=ABCDE12345 UPLOAD=0 scripts/ios/idman-archive.sh   yalnızca paketle (~/idman-releases/*.ipa)
# Gerekenler (bir kez): Xcode → Settings → Accounts'ta Apple Developer hesabıyla giriş; App Store Connect'te
# dev.ismailozkan.idman paket kimliğiyle uygulama kaydı. İmza Xcode'un otomatik imzalamasıyla
# (-allowProvisioningUpdates): sertifika ve profiller kendiliğinden oluşur. Uzantılar (widget, saat) aynı takımla imzalanır.
set -euo pipefail
: "${TEAM_ID:?Apple Developer Team ID (developer.apple.com → Membership)}"
ROOT=$(cd "$(dirname "$0")/../.." && pwd); OUT=${OUT:-$HOME/idman-releases}; mkdir -p "$OUT"
export DEVELOPER_DIR=${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer} PATH=/opt/homebrew/bin:$PATH LANG=en_US.UTF-8
cd "$ROOT/frontend"
VER=$(sed -n 's/.*MARKETING_VERSION = \([^;]*\);.*/\1/p' ios/App/App.xcodeproj/project.pbxproj | head -1)
BUILD=$(sed -n 's/.*CURRENT_PROJECT_VERSION = \([0-9]*\);.*/\1/p' ios/App/App.xcodeproj/project.pbxproj | head -1)
echo "İdman iOS $VER ($BUILD)"
npm run build:mobile
ARCH="$OUT/idman-$VER-$BUILD.xcarchive"
xcodebuild -workspace ios/App/App.xcworkspace -scheme App -configuration Release -destination 'generic/platform=iOS' \
  -archivePath "$ARCH" DEVELOPMENT_TEAM="$TEAM_ID" CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates archive | grep -E "error:|ARCHIVE (SUCCEEDED|FAILED)"
DEST=$([ "${UPLOAD:-1}" = 0 ] && echo export || echo upload)
PLIST=$(mktemp -t idman-export).plist
cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>$DEST</string>
  <key>teamID</key><string>$TEAM_ID</string>
  <key>signingStyle</key><string>automatic</string>
  <key>uploadSymbols</key><true/>
</dict></plist>
EOF
xcodebuild -exportArchive -archivePath "$ARCH" -exportOptionsPlist "$PLIST" -exportPath "$OUT" -allowProvisioningUpdates | grep -E "error:|EXPORT (SUCCEEDED|FAILED)|Upload"
echo "$([ "$DEST" = upload ] && echo 'App Store Connect’e yüklendi; birkaç dakika sonra TestFlight’ta görünür.' || echo "paket: $OUT")"
