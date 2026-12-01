/**
 * Remove optional PNG color-profile chunks before handing the image to OpenTUI.
 * Some embedded profiles (including the creator's cat sheet) are rejected by
 * OpenTUI's native image decoder. Pixel data and transparency are unchanged.
 */
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10]
const COLOR_PROFILE_CHUNKS = new Set(["iCCP", "cHRM", "gAMA", "sRGB", "cICP", "mDCv", "cLLi"])

export function stripPngColorProfile(source: Uint8Array): Uint8Array {
  if (source.length < 8 || !PNG_SIGNATURE.every((byte, index) => source[index] === byte)) return source

  const chunks: Uint8Array[] = [source.subarray(0, 8)]
  let offset = 8
  while (offset + 12 <= source.length) {
    const length = new DataView(source.buffer, source.byteOffset + offset, 4).getUint32(0)
    const end = offset + 12 + length
    if (end > source.length) return source

    const type = String.fromCharCode(
      source[offset + 4],
      source[offset + 5],
      source[offset + 6],
      source[offset + 7],
    )
    if (!COLOR_PROFILE_CHUNKS.has(type)) chunks.push(source.subarray(offset, end))
    offset = end
    if (type === "IEND") break
  }

  const size = chunks.reduce((total, chunk) => total + chunk.length, 0)
  const normalized = new Uint8Array(size)
  let cursor = 0
  for (const chunk of chunks) {
    normalized.set(chunk, cursor)
    cursor += chunk.length
  }
  return normalized
}
