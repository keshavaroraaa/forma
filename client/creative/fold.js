import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
const { sin, cos, PI } = Math;
// Each page follows the same closed spine. The section turns halfway per lap.
export function fold(count = 27, steps = 240) {
  const positions = [],
    colors = [],
    indices = [];
  const section = [
    [-0.58, -0.009],
    [0.58, -0.009],
    [0.59, 0],
    [0.58, 0.009],
    [-0.58, 0.009],
    [-0.59, 0],
  ];
  for (let page = 0; page < count; page++) {
    const offset = (page / (count - 1) - 0.5) * 0.92;
    for (let i = 0; i <= steps; i++) {
      const t = (i * 2 * PI) / steps;
      const angle = t * 0.5 + 0.49 * sin(2 * t + 0.6) + 0.5;
      const center = new Vector3(
        1.25 * cos(t),
        1.14 * sin(t),
        0.52 * sin(2 * t - 0.7),
      );
      const radial = new Vector3(cos(t), sin(t), 0);
      const tangent = new Vector3(
        -1.25 * sin(t),
        1.14 * cos(t),
        1.04 * cos(2 * t - 0.7),
      ).normalize();
      const up = new Vector3().crossVectors(radial, tangent).normalize();
      radial.crossVectors(tangent, up);
      for (let j = 0; j < section.length; j++) {
        const [width, h] = section[j],
          height = h + offset;
        const p = center
          .clone()
          .addScaledVector(radial, width * cos(angle) - height * sin(angle))
          .addScaledVector(up, width * sin(angle) + height * cos(angle));
        const n = positions.length / 3;
        positions.push(...p.toArray());
        const light =
          j === 2 || j === 5
            ? 1
            : page === 0 || page === count - 1
              ? 0.83
              : 0.21;
        colors.push(light * 0.83, light * 0.9, light);
        if (i) {
          const next = j === 5 ? n - 5 : n + 1;
          indices.push(n - 6, next - 6, n, n, next - 6, next);
        }
      }
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(positions, 3));
  shape.setAttribute("color", new Float32BufferAttribute(colors, 3));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  shape.rotateX(0.65);
  shape.rotateY(-0.45);
  shape.rotateZ(0.78);
  shape.center();
  return shape;
}
