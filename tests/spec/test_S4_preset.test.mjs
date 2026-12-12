import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const preset = JSON.parse(
  await readFile(new URL('../../seed/butterfly.json', import.meta.url), 'utf8'),
);

function strokeById(pose, id) {
  const stroke = pose.find((item) => item.id === id);
  assert.ok(stroke, `missing stroke ${id}`);
  return stroke;
}

function assertPointBounds(pose, poseName) {
  for (const stroke of pose) {
    assert.ok(stroke.id.length > 0 && stroke.id.length <= 32, `${poseName}: invalid id`);
    assert.ok(stroke.points.length >= 2 && stroke.points.length <= 256, `${poseName}: invalid topology for ${stroke.id}`);
    for (const [x, y] of stroke.points) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y), `${poseName}: non-finite point in ${stroke.id}`);
      assert.ok(x >= 0 && x <= 640, `${poseName}: x out of bounds in ${stroke.id}`);
      assert.ok(y >= 0 && y <= 480, `${poseName}: y out of bounds in ${stroke.id}`);
    }
  }
}

test('S4 butterfly preset has symmetric folded/open wings and matching topology', () => {
  assert.ok(Array.isArray(preset.a) && Array.isArray(preset.b));
  assert.ok(preset.a.length >= 1 && preset.a.length <= 64);
  assert.ok(preset.b.length >= 1 && preset.b.length <= 64);
  assert.deepEqual(
    preset.a.map(({ id }) => id),
    preset.b.map(({ id }) => id),
    'poses must retain identical ordered stroke IDs',
  );
  assert.equal(new Set(preset.a.map(({ id }) => id)).size, preset.a.length, 'stroke IDs must be unique');

  for (let i = 0; i < preset.a.length; i += 1) {
    assert.equal(preset.a[i].points.length, preset.b[i].points.length, `point count changed for ${preset.a[i].id}`);
  }
  assertPointBounds(preset.a, 'folded pose');
  assertPointBounds(preset.b, 'open pose');

  assert.equal(preset.count, 24);
  assert.equal(preset.easing, 'smooth');
  assert.deepEqual(strokeById(preset.a, 'body'), strokeById(preset.b, 'body'), 'body must stay stationary');

  for (const [leftId, rightId] of [
    ['left-upper-wing', 'right-upper-wing'],
    ['left-lower-wing', 'right-lower-wing'],
  ]) {
    for (const pose of [preset.a, preset.b]) {
      const left = strokeById(pose, leftId);
      const right = strokeById(pose, rightId);
      assert.deepEqual(
        right.points,
        left.points.map(([x, y]) => [640 - x, y]),
        `${rightId} must mirror ${leftId} around the body`,
      );
    }
  }

  const widestX = (pose) => Math.max(...pose.flatMap(({ points }) => points.map(([x]) => Math.abs(x - 320))));
  assert.ok(widestX(preset.b) > widestX(preset.a) * 3, 'open wings must spread clearly wider than folded wings');
});
