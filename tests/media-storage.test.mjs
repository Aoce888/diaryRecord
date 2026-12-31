import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { storeImage, MediaError, MAX_IMAGE_BYTES } from '../src/lib/media-storage.ts';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lL8AAAAASUVORK5CYII=', 'base64');

test('stores original bytes under the authenticated user and preserves the public path', async () => {
  const root = await mkdtemp(join(tmpdir(), 'diary-media-'));
  try {
    const options = { bytes: png, userId: 'user-1', subDir: 'photos', temporaryAvatar: false, root, publicUrl: 'https://cdn.rfcode.top/' };
    const first = await storeImage(options);
    const second = await storeImage(options);
    assert.match(first.key, /^public\/diaryRecord\/user-1\/photos\/[^/]+\.png$/);
    assert.equal(first.url, `https://cdn.rfcode.top/${first.key}`);
    assert.deepEqual(await readFile(join(root, first.key)), png);
    assert.notEqual(first.key, second.key);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('rejects anonymous photos, traversal, executable files and oversize content before writing', async () => {
  const root = await mkdtemp(join(tmpdir(), 'diary-media-'));
  const options = { bytes: png, userId: 'user-1', subDir: 'photos', temporaryAvatar: false, root, publicUrl: 'https://cdn.rfcode.top' };
  try {
    for (const [overrides, status] of [
      [{ userId: null }, 401],
      [{ userId: '../other' }, 401],
      [{ subDir: '../../other' }, 400],
      [{ bytes: Buffer.from('<svg onload="alert(1)"></svg>') }, 415],
      [{ bytes: Buffer.alloc(MAX_IMAGE_BYTES + 1) }, 413],
      [{ root: '' }, 503],
    ]) {
      await assert.rejects(storeImage({ ...options, ...overrides }), error => error instanceof MediaError && error.status === status);
    }
    assert.deepEqual(await readdir(root), []);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('registration can upload a temporary avatar and use a preview public URL', async () => {
  const root = await mkdtemp(join(tmpdir(), 'diary-media-'));
  try {
    const result = await storeImage({ bytes: png, userId: null, subDir: 'avatars', temporaryAvatar: true, root, publicUrl: 'https://find.rfcode.top/diary/media' });
    assert.match(result.key, /^public\/diaryRecord\/temp\/avatars\//);
    assert.equal(result.url, `https://find.rfcode.top/diary/media/${result.key}`);
  } finally { await rm(root, { recursive: true, force: true }); }
});
