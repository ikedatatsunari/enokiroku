// iOS のネイティブ部品が、実際にどの版で入るかを決める（gen-licenses.mjs と fetch-licenses.mjs で共通）。
//   1. ios/Podfile.lock があれば、そこに書かれた版（ビルドで実際に入った版）
//   2. Hermes は node_modules/react-native/sdks の版ファイル、OpenIAP は expo-iap の openiap-versions.json、
//      expo-image の画像部品は expo-image の spm.config.json（作り置きの部品の版）
//   3. どれもなければ scripts/third-party-licenses.json の version（推定の版）
import { existsSync, readFileSync } from 'node:fs';

/** --lock <ファイル> で、ビルドの記録から持ってきた Podfile.lock を指定できる（ios/ はリポジトリに入れないため） */
const i = process.argv.indexOf('--lock');
export const LOCK = i > 0 && process.argv[i + 1] ? process.argv[i + 1] : 'ios/Podfile.lock';

/** Podfile.lock の PODS 欄から「pod の名前 → 版」を読む。ファイルがなければ null */
export function readPodLock(path = LOCK) {
  if (!existsSync(path)) {
    if (path !== 'ios/Podfile.lock') throw new Error(`${path} が見つかりません`);
    return null;
  }
  const pods = new Map();
  let inPods = false;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    if (/^\S/.test(line)) inPods = line.startsWith('PODS:');
    if (!inPods) continue;
    // 「  - SDWebImage/Core (5.21.7):」「  - libwebp (1.6.0)」のような行（依存の行は字下げが深い）
    const m = line.match(/^ {2}- "?([^ "/(]+)(?:\/[^ (]+)?"? \(([^)]+)\)/);
    if (m && !pods.has(m[1])) pods.set(m[1], m[2]);
  }
  return pods;
}

function hermesVersion() {
  for (const f of ['node_modules/react-native/sdks/.hermesv1version', 'node_modules/react-native/sdks/.hermesversion']) {
    if (existsSync(f)) {
      const tag = readFileSync(f, 'utf8').trim();
      if (tag) return tag.replace(/^hermes-v/, '');
    }
  }
  return undefined;
}

/** expo-image は画像の部品（SDWebImage など）を作り置き（prebuilt）で入れるため、Podfile.lock に出てこない。版は spm.config.json にある */
function expoImageVersion(product) {
  // package.json で expo-image を元のコードから組み立てる設定なら、作り置きの版は使われない（CocoaPods の版になる）
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  if ((pkg.expo?.autolinking?.ios?.buildFromSource ?? []).includes('expo-image')) return undefined;
  const f = 'node_modules/expo-image/spm.config.json';
  if (!existsSync(f)) return undefined;
  for (const p of JSON.parse(readFileSync(f, 'utf8')).products ?? []) {
    const hit = (p.spmPackages ?? []).find((x) => x.productName === product);
    if (hit?.version?.exact) return hit.version.exact;
  }
  return undefined;
}

function openiapVersion() {
  const f = 'node_modules/expo-iap/openiap-versions.json';
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).apple : undefined;
}

/** 各部品の版・取ってくる URL・版の出どころを決める */
export function resolveNative(list, lock = readPodLock()) {
  return list.map((e) => {
    let version = e.version;
    let from = '推定';
    const locked = e.pod && lock?.get(e.pod);
    if (locked) {
      version = locked;
      from = 'Podfile.lock';
    } else if (e.versionFrom === 'hermes' && hermesVersion()) {
      version = hermesVersion();
      from = 'react-native/sdks';
    } else if (e.versionFrom === 'expo-image' && expoImageVersion(e.spmProduct)) {
      version = expoImageVersion(e.spmProduct);
      from = 'expo-image';
    } else if (e.versionFrom === 'openiap' && openiapVersion()) {
      version = openiapVersion();
      from = 'expo-iap';
    }
    const tag = e.tag.replaceAll('{version}', version);
    return { ...e, version, tag, from, url: e.url.replaceAll('{tag}', tag) };
  });
}

/** 「1.3.2」のような版を比べる（a が b より古ければ負） */
export function compareVersions(a, b) {
  const pa = String(a).split(/[.-]/).map((x) => parseInt(x, 10) || 0);
  const pb = String(b).split(/[.-]/).map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
  }
  return 0;
}
