// İdman: the openGym fork's brand, applied where text reaches the screen.
//
// The locale packs and the source strings keep saying "openGym" so that upstream changes merge
// without conflicts in 11,000 lines; t() and tn() pass every shown string through rebrand().
// Links stay untouched (github.com/DuarteSantos8/openGym, opengym.ch): only the bare word, not
// part of a URL, a path or an identifier, becomes the app's name.
//
// The AGPL notices (the app is openGym by Duarte Santos, changed) are in Settings → About →
// Open-source licences (components/Licenses.jsx), which do not go through rebrand().

export const APP_NAME = 'İdman'
export const UPSTREAM_CREDIT = 'İdman, Duarte Santos tarafından geliştirilen açık kaynak openGym projesine dayanır (GNU AGPL v3.0).'
export const SOURCE_URL = 'https://github.com/isotech07/idman-app'
/** Shown in Settings and About; the openGym version it is built on stays internal (__APP_VERSION__). */
export const IDMAN_VERSION = '1.0.0'
export const DEVELOPER = 'İsmail ÖZKAN'

// "openGym" as a word: not preceded by a slash, dot or word character (URLs, paths, identifiers)
// and not followed by a word character, slash or a dot that starts a domain (opengym.ch).
const WORD = /(?<![\w./@-])openGym(?![\w/]|\.[a-z])/g

// Turkish suffixes follow vowel harmony: the packs wrote them after "Gym" (front vowels:
// openGym'de, openGym'i, openGym'in), "İdman" ends in a back vowel (İdman'da, İdman'ı, İdman'ın).
// The "-ki" suffix never harmonises (İdman'daki).
const SUFFIX = /(?<![\w./@-])openGym(['’])([a-zçğıöşü]+)/g
const BACK: Record<string, string> = { e: 'a', i: 'ı', ö: 'o', ü: 'u' }
function harmonise(suffix: string): string {
  const ki = suffix.endsWith('ki') && suffix.length > 2
  const body = ki ? suffix.slice(0, -2) : suffix
  return body.replace(/[eiöü]/g, c => BACK[c] ?? c) + (ki ? 'ki' : '')
}

// Off under vitest: upstream's own tests read the shown text and expect "openGym"; keeping them
// untouched keeps upstream merges free of conflicts. brand.test.ts checks brandText() directly.
const ACTIVE = (import.meta as unknown as { env?: { MODE?: string } }).env?.MODE !== 'test'

// Names the user can see outside the app's screens: files in Documents and the Files app, the
// backup folder, the links the app writes and shares. openGym's in its own tests (ACTIVE off).
export const BRAND_ON = ACTIVE
export const FILE_PREFIX = ACTIVE ? 'idman' : 'opengym'
export const FOLDER = ACTIVE ? APP_NAME : 'openGym'
export const SITE = ACTIVE ? 'idman.ismailozkan.dev' : 'opengym.ch'
/** Links written before the rename still open. */
export const OLD_SITE = 'opengym.ch'
/** Guides the app links to (self-hosting, MCP, Garmin, Wear OS, WebDAV …): İdman's help pages on its
 * own site (they come with the site); openGym's docs in its own tests. Paths keep the docs' file names. */
export const DOCS_BASE = ACTIVE ? `https://${SITE}/yardim/#` : 'https://github.com/DuarteSantos8/openGym/blob/main'

export function rebrand(s: string): string {
  return ACTIVE ? brandText(s) : s
}

export function brandText(s: string): string {
  if (typeof s !== 'string' || !/opengym/i.test(s)) return s
  return s.replace(SUFFIX, (_m, ap, suf) => APP_NAME + ap + (suf === 's' ? suf : harmonise(suf))).replace(WORD, APP_NAME)
    // a suffix written straight on (Hungarian openGymet, Swedish openGyms): the name, the suffix kept
    .replace(/(?<![\w./@-])openGym(?=\p{Ll})/gu, APP_NAME)
    // the backup folder, in any language's Documents (Dokumente/openGym), never inside a link
    .replace(/(^|[\s«»„“"'(])([^\s/.:]+)\/openGym(?![\w/])/gu, (_m, pre, dir) => pre + dir + '/' + APP_NAME)
    // the name in lower case inside other scripts (Japanese: Watchにopengymが)
    .replace(/(?<![\w./@:-])opengym(?![\w./:-])/gi, APP_NAME)
    // the site, as the app now names it
    .replace(/(?<![\w.-])opengym\.ch(?!\w)/gi, 'idman.ismailozkan.dev')
}
