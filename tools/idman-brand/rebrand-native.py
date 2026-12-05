#!/usr/bin/env python3
"""İdman: telefon projelerinde ve web kabuğunda openGym'in görünen her izini İdman'a çevirir.

Yeniden çalıştırılabilir (ana projeden güncelleme alındıktan sonra da): yapılmış bir değişikliği bozmaz.
  python3 tools/idman-brand/rebrand-native.py [--dry]

Ne değişir:
  - Kimlikler: iOS paket kimlikleri ch.opengym.app → dev.ismailozkan.idman (uzantılar, saat, App Group dahil),
    Android applicationId ch.duartesantos.opengym → dev.ismailozkan.idman (namespace ve Java paketleri
    görünmediği için aynı kalır), Capacitor appId.
  - Bağlantılar: opengym.ch uygulama bağlantıları (NFC, rutin paylaşımı) → idman.ismailozkan.dev.
  - Görünen metinler: iOS .strings ve .xcstrings, plist <string> değerleri, Swift'te cümle ya da ekranda
    gösterilen dizgeler; Android strings.xml değerleri, Java/Kotlin'de cümle dizgeleri; index.html ve public/.
Ne değişmez: yorumlar, sınıf ve tanımlayıcı adları (OpenGymToday gibi), dosya yolları, iç anahtarlar.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FE = os.path.join(ROOT, 'frontend')
DRY = '--dry' in sys.argv
NAME = 'İdman'
DOMAIN = 'idman.ismailozkan.dev'
SKIP_DIRS = {'build', 'Pods', 'node_modules', '.gradle', 'DerivedData', 'public'}  # public/ (web kopyası) ayrıca

BACK = {'e': 'a', 'i': 'ı', 'ö': 'o', 'ü': 'u'}
def harmonise(suf):
    ki = suf.endswith('ki') and len(suf) > 2
    body = suf[:-2] if ki else suf
    return ''.join(BACK.get(c, c) for c in body) + ('ki' if ki else '')

def name_text(s):
    """Bir metindeki openGym sözcüğünü İdman yapar (Türkçe ekler ünlü uyumuyla); bağlantılara dokunmaz."""
    s = re.sub(r"(?<![\w./@-])openGym(['’])([a-zçğıöşü]+)", lambda m: NAME + m.group(1) + (m.group(2) if m.group(2) == 's' else harmonise(m.group(2))), s)
    s = re.sub(r"(?<![\w./@-])openGym(?![\w/]|\.[a-z])", NAME, s)
    s = re.sub(r"(?<![\w./@-])openGym(?=[^\W\d_A-Z])", NAME, s)                       # openGymet, openGyms
    s = re.sub(r"(^|[\s«»„“\"'(])([^\s/.:]+)/openGym(?![\w/])", lambda m: m.group(1) + m.group(2) + '/' + NAME, s)  # Dokumente/openGym
    s = re.sub(r"(?<![\w./@:-])opengym(?![\w./:-])", NAME, s, flags=re.I)              # Watchにopengymが
    return re.sub(r"(?<![\w.-])opengym\.ch(?!\w)", DOMAIN, s, flags=re.I)

changed = {}
def write(path, old, new):
    if old != new:
        changed[os.path.relpath(path, ROOT)] = changed.get(os.path.relpath(path, ROOT), 0) + 1
        if not DRY:
            open(path, 'w', encoding='utf-8').write(new)

def walk(base, exts):
    for d, dirs, files in os.walk(base):
        dirs[:] = [x for x in dirs if x not in SKIP_DIRS and not x.startswith('.')]
        for f in files:
            if f.endswith(exts):
                yield os.path.join(d, f)

def read(p):
    return open(p, encoding='utf-8').read()

# —— 1. kimlikler ——
for p in walk(os.path.join(FE, 'ios'), ('.pbxproj', '.entitlements', '.plist', '.swift', '.xcconfig', '.sh', '.json', '.yml', '.rb')):
    s = read(p); n = s.replace('ch.opengym.app', 'dev.ismailozkan.idman').replace('ch.opengym.', 'dev.ismailozkan.idman.')
    n = n.replace('applinks:opengym.ch', 'applinks:' + DOMAIN)
    write(p, s, n)
for p in [os.path.join(FE, 'android/app/build.gradle'), os.path.join(FE, 'android/wear/build.gradle')]:
    s = read(p); write(p, s, re.sub(r'applicationId "ch\.duartesantos\.opengym"', 'applicationId "dev.ismailozkan.idman"', s))
p = os.path.join(FE, 'capacitor.config.json'); s = read(p); write(p, s, s.replace('"appId": "ch.duartesantos.opengym"', '"appId": "dev.ismailozkan.idman"'))
p = os.path.join(FE, 'android/app/src/main/AndroidManifest.xml'); s = read(p); write(p, s, s.replace('android:host="opengym.ch"', 'android:host="' + DOMAIN + '"'))

# —— 2. iOS görünen metinler ——
for p in walk(os.path.join(FE, 'ios'), ('.strings', '.stringsdict')):
    # yorum satırlarına dokunma: kullanıcı görmez ve üretici betikler (ios/ci/*-strings.mjs) onları yeniden yazar
    s = read(p); write(p, s, '\n'.join(l if l.lstrip().startswith(('/*', '//', '*')) else name_text(l) for l in s.split('\n')))
for p in walk(os.path.join(FE, 'ios'), ('.xcstrings',)):
    s = read(p); write(p, s, name_text(s))
for p in walk(os.path.join(FE, 'ios'), ('.plist',)):
    s = read(p); write(p, s, re.sub(r'<string>([^<]*)</string>', lambda m: '<string>' + name_text(m.group(1)) + '</string>', s))
SHOWN = re.compile(r'Text\(|configurationDisplayName|\.description\(|jobName|LocalizedStringResource|NSLocalizedString|title:|String\(localized')
def code_literals(s, shown_line):
    out = []
    for line in s.split('\n'):
        t = line.lstrip()
        if t.startswith(('//', '*', '/*')):
            out.append(line); continue
        code, sep, comment = line.partition(' //')
        def lit(m):
            body = m.group(1)
            return '"' + (name_text(body) if (' ' in body or shown_line(code)) else body) + '"'
        out.append(re.sub(r'"((?:[^"\\]|\\.)*)"', lit, code) + sep + comment)
    return '\n'.join(out)
for p in walk(os.path.join(FE, 'ios'), ('.swift',)):
    s = read(p); write(p, s, code_literals(s, lambda c: bool(SHOWN.search(c))))

# —— 3. Android görünen metinler ——
for p in walk(os.path.join(FE, 'android'), ('strings.xml',)):
    s = read(p); write(p, s, re.sub(r'(<string[^>]*>)([^<]*)(</string>)', lambda m: m.group(1) + name_text(m.group(2)) + m.group(3), s))
for p in walk(os.path.join(FE, 'android'), ('.java', '.kt')):
    if '/test/' in p or '/androidTest/' in p: continue
    s = read(p); write(p, s, code_literals(s, lambda c: bool(re.search(r'setContentTitle|setContentText|setTicker|NotificationChannel\(|setName\(|Toast\.', c))))

# —— 3b. iOS metin tabloları (Siri, widget, saat): .strings dosyaları bunlardan üretilir ——
for p in walk(os.path.join(FE, 'ios', 'ci'), ('-strings.mjs',)):
    s = read(p); out = []
    for line in s.split('\n'):
        if line.lstrip().startswith(('//', '*', '/*')): out.append(line); continue
        out.append(re.sub(r"('(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\")", lambda m: name_text(m.group(1)), line))
    write(p, s, '\n'.join(out))

# —— 4. web kabuğu ——
for p in [os.path.join(FE, 'index.html')] + [os.path.join(FE, 'public', f) for f in os.listdir(os.path.join(FE, 'public')) if f.endswith(('.html', '.json', '.webmanifest', '.txt', '.xml'))]:
    s = read(p); write(p, s, name_text(s).replace('https://opengym.ch', 'https://' + DOMAIN))

for k, v in sorted(changed.items()):
    print(('(deneme) ' if DRY else '') + k)
print(len(changed), 'dosya', '(değişmedi, --dry)' if DRY else 'güncellendi')
