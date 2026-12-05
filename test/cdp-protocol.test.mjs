import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createWsFrameDecoder,
  encodeWsFrame,
  isAntigravityMainTarget,
} from '../sidecars/deck/cdp-overlay.mjs';

function buildUnmaskedServerTextFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

test('isAntigravityMainTarget filters out sidecars, devtools, and data URIs', () => {
  assert.equal(
    isAntigravityMainTarget({
      type: 'page',
      title: 'Workspace - Antigravity',
      url: 'https://127.0.0.1:51658/c/ff9e4519-76c9-400c-bd3e-077baf9e35d5',
      webSocketDebuggerUrl: 'ws://127.0.0.1:51656/devtools/page/1',
    }),
    true
  );

  assert.equal(
    isAntigravityMainTarget({
      type: 'iframe',
      title: 'plugin://agy-slash-deck--deck-123/',
      url: 'plugin://agy-slash-deck--deck-123/',
      webSocketDebuggerUrl: 'ws://127.0.0.1:51656/devtools/page/2',
    }),
    false
  );

  assert.equal(
    isAntigravityMainTarget({
      type: 'page',
      title: 'Loading',
      url: 'data:text/html,<html></html>',
      webSocketDebuggerUrl: 'ws://127.0.0.1:51656/devtools/page/3',
    }),
    false
  );
});

test('RFC6455 encoder & decoder handle short, 16-bit extended, and split frames', () => {
  const mask = Buffer.from([0x12, 0x34, 0x56, 0x78]);
  const maskedFrame = encodeWsFrame(0x1, Buffer.from('hello /plan', 'utf8'), mask);
  const decodedMasked = [];
  const dec1 = createWsFrameDecoder({ onText: (txt) => decodedMasked.push(txt) });
  dec1(maskedFrame);
  assert.deepEqual(decodedMasked, ['hello /plan']);

  const bigPayload = '斜杠命令-'.repeat(400); // > 126 bytes (16-bit extended length)
  const bigFrame = buildUnmaskedServerTextFrame(bigPayload);
  const decodedSplit = [];
  const dec2 = createWsFrameDecoder({ onText: (txt) => decodedSplit.push(txt) });
  // 分片喂入模拟 TCP 拆包
  dec2(bigFrame.subarray(0, 7));
  dec2(bigFrame.subarray(7, 100));
  dec2(bigFrame.subarray(100));
  assert.deepEqual(decodedSplit, [bigPayload]);
});
