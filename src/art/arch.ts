/** A cusped (multifoil) arch opening, as an SVG path that also works with Path2D. */
export function archPath(x: number, top: number, w: number, bottom: number, spring: number, foils = 9): string {
  const pts: [number, number][] = []
  const h = spring - top
  for (let i = 0; i <= foils; i++) {
    const t = i / foils
    // Pointed profile: two easing quarter-curves meeting at the apex.
    const s = t < 0.5 ? t * 2 : (1 - t) * 2
    const px = w / 2 * (1 - Math.pow(s, 1.7))
    const py = spring - h * Math.pow(Math.sin((s * Math.PI) / 2), 0.92)
    pts.push([t < 0.5 ? x + w / 2 - px : x + w / 2 + px, py])
  }
  let d = `M${x} ${bottom}L${x} ${spring}`
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i]
    const r = Math.hypot(bx - ax, by - ay) * 0.56
    d += `A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${bx.toFixed(2)} ${by.toFixed(2)}`
  }
  return `${d}L${x + w} ${bottom}Z`
}
