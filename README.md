# opencode-mascot

A small animated companion for the OpenCode v2 TUI. It appears in the right
sidebar footer, separated from the MCP, Summaries, and Instructions sections.
Its cat sprite reacts to the session lifecycle: idle, working, done, and error.
The PNG is converted to colored terminal blocks; a text fallback appears if the
local art file is missing or unsupported.

## Install

Requires OpenCode v2 and [Bun](https://bun.sh). Clone the repository and install
its dependencies:

```sh
git clone https://github.com/Mufid2225/opencode-mascot.git
cd opencode-mascot
bun install
```

Add the absolute path to the cloned `src` directory to the existing `plugins`
array in `~/.config/opencode/cli.json`. Keep the plugin paths already there and
replace the example path with the location where you cloned the repository:

```json
{
  "plugins": [
    "C:\\path\\to\\opencode-mascot\\src"
  ]
}
```

Restart OpenCode and run `/plugin`; the TUI plugin should appear as
`opencode-mascot`.

## Cat sprite asset

Download the cat sprite sheet from [Elthen's itch.io page](https://elthen.itch.io/2d-pixel-art-cat-sprites) and place `Cat Sprite Sheet.png` in `assets/local/`. The folder is ignored by Git, so the source sheet stays local and is not included in this repository. Each person installing the plugin needs to obtain the asset from the creator.

The asset page permits personal and commercial project use. The creator has also stated that the sprites must not be resold or redistributed, so do not commit the PNG or converted/cropped sprite frames. Credit: [Elthen's Pixel Art Shop](https://elthen.itch.io/2d-pixel-art-cat-sprites).

## License

The plugin code is licensed under MIT; see [LICENSE](LICENSE). The cat sprite is not included and remains subject to its creator's terms.

## Development

```sh
bun install
bun run typecheck
```

The mascot is intentionally a standalone TUI plugin. A future Petdex adapter
could send the same lifecycle states to Petdex's desktop companion, while the
sidebar mascot remains usable on its own.
