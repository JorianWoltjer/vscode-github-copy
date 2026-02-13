import * as vscode from "vscode";
import * as path from "path";

interface GitExtensionExport {
  getAPI(version: 1): {
    getRepository(uri: vscode.Uri): { rootUri: vscode.Uri; state: { HEAD?: { name?: string; commit?: string }; remotes: { name: string; fetchUrl?: string; pushUrl?: string }[] } } | null;
  };
}

export function activate(context: vscode.ExtensionContext): void {
  const disposable = vscode.commands.registerCommand(
    "githubCopy.copyUrl",
    async (resourceUri?: vscode.Uri | vscode.Uri[]) => {
      const uri = resolveTargetUri(resourceUri);
      if (!uri) {
        vscode.window.showWarningMessage("Copy GitHub URL: No file selected. Open a file or right‑click a file in the Explorer.");
        return;
      }

      const filePath = uri.fsPath;
      if (!filePath) {
        vscode.window.showWarningMessage("Copy GitHub URL: Could not resolve file path.");
        return;
      }

      const git = await getGitApi();
      if (!git) {
        vscode.window.showErrorMessage("Copy GitHub URL: Git extension is not available.");
        return;
      }

      const repo = git.getRepository(uri);
      if (!repo) {
        vscode.window.showErrorMessage("Copy GitHub URL: File is not in a Git repository.");
        return;
      }

      const remoteUrl = getPreferredRemoteUrl(repo.state.remotes);
      if (!remoteUrl) {
        vscode.window.showErrorMessage("Copy GitHub URL: No remote with a URL found (e.g. origin).");
        return;
      }

      const webUrl = gitRemoteToGitHubWebUrl(remoteUrl);
      if (!webUrl) {
        vscode.window.showErrorMessage("Copy GitHub URL: Remote is not a GitHub repository.");
        return;
      }

      const branchOrCommit = repo.state.HEAD?.name ?? repo.state.HEAD?.commit ?? "HEAD";
      const rootPath = repo.rootUri.fsPath;
      const relativePath = path.relative(rootPath, filePath).replace(/\\/g, "/");

      const lineFragment = getLineFragment(uri);
      const url = buildBlobUrl(webUrl, branchOrCommit, relativePath, lineFragment);

      await vscode.env.clipboard.writeText(url);
      vscode.window.showInformationMessage("GitHub URL copied to clipboard.");
    }
  );

  context.subscriptions.push(disposable);
}

function resolveTargetUri(resourceUri?: vscode.Uri | vscode.Uri[]): vscode.Uri | undefined {
  if (resourceUri instanceof vscode.Uri) {
    return resourceUri;
  }
  if (Array.isArray(resourceUri) && resourceUri.length > 0 && resourceUri[0] instanceof vscode.Uri) {
    return resourceUri[0];
  }
  return vscode.window.activeTextEditor?.document.uri;
}

function getPreferredRemoteUrl(
  remotes: { name: string; fetchUrl?: string; pushUrl?: string }[]
): string | undefined {
  const origin = remotes.find((r) => r.name === "origin");
  const url = origin?.fetchUrl ?? origin?.pushUrl;
  if (url) return url;
  const first = remotes.find((r) => r.fetchUrl ?? r.pushUrl);
  return first?.fetchUrl ?? first?.pushUrl;
}

function gitRemoteToGitHubWebUrl(remote: string): string | null {
  let normalized = remote.trim();
  if (normalized.endsWith(".git")) {
    normalized = normalized.slice(0, -4);
  }
  const sshMatch = normalized.match(/^git@([^:]+):(.+)$/);
  if (sshMatch) {
    const [, host, repoPath] = sshMatch;
    return `https://${host}/${repoPath}`;
  }
  if (normalized.startsWith("http://") || normalized.startsWith("https://")) {
    return normalized;
  }
  return null;
}

function getLineFragment(fileUri: vscode.Uri): string | undefined {
  const editor = vscode.window.activeTextEditor;
  if (!editor || !editor.selection || !editor.document.uri.fsPath) return undefined;
  if (editor.selection.isEmpty) return undefined;
  if (path.normalize(editor.document.uri.fsPath) !== path.normalize(fileUri.fsPath)) {
    return undefined;
  }
  const { start, end } = editor.selection;
  const startLine = start.line + 1;
  // If end is at column 0 of the next line (e.g. triple-click), no character on that line is selected
  let endLine = end.line + 1;
  if (end.character === 0 && end.line > start.line) {
    endLine -= 1; // Don't include the next line in the selection if only cursor is there
  }
  if (startLine === endLine) {
    return `#L${startLine}`;
  }
  return `#L${startLine}-L${endLine}`;
}

function buildBlobUrl(
  baseWebUrl: string,
  branchOrCommit: string,
  relativePath: string,
  lineFragment?: string
): string {
  const base = baseWebUrl.replace(/\/?$/, "");
  const encodedPath = relativePath.split("/").map(encodeURIComponent).join("/");
  const url = `${base}/blob/${encodeURIComponent(branchOrCommit)}/${encodedPath}`;
  return lineFragment ? `${url}${lineFragment}` : url;
}

async function getGitApi(): Promise<ReturnType<GitExtensionExport["getAPI"]> | undefined> {
  const ext = vscode.extensions.getExtension<GitExtensionExport>("vscode.git");
  if (!ext) return undefined;
  try {
    if (!ext.isActive) await ext.activate();
    return ext.exports?.getAPI(1) ?? undefined;
  } catch {
    return undefined;
  }
}

export function deactivate(): void { }
