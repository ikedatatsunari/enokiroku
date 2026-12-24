import { test } from 'node:test';
import assert from 'node:assert/strict';

import { applyVoiceChange, removesSavedVoice, savedVoice } from '../src/lib/voice-file.ts';

const io = (fail = false) => {
  const log: string[] = [];
  return {
    log,
    store: (tmp: string) => {
      if (fail) throw new Error('保存できない');
      log.push(`store ${tmp}`);
      return 'voice/new.m4a';
    },
    remove: (uri?: string) => void log.push(`remove ${uri}`),
  };
};
const old = { voiceUri: 'voice/old.m4a', voiceSec: 5 };

test('録り直した声は、新しい声を保存してから古い声を消す', () => {
  const x = io();
  assert.deepEqual(applyVoiceChange(old, { uri: 'cache/rec.m4a', sec: 8, temp: true }, x), { voiceUri: 'voice/new.m4a', voiceSec: 8 });
  assert.deepEqual(x.log, ['store cache/rec.m4a', 'remove voice/old.m4a']);
});

test('新しい声の保存に失敗したら、古い声は消さない', () => {
  const x = io(true);
  assert.throws(() => applyVoiceChange(old, { uri: 'cache/rec.m4a', sec: 8, temp: true }, x), /保存できない/);
  assert.deepEqual(x.log, []);
});

test('声を外したら古い声を消し、変えていなければそのまま', () => {
  const x = io();
  assert.deepEqual(applyVoiceChange(old, undefined, x), { voiceUri: undefined, voiceSec: undefined });
  assert.deepEqual(x.log, ['remove voice/old.m4a']);
  const y = io();
  assert.deepEqual(applyVoiceChange(old, { uri: 'voice/old.m4a', sec: 5 }, y), old);
  assert.deepEqual(y.log, []);
});

test('保存済みの声があって録り直しを録音していないときだけ、消してよいか確かめる', () => {
  assert.equal(removesSavedVoice(old, undefined), true);
  assert.equal(removesSavedVoice(old, { uri: 'voice/old.m4a', sec: 5 }), false);
  assert.equal(removesSavedVoice(old, { uri: 'cache/rec.m4a', sec: 8, temp: true }), false);
  assert.equal(removesSavedVoice({}, undefined), false);
});

test('キャンセルで戻した保存済みの声は、そのまま保存すると何も消さず、確認も出ない', () => {
  const back = savedVoice(old);
  assert.deepEqual(back, { uri: 'voice/old.m4a', sec: 5 });
  assert.equal(removesSavedVoice(old, back), false);
  const x = io();
  assert.deepEqual(applyVoiceChange(old, back, x), old);
  assert.deepEqual(x.log, []);
  assert.equal(savedVoice({}), undefined);
});
