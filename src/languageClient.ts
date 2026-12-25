import { execFile } from "node:child_process"
import { promisify } from "node:util"

import * as vscode from "vscode"
import { LanguageClient, TransportKind } from "vscode-languageclient/node"
import { artspExecutable } from "./commands/helper/artsp"

const languages = ["art", "art-test", "art-config"]
let client: LanguageClient | undefined

const runArturo = promisify(execFile)
const packageName = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/
const packageVersion = /^\d{1,9}(?:\.\d{1,9}){2}(?:-[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*)?(?:\+[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*)?$/

function registerPackageInstall(output: vscode.OutputChannel, cwd: string): vscode.Disposable {
    let installing = false
    return vscode.commands.registerCommand("arturo.package.installFromArtSP", async (name: unknown, version: unknown) => {
        if (typeof name !== "string" || !packageName.test(name) || name.trim() !== name) return
        if (version !== null && (typeof version !== "string" || !packageVersion.test(version) || version.trim() !== version)) return
        if (installing) return

        const args = ["--package", "install", name]
        if (typeof version === "string") args.push(version)
        const label = args.slice(2).join(" ")
        installing = true
        try {
            const choice = await vscode.window.showInformationMessage(
                `Install Arturo package ${label}?`,
                { modal: true },
                "Install",
            )
            if (choice !== "Install") return
            await vscode.window.withProgress(
                { location: vscode.ProgressLocation.Notification, title: `Installing Arturo package ${label}` },
                async () => {
                    const { stdout, stderr } = await runArturo("arturo", args, { cwd })
                    output.append(stdout)
                    output.append(stderr)
                },
            )
            if (client?.isRunning()) await client.sendNotification("artsp/packagesChanged")
        } catch (error) {
            output.appendLine(String(error))
            void vscode.window.showErrorMessage(`Arturo could not install ${label}. See the ArtSP output channel for details.`)
        } finally {
            installing = false
        }
    })
}

export async function startLanguageClient(context: vscode.ExtensionContext): Promise<void> {
    const outputChannel = vscode.window.createOutputChannel("ArtSP")
    context.subscriptions.push(outputChannel, registerPackageInstall(outputChannel, context.extensionPath))
    const override = vscode.workspace.getConfiguration("arturo.languageServer").get<string>("executable")
    const executable = artspExecutable(override)
    client = new LanguageClient("artsp", "ArtSP", {
        ...executable,
        transport: TransportKind.stdio,
        options: { cwd: context.extensionPath },
    }, {
        documentSelector: languages.flatMap(language =>
            ["file", "untitled"].map(scheme => ({ language, scheme }))),
        outputChannel,
        initializationOptions: { packageInstallQuickFix: true },
    })
    try {
        await client.start()
    } catch (error) {
        outputChannel.appendLine(String(error))
        void vscode.window.showWarningMessage("ArtSP could not start. See the ArtSP output channel for details.")
    }
}

export async function stopLanguageClient(): Promise<void> {
    if (client?.isRunning()) await client.stop()
    client = undefined
}
