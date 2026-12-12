function requireInput(valid, message) {
  if (!valid) throw new RangeError(message);
}

function pose(strokes, name) {
  requireInput(Array.isArray(strokes) && strokes.length >= 1 && strokes.length <= 64,
    'Provide 1 to 64 strokes in pose ' + name + '.');
  const ids = new Set();
  return strokes.map(stroke => {
    const {id, points} = stroke ?? {};
    requireInput(typeof id === 'string' && id.length > 0 && [...id].length <= 32 && !ids.has(id),
      'Give each stroke in pose ' + name + ' a unique string ID of 1 to 32 characters.');
    ids.add(id);
    requireInput(Array.isArray(points) && points.length >= 2 && points.length <= 256,
      'Provide 2 to 256 points for each stroke in pose ' + name + '.');
    for (const point of points) {
      requireInput(Array.isArray(point) && point.length === 2 &&
        Number.isFinite(point[0]) && point[0] >= 0 && point[0] <= 640 &&
        Number.isFinite(point[1]) && point[1] >= 0 && point[1] <= 480,
        'Use numeric [x,y] pairs with x from 0 to 640 and y from 0 to 480.');
    }
    return {id, points};
  });
}

export function validateTween(input) {
  const {count, easing} = input ?? {};
  requireInput(Number.isInteger(count) && count >= 1 && count <= 48,
    'Set count to an integer from 1 to 48.');
  requireInput(easing === 'linear' || easing === 'smooth', 'Use linear or smooth easing.');
  const a = pose(input.a, 'A');
  const b = pose(input.b, 'B');
  requireInput(a.length === b.length && a.every((stroke, i) =>
    stroke.id === b[i].id && stroke.points.length === b[i].points.length),
    'Match stroke IDs, order and point counts in both poses.');
  return {a, b, count, easing};
}
