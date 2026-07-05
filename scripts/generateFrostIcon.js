const fs = require('fs');
const zlib = require('zlib');
const width = 1024;
const height = 1024;
const data = Buffer.alloc(width * height * 4);

function setPixel(x, y, r, g, b, a) {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = (y * width + x) * 4;
    data[idx] = r;
    data[idx + 1] = g;
    data[idx + 2] = b;
    data[idx + 3] = a;
}

function blendPixel(x, y, r, g, b, a) {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = (y * width + x) * 4;
    const da = a / 255;
    const ia = 1 - da;
    data[idx] = Math.round(r * da + data[idx] * ia);
    data[idx + 1] = Math.round(g * da + data[idx + 1] * ia);
    data[idx + 2] = Math.round(b * da + data[idx + 2] * ia);
    data[idx + 3] = 255;
}

function distToSegment(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const wx = px - x1;
    const wy = py - y1;
    const c1 = vx * wx + vy * wy;
    if (c1 <= 0) return Math.hypot(px - x1, py - y1);
    const c2 = vx * vx + vy * vy;
    if (c2 <= c1) return Math.hypot(px - x2, py - y2);
    const t = c1 / c2;
    const projx = x1 + vx * t;
    const projy = y1 + vy * t;
    return Math.hypot(px - projx, py - projy);
}

function drawLine(x1, y1, x2, y2, thickness, color, alpha) {
    const minx = Math.floor(Math.min(x1, x2) - thickness);
    const maxx = Math.ceil(Math.max(x1, x2) + thickness);
    const miny = Math.floor(Math.min(y1, y2) - thickness);
    const maxy = Math.ceil(Math.max(y1, y2) + thickness);
    for (let y = Math.max(0, miny); y < Math.min(height, maxy); y++) {
        for (let x = Math.max(0, minx); x < Math.min(width, maxx); x++) {
            const d = distToSegment(x + 0.5, y + 0.5, x1, y1, x2, y2);
            if (d <= thickness / 2) blendPixel(x, y, ...color, alpha);
        }
    }
}

function drawCircle(cx, cy, radius, thickness, color, alpha) {
    const minx = Math.floor(cx - radius - thickness);
    const maxx = Math.ceil(cx + radius + thickness);
    const miny = Math.floor(cy - radius - thickness);
    const maxy = Math.ceil(cy + radius + thickness);
    for (let y = Math.max(0, miny); y < Math.min(height, maxy); y++) {
        for (let x = Math.max(0, minx); x < Math.min(width, maxx); x++) {
            const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
            if (Math.abs(d - radius) <= thickness / 2) blendPixel(x, y, ...color, alpha);
        }
    }
}

function crc32(buf) {
    const table = crc32.table || (crc32.table = (() => {
        const t = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
            let c = i;
            for (let k = 0; k < 8; k++) c = ((c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1);
            t[i] = c >>> 0;
        }
        return t;
    })());
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

function writeChunk(type, chunkData) {
    const typeBuf = Buffer.from(type, 'ascii');
    const length = Buffer.alloc(4);
    length.writeUInt32BE(chunkData.length, 0);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, chunkData])), 0);
    return Buffer.concat([length, typeBuf, chunkData, crc]);
}

const bg1 = [18, 58, 110];
const bg2 = [44, 138, 222];
for (let y = 0; y < height; y++) {
    const t = y / (height - 1);
    const r = Math.round(bg1[0] * (1 - t) + bg2[0] * t);
    const g = Math.round(bg1[1] * (1 - t) + bg2[1] * t);
    const b = Math.round(bg1[2] * (1 - t) + bg2[2] * t);
    for (let x = 0; x < width; x++) {
        setPixel(x, y, r, g, b, 255);
    }
}

const cx = width / 2;
const cy = height / 2;
const outerRadius = 340;
const armThickness = 36;
const white = [243, 250, 255];
const alpha = 255;
const angles = [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3];
angles.forEach((angle) => {
    const x1 = cx + Math.cos(angle) * 60;
    const y1 = cy + Math.sin(angle) * 60;
    const x2 = cx + Math.cos(angle) * outerRadius;
    const y2 = cy + Math.sin(angle) * outerRadius;
    drawLine(x1, y1, x2, y2, armThickness, white, alpha);
    const midx = cx + Math.cos(angle) * (outerRadius * 0.7);
    const midy = cy + Math.sin(angle) * (outerRadius * 0.7);
    const perp = angle + Math.PI / 2;
    const sideLen = 140;
    drawLine(midx, midy, midx + Math.cos(perp) * sideLen, midy + Math.sin(perp) * sideLen, 26, white, alpha);
    drawLine(midx, midy, midx - Math.cos(perp) * sideLen, midy - Math.sin(perp) * sideLen, 26, white, alpha);
});
for (let r = 0; r <= 70; r += 18) {
    drawCircle(cx, cy, 56 + r, 8, white, alpha);
}
for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const x = cx + Math.cos(angle) * 240;
    const y = cy + Math.sin(angle) * 240;
    drawCircle(x, y, 24, 24, white, alpha);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(width, 0);
ihdr.writeUInt32BE(height, 4);
ihdr[8] = 8;
ihdr[9] = 6;
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;
const raw = Buffer.alloc((width * 4 + 1) * height);
for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    data.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, y * width * 4 + width * 4);
}
const compressed = zlib.deflateSync(raw, { level: 9 });
const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    writeChunk('IHDR', ihdr),
    writeChunk('IDAT', compressed),
    writeChunk('IEND', Buffer.alloc(0)),
]);
if (!fs.existsSync('assets')) fs.mkdirSync('assets');
fs.writeFileSync('assets/icon.png', png);
fs.writeFileSync('assets/adaptive-icon.png', png);
console.log('Generated assets/icon.png and assets/adaptive-icon.png');
