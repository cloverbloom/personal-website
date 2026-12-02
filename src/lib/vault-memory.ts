import type { CheckIn } from "@/data/check-ins";

const BLOCK_BYTES = 32;
const ROW_BYTES = 16;
const ID_OFFSET = 0x14;
const LABEL_WIDTH = 10;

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
  ascii: string;
  fields: VaultMemoryField[];
  rows: [string, string];
  skipAfter: string | null;
};

export type VaultMemoryModel = {
  header: string;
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

function hex8(value: number): string {
  return (value >>> 0).toString(16).padStart(8, "0");
}

function asciiGlyph(value: number): string {
  return value >= 0x20 && value <= 0x7e ? String.fromCharCode(value) : ".";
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

function formatHexGroups(bytes: Uint8Array, offset: number): string {
  const tokens = Array.from({ length: ROW_BYTES }, (_, index) => hexByte(bytes[offset + index] ?? 0));
  return `${tokens.slice(0, 8).join(" ")}  ${tokens.slice(8).join(" ")}`;
}

function formatAscii(bytes: Uint8Array, offset: number): string {
  return Array.from({ length: ROW_BYTES }, (_, index) => asciiGlyph(bytes[offset + index] ?? 0)).join("");
}

function formatLine(label: string, bytes: Uint8Array, offset: number): string {
  return `${label.padEnd(LABEL_WIDTH, " ")}${formatHexGroups(bytes, offset)}  ${formatAscii(bytes, offset)}`;
}

function headerLine(): string {
  const tokens = Array.from({ length: ROW_BYTES }, (_, index) => index.toString(16).toUpperCase().padStart(2, "0"));
  const hex = `${tokens.slice(0, 8).join(" ")}  ${tokens.slice(8).join(" ")}`;
  return `${"reg".padEnd(LABEL_WIDTH, " ")}${hex}  0123456789abcdef`;
}

function memoryTitle(title: string): string {
  return title.replace(/\s*\(\s*\d+\s*m\s*\)\s*$/i, "").trim().toLowerCase();
}

function minutesOf(checkIn: CheckIn): number {
  const match = /(\d+)\s*m\b/i.exec(checkIn.duration ?? "") ?? /\(\s*(\d+)\s*m\s*\)/i.exec(checkIn.title);
  if (!match) return 0;
  const minutes = Number(match[1]);
  if (!Number.isFinite(minutes) || minutes < 0) return 0;
  return Math.min(255, minutes);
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
  // Leave the NUL and the duration byte in front of the video id at 0x14.
  const titleLength = Math.min(titleBytes.length, ID_OFFSET - 2);
  bytes.set(titleBytes.subarray(0, titleLength), 0);
  bytes[titleLength] = 0;
  bytes[titleLength + 1] = minutes & 0xff;

  const idBytes = asciiBytes(videoId).subarray(0, BLOCK_BYTES - ID_OFFSET - 1);
  bytes.set(idBytes, ID_OFFSET);
  const nullAt = ID_OFFSET + idBytes.length;
  if (nullAt < BLOCK_BYTES) bytes[nullAt] = 0;
  return bytes;
}

function skipText(address: number, nextAddress: number): string | null {
  const start = address + BLOCK_BYTES;
  const end = nextAddress - 1;
  if (end < start) return null;
  return `*  ${hex8(start)} .. ${hex8(end)}  skipped`;
}

export function buildVaultMemory(checkIns: readonly CheckIn[]): VaultMemoryModel {
  const encoded = checkIns.map((checkIn, index) => {
    const title = memoryTitle(checkIn.title);
    const minutes = minutesOf(checkIn);
    const videoId = videoIdOf(checkIn.href);
    const bytes = encodeBlock(title, minutes, videoId);
    const address = addressOf(checkIn, checkIn.title);
    const ascii = readCString(bytes);
    const register = `r${String(index).padStart(2, "0")}`;
    const href = videoId ? `https://youtu.be/${videoId}` : checkIn.href;
    const linkLabel = videoId ? `youtu.be/${videoId}` : checkIn.href.replace(/^https?:\/\//, "");
    const storedMinutes = bytes[bytes.indexOf(0) + 1] ?? minutes;

    return {
      id: `check-in-${index}`,
      register,
      href,
      linkLabel,
      ascii,
      address,
      fields: [
        { key: "register", value: register },
        { key: "symbol", value: symbolOf(ascii) },
        { key: "addr", value: `0x${hex8(address)}` },
        { key: "size", value: "20h  (32 bytes)" },
        { key: "duration", value: `${hexByte(storedMinutes)}  \u00b7  ${storedMinutes}m` },
        { key: "type", value: "check-in" },
      ],
      rows: [formatLine(register, bytes, 0), formatLine(" \u00b7", bytes, ROW_BYTES)] as [string, string],
    };
  });

  return {
    header: headerLine(),
    blocks: encoded.map((block, index) => {
      const next = encoded[index + 1];
      return {
        id: block.id,
        register: block.register,
        href: block.href,
        linkLabel: block.linkLabel,
        ascii: block.ascii,
        fields: block.fields,
        rows: block.rows,
        skipAfter: next ? skipText(block.address, next.address) : null,
      };
    }),
  };
}
