import type { CheckIn } from "@/data/check-ins";

const BLOCK_BYTES = 32;
const ID_OFFSET = 0x14;
const DURATION_OFFSET = 0x10;
const DURATION_BYTES = 2;

const MONTHS: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

export type VaultMemoryField = {
  key: string;
  value: string;
};

export type VaultMemoryBlock = {
  id: string;
  register: string;
  href: string;
  linkLabel: string;
  /** Full check-in title shown on the memory row. */
  title: string;
  ascii: string;
  /** Repeated hex of this entry, clipped in the row as visual filler. */
  filler: string;
  fields: VaultMemoryField[];
};

export type VaultMemoryModel = {
  blocks: VaultMemoryBlock[];
};

export const MEMORY_NOTES = [
  "bytes 00..0f  title + nul",
  "bytes 10      duration",
  "bytes 14..1f  video id",
] as const;

function hexByte(value: number): string {
  return (value & 0xff).toString(16).padStart(2, "0");
}

/** Enough repeats to paint a wide row; CSS clips whatever does not fit. */
function fillerFromBytes(bytes: Uint8Array): string {
  const line = Array.from(bytes, (value) => hexByte(value)).join(" ");
  return `${line} `.repeat(16).trimEnd();
}

function hex8(value: number): string {
  return (value >>> 0).toString(16).padStart(8, "0");
}

function asciiBytes(text: string): Uint8Array {
  const codes: number[] = [];
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code >= 0x20 && code <= 0x7e) codes.push(code);
  }
  return Uint8Array.from(codes);
}

function readCString(bytes: Uint8Array, offset = 0): string {
  let out = "";
  for (let index = offset; index < bytes.length; index += 1) {
    const value = bytes[index] ?? 0;
    if (value === 0) break;
    if (value >= 0x20 && value <= 0x7e) out += String.fromCharCode(value);
  }
  return out;
}

function memoryTitle(title: string): string {
  return title.replace(/\s*\(\s*\d+\s*m\s*\)\s*$/i, "").trim().toLowerCase();
}

function minutesOf(checkIn: CheckIn): number {
  const match = /(\d+)\s*m\b/i.exec(checkIn.duration ?? "") ?? /\(\s*(\d+)\s*m\s*\)/i.exec(checkIn.title);
  if (!match) return 0;
  const minutes = Number(match[1]);
  if (!Number.isFinite(minutes) || minutes < 0) return 0;
  return Math.min(0xffff, minutes);
}

function packAddress(month: number, day: number): number {
  if (month < 1 || month > 12 || day < 1 || day > 31) return 0;
  const monthText = String(month).padStart(2, "0");
  const dayText = String(day).padStart(2, "0");
  return Number.parseInt(`${monthText}${dayText}00`, 16);
}

function addressOf(checkIn: CheckIn, title: string): number {
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(checkIn.date ?? "");
  if (iso) return packAddress(Number(iso[2]), Number(iso[3]));

  const named = /([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,|\s)+(\d{4})/.exec(title);
  if (!named) return 0;
  const month = MONTHS[named[1]?.toLowerCase() ?? ""];
  if (!month) return 0;
  return packAddress(month, Number(named[2]));
}

function symbolOf(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function videoIdOf(href: string): string {
  try {
    const url = new URL(href);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return url.pathname.split("/").filter(Boolean)[0] ?? "";
    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      const fromQuery = url.searchParams.get("v");
      if (fromQuery) return fromQuery;
      const parts = url.pathname.split("/").filter(Boolean);
      const marker = parts.findIndex((part) => part === "embed" || part === "shorts" || part === "live");
      if (marker >= 0 && parts[marker + 1]) return parts[marker + 1] ?? "";
    }
  } catch {
    return "";
  }
  return "";
}

function encodeBlock(title: string, minutes: number, videoId: string): Uint8Array {
  const bytes = new Uint8Array(BLOCK_BYTES);
  const titleBytes = asciiBytes(title);
  // Title stays in 00..0f, including its NUL. The duration slot starts at 0x10.
  const titleLength = Math.min(titleBytes.length, DURATION_OFFSET - 1);
  bytes.set(titleBytes.subarray(0, titleLength), 0);
  bytes[titleLength] = 0;

  // Big-endian minutes, zero-padded to the field width. Bytes after that stay 00.
  let remaining = minutes & 0xffff;
  for (let index = DURATION_BYTES - 1; index >= 0; index -= 1) {
    bytes[DURATION_OFFSET + index] = remaining & 0xff;
    remaining >>= 8;
  }

  const idBytes = asciiBytes(videoId).subarray(0, BLOCK_BYTES - ID_OFFSET - 1);
  bytes.set(idBytes, ID_OFFSET);
  const nullAt = ID_OFFSET + idBytes.length;
  if (nullAt < BLOCK_BYTES) bytes[nullAt] = 0;
  return bytes;
}

function durationHex(bytes: Uint8Array): string {
  return Array.from({ length: DURATION_BYTES }, (_, index) => hexByte(bytes[DURATION_OFFSET + index] ?? 0)).join(" ");
}

function durationMinutes(bytes: Uint8Array): number {
  let minutes = 0;
  for (let index = 0; index < DURATION_BYTES; index += 1) {
    minutes = (minutes << 8) | (bytes[DURATION_OFFSET + index] ?? 0);
  }
  return minutes;
}

export function buildVaultMemory(checkIns: readonly CheckIn[]): VaultMemoryModel {
  return {
    blocks: checkIns.map((checkIn, index) => {
      const title = memoryTitle(checkIn.title);
      const minutes = minutesOf(checkIn);
      const videoId = videoIdOf(checkIn.href);
      const bytes = encodeBlock(title, minutes, videoId);
      const address = addressOf(checkIn, checkIn.title);
      const ascii = readCString(bytes);
      const register = `r${String(index).padStart(2, "0")}`;
      const href = videoId ? `https://youtu.be/${videoId}` : checkIn.href;
      const linkLabel = videoId ? `youtu.be/${videoId}` : checkIn.href.replace(/^https?:\/\//, "");
      return {
        id: `check-in-${index}`,
        register,
        href,
        linkLabel,
        title,
        ascii,
        filler: fillerFromBytes(bytes),
        fields: [
          { key: "register", value: register },
          { key: "date", value: checkIn.date ?? "" },
          { key: "symbol", value: symbolOf(ascii) },
          { key: "addr", value: `0x${hex8(address)}` },
          { key: "size", value: "20h  (32 bytes)" },
          { key: "duration", value: `${durationHex(bytes)}  \u00b7  ${durationMinutes(bytes)}m` },
          { key: "type", value: "check-in" },
        ],
      };
    }),
  };
}
