# Roll for Font

Tired of staring at the same font all day? Let fate decide.

**Roll for Font** randomly picks a font from your list and slaps it into your
editor. Think of it as a gacha system for your monospace collection.

## Usage

Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`) and run:

> **Roll for Font: Roll**

That's it. Your editor font changes instantly.

## Settings

| Setting | Type | Default | What it does |
|---|---|---|---|
| `rollForFont.fontList` | `string[]` | `[]` | Fonts to roll from. If empty, uses your current `editor.fontFamily` list. |
| `rollForFont.exclusionList` | `string[]` | `[]` | Fonts to never pick (case-insensitive). |
| `rollForFont.fontMap` | `object` | `{}` | Per-font `fontSize` and/or `lineHeight` overrides. |

### Font map example

```json
{
  "rollForFont.fontMap": {
    "Iosevka": { "fontSize": 16, "lineHeight": 24 },
    "Fira Code": { "fontSize": 14 }
  }
}
```

If the chosen font isn't in the map, your original size and line height are
restored automatically.

## License

Apache License 2.0 -- see [LICENSE](LICENSE).
