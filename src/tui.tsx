/** @jsxImportSource @opentui/solid */
import { existsSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { NativeImage } from "@opentui/core"
import { Plugin } from "@opencode/plugin/tui"
import { createSignal, For, Show } from "solid-js"
import { rgbaToCellRows, type PixelRun } from "./raster.ts"
import { stripPngColorProfile } from "./png.ts"

type Mood = "idle" | "working" | "done" | "error"
type Event = { data?: { sessionID?: string } }
type Animation = { row: number; frames: number }
type SpriteFrame = PixelRun[][]

const FRAME_SIZE = 32
const OUTPUT_WIDTH = 24
const OUTPUT_HEIGHT = 24
const TICK_MS = 125
const ANIMATION: Record<Mood, Animation> = {
  idle: { row: 0, frames: 4 },
  // The upright pawing loop reads as a busy cat and stays visually close to
  // the idle pose; the horizontal movement rows look flattened in the sidebar.
  working: { row: 7, frames: 6 },
  done: { row: 8, frames: 8 },
  error: { row: 9, frames: 8 },
}
const FALLBACK: Record<Mood, readonly string[]> = {
  idle: ["  .----.", " ( o.o )", "  |___|"],
  working: ["  .----.", " ( o.o )", "  /|\\  "],
  done: ["  .----.", " ( ^.^ )", "  |___|"],
  error: ["  .----.", " ( x.x )", "  |___|"],
}
const LABEL: Record<Mood, string> = {
  idle: "istirahat",
  working: "lagi kerja...",
  done: "beres!",
  error: "kaget!",
}

function loadSpriteFrames(path: string): Record<Mood, SpriteFrame[]> {
  const sheet = NativeImage.decode(stripPngColorProfile(readFileSync(path)))
  try {
    const result = {} as Record<Mood, SpriteFrame[]>
    for (const mood of Object.keys(ANIMATION) as Mood[]) {
      const { row, frames } = ANIMATION[mood]
      result[mood] = Array.from({ length: frames }, (_, column) => {
        const cropped = sheet.extract({
          left: column * FRAME_SIZE,
          top: row * FRAME_SIZE,
          width: FRAME_SIZE,
          height: FRAME_SIZE,
        })
        try {
          const resized = cropped.resize({ width: OUTPUT_WIDTH, height: OUTPUT_HEIGHT, kernel: "nearest" })
          try {
            return rgbaToCellRows(resized.raw().data, resized.width, resized.height)
          } finally {
            resized.dispose()
          }
        } finally {
          cropped.dispose()
        }
      })
    }
    return result
  } finally {
    sheet.dispose()
  }
}

export default Plugin.define({
  id: "opencode-mascot",
  setup(context) {
    const sourceFile = fileURLToPath(import.meta.url)
    const spritePath = join(dirname(sourceFile), "..", "assets", "local", "Cat Sprite Sheet.png")
    const hasSprite = existsSync(spritePath)
    let spriteFrames: Record<Mood, SpriteFrame[]> | undefined
    if (hasSprite) {
      try {
        spriteFrames = loadSpriteFrames(spritePath)
      } catch (error) {
        console.warn("opencode-mascot: could not prepare the local cat sprite", error)
      }
    }
    const [tick, setTick] = createSignal(0)
    const [moods, setMoods] = createSignal<Record<string, Mood>>({})
    const timers = new Map<string, ReturnType<typeof setTimeout>>()

    const setMood = (sessionID: string | undefined, mood: Mood) => {
      if (!sessionID) return
      setMoods((current) => ({ ...current, [sessionID]: mood }))
    }

    const showFeedback = (sessionID: string, mood: Mood) => {
      const previous = timers.get(sessionID)
      if (previous) clearTimeout(previous)
      setMood(sessionID, mood)
      timers.set(sessionID, setTimeout(() => {
        setMood(sessionID, "idle")
        timers.delete(sessionID)
      }, 1800))
    }

    const stops = [
      context.data.on("session.execution.started", (event: Event) => {
        const id = event.data?.sessionID
        if (!id) return
        const previous = timers.get(id)
        if (previous) clearTimeout(previous)
        timers.delete(id)
        setMood(id, "working")
      }),
      context.data.on("session.execution.succeeded", (event: Event) => {
        const id = event.data?.sessionID
        if (id) showFeedback(id, "done")
      }),
      context.data.on("session.execution.failed", (event: Event) => {
        const id = event.data?.sessionID
        if (id) showFeedback(id, "error")
      }),
      context.data.on("session.execution.interrupted", (event: Event) => {
        const id = event.data?.sessionID
        if (id) showFeedback(id, "idle")
      }),
    ]

    const ticker = setInterval(() => setTick((value) => value + 1), TICK_MS)
    context.ui.slot({
      prepend: "sidebar.footer",
      render: ({ sessionID }) => {
        const frameNumber = tick()
        const running = context.data.session.status(sessionID) === "running"
        const mood: Mood = running ? "working" : (moods()[sessionID] ?? "idle")
        const animation = ANIMATION[mood]
        const column = frameNumber % animation.frames
        const spriteFrame = spriteFrames?.[mood][column]
        const fallbackFrame = mood === "working" && frameNumber % 2 === 0
          ? ["  .----.", " ( o.o )", "  \\|/  "]
          : FALLBACK[mood]

        return (
          <box flexDirection="column" marginLeft={-2} paddingTop={1}>
            <Show when={spriteFrame} fallback={
              <box flexDirection="column">
                <text wrapMode="none" fg={mood === "error" ? "red" : "cyan"}>{fallbackFrame[0]}</text>
                <text wrapMode="none" fg={mood === "error" ? "red" : "cyan"}>{fallbackFrame[1]}</text>
                <text wrapMode="none" fg={mood === "error" ? "red" : "cyan"}>{fallbackFrame[2]}</text>
              </box>
            }>
              <For each={spriteFrame}>
                {(row) => (
                  <text wrapMode="none">
                    <For each={row}>{(run) => <span style={{ fg: run.fg, bg: run.bg }}>{run.text}</span>}</For>
                  </text>
                )}
              </For>
            </Show>
            <text wrapMode="none">{`  ${LABEL[mood]}`}</text>
          </box>
        )
      },
    })

    return () => {
      clearInterval(ticker)
      for (const stop of stops) stop()
      for (const timer of timers.values()) clearTimeout(timer)
      timers.clear()
    }
  },
})
