import "server-only";

export type ImageType = "jpeg" | "png" | "webp";
const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.subarray(from, to));

/** Looks at the file's first bytes. The browser's file name and type can be faked. */
export function sniffImage(b: Uint8Array): ImageType | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b[0] === 0x89 && ascii(b, 1, 8) === "PNG\r\n\x1a\n") return "png";
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return "webp";
  return null;
}

/** Width and height from the file header, without decoding the picture. */
export function imageSize(b: Uint8Array): { width: number; height: number } | null {
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  try {
    switch (sniffImage(b)) {
      case "png":
        return { width: view.getUint32(16), height: view.getUint32(20) };
      case "webp": {
        const kind = ascii(b, 12, 16);
        if (kind === "VP8X") return { width: (view.getUint32(24, true) & 0xffffff) + 1, height: ((view.getUint32(26, true) >>> 8) & 0xffffff) + 1 };
        if (kind === "VP8L") {
          const bits = view.getUint32(21, true);
          return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
        }
        return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
      }
      case "jpeg":
        for (let i = 2; i < b.length - 9; ) {
          if (b[i] !== 0xff) return null;
          const marker = b[i + 1]!;
          // Start-of-frame markers hold the size. C4, C8 and CC are something else.
          if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: view.getUint16(i + 5), width: view.getUint16(i + 7) };
          i += 2 + view.getUint16(i + 2);
        }
        return null;
      default:
        return null;
    }
  } catch {
    return null; // cut-off file
  }
}
