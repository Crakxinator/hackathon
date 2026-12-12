// Pure interpolation core (contract: docs/contracts/frameflow.md). Expects validated input.
const EASINGS = {
  linear: (t) => t,
  smooth: (t) => t * t * (3 - 2 * t),
};

const copyPose = (pose) =>
  pose.map(({ id, points }) => ({ id, points: points.map(([x, y]) => [x, y]) }));

export function tween({ a, b, count, easing }) {
  const ease = EASINGS[easing];
  const frames = [copyPose(a)];
  for (let i = 1; i <= count; i++) {
    const u = ease(i / (count + 1));
    frames.push(
      a.map(({ id, points }, s) => ({
        id,
        points: points.map(([ax, ay], p) => {
          const [bx, by] = b[s].points[p];
          return [ax + (bx - ax) * u, ay + (by - ay) * u];
        }),
      })),
    );
  }
  frames.push(copyPose(b));
  return { frames };
}
