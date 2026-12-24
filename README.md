<h1 align="center">
    Arturo for VS Code
</h1>

<p align="center">
<i>First-class editing, running, and package management support directly inside your favorite text editor.</i>
<br>
<br><br>
<img 
    alt="Arturo logo" 
    width="20" 
    src="https://github.com/arturo-lang/arturo/raw/master/docs/images/logo.png#gh-light-mode-only"
/>
<img 
    alt="Arturo logo" 
    width="20" 
    src="https://github.com/arturo-lang/arturo/raw/master/docs/images/logo-lightgray.png#gh-dark-mode-only" 
/>
<br>
<b>~ CODE IS ART ~</b>
</p>

<p align="center">
    <img alt="GitHub License" src="https://img.shields.io/github/license/arturo-lang/vscode-extension?style=flat-square"> <img alt="Visual Studio Marketplace Downloads" src="https://img.shields.io/visual-studio-marketplace/d/drkameleon.arturo?style=flat-square&label=Downloads%20on%20VS%20Code&labelColor=blue&color=black&cacheSeconds=30&link=https%3A%2F%2Fmarketplace.visualstudio.com%2Fitems%3FitemName%3Ddrkameleon.arturo">
</p>

## Requirements
- VS Code 1.52.0 or newer
- Arturo available on your PATH (used for running, bundling, REPL, and package commands)

See how to install Arturo on our [official website](https://arturo-lang.io/).

## Highlights
- Syntax highlighting for Arturo files.
- Distinct file icons (gray for code, purple for tests/config) supporting both light and dark themes.
- Ready-to-use snippets for core language constructs (arithmetic, collections, logic, IO, numbers, strings, types, and more)
- One-click run of the active file, with diagnostics for runtime errors.
- Built-in REPL launcher and bundler workflow.
- Integrated package manager commands (install, uninstall, list, remote, update all).
- Quick links to documentation and a prefilled issue reporter.

### Commands
You can find these in the Command Palette (<kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>P</kbd>) under "Arturo:". The run-current command also appears in the editor title bar for Arturo files.

| Command | Purpose |
| --- | --- |
| Arturo: Open REPL | Launch an Arturo REPL in a new terminal |
| Arturo: Run File | Choose any `.art` file in the workspace and run it with diagnostics |
| Arturo: Run Current File | Run the active Arturo file; saves unsaved edits and surfaces errors inline |
| Arturo: Bundle File | Pick a script and produce a bundled executable (optional custom output name) |
| Arturo: Manage Packages | Install, Uninstall, Update and Open Documentation of Packages |
| Arturo: Open Documentation | Open the Arturo's Documentation on side-view |
| Arturo: Report Issue | Open GitHub issues with system details prefilled |

### Grammar
- Applies syntax highlight to any Arturo file.
- This also supports language config to enhance our editor integration, such as quick comment code or auto-closing pair characters...

### Reporting Issues and Reading the Docs

- `Arturo: Open Documentation` opens the latest library docs beside your editor.
- `Arturo: Report Issue` opens the GitHub issue form with OS, Arturo, VS Code, and extension versions prefilled to speed up triage.

## Installation
- From the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=drkameleon.arturo).
- From source: clone the repo, run `npm install`, then `npm run compile`. Launch the extension host with <kbd>F5</kbd>. See [docs/Setup.md](docs/Setup.md) for full contributor setup.

## ArtSP language server

Install ArtSP v0.1.0 in the Linux or WSL environment that runs the VS Code
extension host. It requires Arturo 0.11.1.

```sh
arturo -p install artsp 0.1.0
```

Reload VS Code after installing. With the default settings, the extension uses
the v0.1.0 launcher from Arturo's package cache and falls back to `artsp` on
`PATH`. Set `arturo.languageServer.executable` to use a different launcher.

## ArtSP development

### Test ArtSP in VS Code

Keep the `extension/` and `artsp/` checkouts next to each other. Install Arturo
0.11.1 in the same Linux or WSL environment that runs the VS Code extension
host.

1. Open the `extension/` directory as the VS Code workspace. Run `npm ci` and
   `npm run compile` from that directory.
2. Press **F5** with the **Extension** launch configuration selected. It adds the
   sibling `artsp/bin` directory to the Development Host's `PATH`. If you also
   have v0.1.0 installed, set `arturo.languageServer.executable` to the checkout
   launcher shown below when testing changes to the server.
3. Open an Arturo file in the **Extension Development Host**. Hover over
   `append`. Type `function.` and press **Ctrl+Space** to check for `inline`,
   `memoize`, `import`, and `export`. Add `price: 100` and trigger completion on
   the next line to check for `price`.

If you launch with `code --extensionDevelopmentPath="$(pwd)"` instead, run it
from `extension/` and set the executable in the Development Host's User
settings. In WSL, use **Preferences: Open Remote Settings (JSON)**. For a
checkout at `/home/rickd/projects/libs/arturo/lsp`, the setting is:

```json
{
  "arturo.languageServer.executable": "/home/rickd/projects/libs/arturo/lsp/artsp/bin/artsp"
}
```

Run **Developer: Reload Window** in the Development Host after changing the
setting or rebuilding the client. If activation reports a missing
`out/extension` module, compile the extension first. If **View → Output → ArtSP**
shows `spawn artsp ENOENT`, check the launch configuration or executable setting.

## Contributing

PRs and Issues are welcome. 
Please check [docs/Contributing.md](docs/Contributing.md) before submitting changes.
