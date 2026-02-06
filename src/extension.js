const vscode = require("vscode");

/** Guard flag — true while *this* extension is writing to editor config. */
let updatingConfig = false;

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
  // ---- Baseline initialisation ----
  // Capture baseline on first activation if not already stored.
  initBaseline(context);

  // ---- Command: Roll ----
  const rollCmd = vscode.commands.registerCommand(
    "roll-for-font.roll",
    async () => {
      await roll(context);
    },
  );
  context.subscriptions.push(rollCmd);

  // ---- Config change listener ----
  // When the user (not us) changes fontSize / lineHeight, update the baseline.
  const configListener = vscode.workspace.onDidChangeConfiguration((e) => {
    if (updatingConfig) {
      return;
    }
    if (
      e.affectsConfiguration("editor.fontSize") ||
      e.affectsConfiguration("editor.lineHeight")
    ) {
      captureBaseline(context);
    }
  });
  context.subscriptions.push(configListener);
}

// ---------------------------------------------------------------------------
// Baseline helpers
// ---------------------------------------------------------------------------

/**
 * Store the current editor fontSize & lineHeight as the baseline
 * (only if no baseline exists yet).
 */
function initBaseline(context) {
  if (context.globalState.get("baselineFontSize") === undefined) {
    captureBaseline(context);
  }
}

/** Snapshot the current editor fontSize & lineHeight into globalState. */
function captureBaseline(context) {
  const editorCfg = vscode.workspace.getConfiguration("editor");
  context.globalState.update("baselineFontSize", editorCfg.get("fontSize"));
  context.globalState.update("baselineLineHeight", editorCfg.get("lineHeight"));
}

/** Read the stored baseline values. */
function getBaseline(context) {
  return {
    fontSize: context.globalState.get("baselineFontSize"),
    lineHeight: context.globalState.get("baselineLineHeight"),
  };
}

// ---------------------------------------------------------------------------
// Font list helpers
// ---------------------------------------------------------------------------

/**
 * Parse a CSS font-family string into an array of trimmed font names
 * (strips surrounding quotes).
 *
 * E.g. "'Fira Code', Consolas, monospace" → ["Fira Code", "Consolas", "monospace"]
 */
function parseFontFamily(fontFamilyStr) {
  if (!fontFamilyStr) {
    return [];
  }
  return fontFamilyStr
    .split(",")
    .map((f) => f.trim().replace(/^['"]|['"]$/g, ""))
    .filter(Boolean);
}

/**
 * Build the candidate list: extension setting → editor.fontFamily fallback,
 * then remove exclusions (case-insensitive).
 */
function getCandidates() {
  const extCfg = vscode.workspace.getConfiguration("rollForFont");
  let fonts = extCfg.get("fontList", []);

  if (!fonts || fonts.length === 0) {
    const editorCfg = vscode.workspace.getConfiguration("editor");
    fonts = parseFontFamily(editorCfg.get("fontFamily", ""));
  }

  const exclusions = (extCfg.get("exclusionList", []) || []).map((e) =>
    e.toLowerCase(),
  );

  return fonts.filter((f) => !exclusions.includes(f.toLowerCase()));
}

// ---------------------------------------------------------------------------
// Roll
// ---------------------------------------------------------------------------

async function roll(context) {
  const candidates = getCandidates();

  if (candidates.length === 0) {
    vscode.window.showWarningMessage(
      "Roll for Font: No fonts available to roll from!",
    );
    return;
  }

  // Pick a random font.
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];

  // Build new fontFamily string: chosen font first, then the rest as fallbacks.
  const rest = candidates.filter(
    (f) => f.toLowerCase() !== chosen.toLowerCase(),
  );
  const newFontFamily = [chosen, ...rest].map((f) => quoteIfNeeded(f)).join(", ");

  // Look up the font map.
  const extCfg = vscode.workspace.getConfiguration("rollForFont");
  const fontMap = extCfg.get("fontMap", {}) || {};

  // Find entry (case-insensitive key match).
  const mapEntry = findMapEntry(fontMap, chosen);

  const baseline = getBaseline(context);
  const newFontSize =
    mapEntry && mapEntry.fontSize != null ? mapEntry.fontSize : baseline.fontSize;
  const newLineHeight =
    mapEntry && mapEntry.lineHeight != null
      ? mapEntry.lineHeight
      : baseline.lineHeight;

  // Apply all settings inside the guard so the config listener ignores them.
  updatingConfig = true;
  try {
    const editorCfg = vscode.workspace.getConfiguration("editor");
    await editorCfg.update(
      "fontFamily",
      newFontFamily,
      vscode.ConfigurationTarget.Global,
    );
    await editorCfg.update(
      "fontSize",
      newFontSize,
      vscode.ConfigurationTarget.Global,
    );
    await editorCfg.update(
      "lineHeight",
      newLineHeight,
      vscode.ConfigurationTarget.Global,
    );
  } finally {
    updatingConfig = false;
  }

  vscode.window.showInformationMessage(`Roll for Font: ${chosen}`);
}

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------

/** Wrap a font name in quotes if it contains spaces. */
function quoteIfNeeded(name) {
  return /\s/.test(name) ? `'${name}'` : name;
}

/** Case-insensitive lookup in the fontMap object. Returns the value or undefined. */
function findMapEntry(fontMap, fontName) {
  const lower = fontName.toLowerCase();
  for (const key of Object.keys(fontMap)) {
    if (key.toLowerCase() === lower) {
      return fontMap[key];
    }
  }
  return undefined;
}

function deactivate() {}

module.exports = { activate, deactivate };
