// Reads and writes 8-bit greyscale PNG files: enough for the terrain images and for tests that check them.
import { crc32, deflateSync, inflateSync } from "node:zlib";

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const FILTERS = 5;

/** What PNG row filter `filter` expects from the pixels to the left, above and above left. */
function predict(filter, left, up, corner) {
  if (filter === 1) return left;
  if (filter === 2) return up;
  if (filter === 3) return (left + up) >> 1;
  if (filter !== 4) return 0;
  const toLeft = Math.abs(up - corner);
  const toUp = Math.abs(left - corner);
  const toCorner = Math.abs(left + up - 2 * corner);
  return toLeft <= toUp && toLeft <= toCorner ? left : toUp <= toCorner ? up : corner;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const [length, checksum] = [data.length, crc32(body)].map((value) => {
    const bytes = Buffer.alloc(4);
    bytes.writeUInt32BE(value);
    return bytes;
  });
  return Buffer.concat([length, body, checksum]);
}

export function encodeGray(width, height, pixels) {
  if (pixels.length !== width * height) throw new RangeError("Pixels must fill the image.");
  const stride = width + 1;
  const filtered = Array.from({ length: FILTERS }, () => Buffer.alloc(stride * height));
  const adaptive = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const costs = filtered.map((rows, filter) => {
      let cost = 0;
      rows[y * stride] = filter;
      for (let x = 0; x < width; x += 1) {
        const at = y * width + x;
        const left = x ? pixels[at - 1] : 0;
        const up = y ? pixels[at - width] : 0;
        const value = (pixels[at] - predict(filter, left, up, x && y ? pixels[at - width - 1] : 0)) & 255;
        rows[y * stride + 1 + x] = value;
        cost += Math.min(value, 256 - value);
      }
      return cost;
    });
    filtered[costs.indexOf(Math.min(...costs))].copy(adaptive, y * stride, y * stride, (y + 1) * stride);
  }
  const [smallest] = [adaptive, ...filtered].map((rows) => deflateSync(rows, { level: 9, memLevel: 9 })).sort((a, b) => a.length - b.length);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  return Buffer.concat([SIGNATURE, chunk("IHDR", header), chunk("IDAT", smallest), chunk("IEND", Buffer.alloc(0))]);
}

export function decodeGray(file) {
  if (!file.subarray(0, 8).equals(SIGNATURE)) throw new TypeError("Not a PNG file.");
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  if (file[24] !== 8 || file[25] !== 0 || file[28] !== 0) throw new TypeError("Only 8-bit greyscale PNG files without interlacing are supported.");
  const data = [];
  for (let at = 8; at < file.length; at += 12 + file.readUInt32BE(at)) {
    if (file.toString("latin1", at + 4, at + 8) === "IDAT") data.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
  }
  const rows = inflateSync(Buffer.concat(data));
  const pixels = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const filter = rows[y * (width + 1)];
    for (let x = 0; x < width; x += 1) {
      const at = y * width + x;
      const left = x ? pixels[at - 1] : 0;
      const up = y ? pixels[at - width] : 0;
      pixels[at] = rows[y * (width + 1) + 1 + x] + predict(filter, left, up, x && y ? pixels[at - width - 1] : 0);
    }
  }
  return { width, height, pixels };
}
