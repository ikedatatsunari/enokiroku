import { test } from 'node:test';
import assert from 'node:assert/strict';

import { ipaWebpProblem, webpVersionFromDisasm } from '../scripts/check-ipa-webp.mjs';

// 12月25日のビルド（run3）の SDWebImageWebPCoder.framework から取った実物
const run3 = `
000000000000c0ac <_WebPGetDecoderVersion>:
    c0ac: 52802000     	mov	w0, #0x100              ; =256
    c0b0: 72a00020     	movk	w0, #0x1, lsl #16
    c0b4: d65f03c0     	ret`;

test('アプリの中の版の数を読む', () => {
  assert.equal(webpVersionFromDisasm(run3), '1.1.0');
  assert.equal(webpVersionFromDisasm('mov\tw0, #0x600\nmovk\tw0, #0x1, lsl #16\nret'), '1.6.0');
  assert.equal(webpVersionFromDisasm('ret'), null);
});

test('古い libwebp や読めない版があれば失敗、すべて新しければ通る', () => {
  assert.match(ipaWebpProblem([{ file: 'Frameworks/W.framework/W', version: '1.1.0' }]) ?? '', /1\.1\.0/);
  assert.notEqual(ipaWebpProblem([{ file: 'app', version: null }]), null);
  assert.equal(ipaWebpProblem([{ file: 'Frameworks/W.framework/W', version: '1.6.0' }]), null);
  assert.equal(ipaWebpProblem([]), null);
});
