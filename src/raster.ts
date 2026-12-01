export interface PixelRun {
  text: string
  fg?: string
  bg?: string
}

const visibleColor = (red: number, green: number, blue: number): string => {
  const spread = Math.max(red, green, blue) - Math.min(red, green, blue)
  if (spread < 18) {
    // Lift the sheet's near-black outline so it remains visible on a dark TUI.
    const gray = Math.min(255, Math.round(54 + (red + green + blue) / 3 * 0.78))
    return `#${gray.toString(16).padStart(2, "0").repeat(3)}`
  }
  return `#${[red, green, blue].map((value) => value.toString(16).padStart(2, "0")).join("")}`
}

/** Converts two source pixels into one reliably renderable terminal cell. */
export function rgbaToCellRows(pixels: Uint8Array, width: number, height: number): PixelRun[][] {
  const rows: PixelRun[][] = []
  const opaque = (index: number) => pixels[index + 3] >= 128
  const color = (index: number) => visibleColor(pixels[index], pixels[index + 1], pixels[index + 2])

  for (let y = 0; y + 1 < height; y += 2) {
    const runs: PixelRun[] = []
    for (let x = 0; x < width; x++) {
      const topIndex = (y * width + x) * 4
      const bottomIndex = ((y + 1) * width + x) * 4
      const topVisible = opaque(topIndex)
      const bottomVisible = opaque(bottomIndex)
      const run: PixelRun = !topVisible && !bottomVisible
        ? { text: " " }
        : topVisible && bottomVisible
          ? { text: "▀", fg: color(topIndex), bg: color(bottomIndex) }
          : topVisible
            ? { text: "▀", fg: color(topIndex) }
            : { text: "▄", fg: color(bottomIndex) }

      const previous = runs[runs.length - 1]
      if (previous && previous.fg === run.fg && previous.bg === run.bg) previous.text += run.text
      else runs.push(run)
    }
    rows.push(runs)
  }
  return rows
}
