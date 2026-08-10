const FULL_TURN = Math.PI * 2
const QUARTER_TURN = Math.PI / 2
const FIRST_AUTHORED_ANGLE = Math.PI / 4
const THREE_DEGREES = Math.PI / 60

export const CAMERA_SNAP_THRESHOLD = THREE_DEGREES * 3

export function normalizeAngle(angle: number) {
  return ((angle + Math.PI) % FULL_TURN + FULL_TURN) % FULL_TURN - Math.PI
}

export function nearestAuthoredView(angle: number) {
  const authored = Math.round((angle - FIRST_AUTHORED_ANGLE) / QUARTER_TURN) * QUARTER_TURN
    + FIRST_AUTHORED_ANGLE
  const delta = normalizeAngle(authored - angle)
  return {
    azimuth: angle + delta,
    delta,
    aligned: Math.abs(delta) <= CAMERA_SNAP_THRESHOLD,
  }
}

export function worldViewReadout(azimuth: number, zoom: number, baseZoom: number) {
  const degrees = ((Math.round(azimuth * 180 / Math.PI) % 360) + 360) % 360
  return {
    azimuth: degrees,
    zoom: Math.max(0.1, zoom / Math.max(0.1, baseZoom)),
    aligned: nearestAuthoredView(azimuth).aligned,
  }
}
