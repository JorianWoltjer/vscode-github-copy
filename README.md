# Copy GitHub URL

> [!WARNING]  
> Vibecoded in around 5 minutes, but it saved me some time so may save you some time!

A VS Code extension that adds **Copy GitHub URL** to the context menu so you can copy a GitHub file URL (with optional line selection) from the Explorer, editor tab, or editor area.

## Features

- **Explorer**: Right‑click a file in the sidebar → **Copy GitHub URL**
- **Editor tab**: Right‑click the tab → **Copy GitHub URL**
- **Editor**: Right‑click in the editor → **Copy GitHub URL**

The URL uses the current Git branch (or commit if detached) and the file path. If you have a selection in the active editor for that file, the URL includes a line fragment (e.g. `#L10` or `#L10-L20`) so GitHub opens the file at those lines.

## Requirements

- VS Code 1.85+
- Built-in **Git** extension (enabled by default)
- The file must be inside a Git repository with a GitHub remote (e.g. `origin`)

## Usage

1. Open a workspace that is (or contains) a Git repo with a GitHub remote.
2. Right‑click a file (in Explorer, on its tab, or in the editor) and choose **Copy GitHub URL**.
3. The URL is copied to the clipboard, e.g.  
   `https://github.com/owner/repo/blob/main/src/extension.ts#L10-L20`
4. Paste wherever you need it (browser, chat, issue, etc.).

## How it works

- Resolves the Git repository for the file (via the Git extension).
- Prefers the `origin` remote; otherwise uses the first remote with a URL.
- Converts SSH or HTTPS remote URLs to the GitHub web URL.
- Uses the current branch name, or the commit hash if HEAD is detached.
- If the same file is open and you have a selection, appends `#L<start>-L<end>` (or `#L<n>` for a single line).

## Installation (development)

1. Clone or open this folder in VS Code.
2. Run `npm install` then `npm run compile`.
3. Press F5 to launch a new VS Code window with the extension loaded.
4. In the Extension Development Host window, open a Git repo and use **Copy GitHub URL** from the context menus.
