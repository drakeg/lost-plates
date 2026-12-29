// Checks an uploaded JPEG and drops its metadata (EXIF can hold the GPS position). Returns null if it isn't one we accept.
export const MAX_BYTES = 700_000, MAX_SIDE = 1600;

export function cleanJpeg(buf) {
  if (buf.length > MAX_BYTES || buf.length < 100 || buf.readUInt16BE(0) !== 0xffd8) return null;
  const keep = [buf.subarray(0, 2)];
  let i = 2, sized = false;
  while (i + 4 <= buf.length) {
    if (buf[i] !== 0xff) return null;
    const m = buf[i + 1], end = i + 2 + buf.readUInt16BE(i + 2);
    if (end > buf.length || end < i + 4) return null;
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) {
      if (end < i + 9) return null;
      const h = buf.readUInt16BE(i + 5), w = buf.readUInt16BE(i + 7);
      if (!w || !h || w > MAX_SIDE || h > MAX_SIDE) return null;
      sized = true;
    }
    if (m === 0xda) return sized ? Buffer.concat([...keep, buf.subarray(i)]) : null;
    // Drop APP1-APP15 and comments, except APP14, which says how colors are stored.
    if (!((m >= 0xe1 && m <= 0xef && m !== 0xee) || m === 0xfe)) keep.push(buf.subarray(i, end));
    i = end;
  }
  return null;
}
