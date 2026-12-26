import { execFile } from "node:child_process"
import { promisify } from "node:util"

import * as vscode from "vscode"
import { LanguageClient, Position, TransportKind, type TextEdit } from "vscode-languageclient/node"
import { artspExecutable } from "./commands/helper/artsp"

const languages = ["art", "art-test", "art-config"]
let client: LanguageClient | undefined

const runArturo = promisify(execFile)
const packageName = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/
const packageVersion = /^\d{1,9}(?:\.\d{1,9}){2}(?:-[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*)?(?:\+[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*)?$/

async function latestPackageVersion(name: string): Promise<string> {
    const response = await fetch("https://" + name + ".pkgr.art/spec", {
        redirect: "error",
        signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) throw new Error("Registry returned HTTP " + response.status)
    const spec = await response.text()
    const version = /^version:[ \t]*([^\s]+)[ \t]*\r?$/m.exec(spec)?.[1]
    if (!version || !packageVersion.test(version)) throw new Error("Registry spec has no valid version")
    return version
}

type PackagePinTarget = {
    uri: string
    version: number
    position: Position
}

function isPackagePinTarget(value: unknown): value is PackagePinTarget {
    if (typeof value !== "object" || value === null) return false
    const target = value as Partial<PackagePinTarget>
    return typeof target.uri === "string" && Number.isInteger(target.version) && Position.is(target.position)
}

async function pinInstalledVersion(target: PackagePinTarget, name: string, version: string): Promise<boolean> {
    const activeClient = client
    if (!activeClient?.isRunning()) return false
    const document = vscode.workspace.textDocuments.find(doc => doc.uri.toString() === target.uri)
    if (!document || document.version !== target.version) return false

    const edit = await activeClient.sendRequest<TextEdit | null>("artsp/pinInstalledPackage", {
        ...target, name, packageVersion: version,
    })
    if (!edit || document.isClosed || document.version !== target.version) return false
    const change = activeClient.protocol2CodeConverter.asTextEdit(edit)
    const workspaceEdit = new vscode.WorkspaceEdit()
    workspaceEdit.replace(document.uri, change.range, change.newText)
    return vscode.workspace.applyEdit(workspaceEdit)
}

function registerPackageInstall(output: vscode.OutputChannel, cwd: string): vscode.Disposable {
    let installing = false
    return vscode.commands.registerCommand("arturo.package.installFromArtSP", async (name: unknown, version: unknown, latest?: unknown, pin?: unknown) => {
        if (typeof name !== "string" || !packageName.test(name) || name.trim() !== name) return
        if (version !== null && (typeof version !== "string" || !packageVersion.test(version) || version.trim() !== version)) return
        if (latest !== undefined && (latest !== true || version !== null ||
            !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(name))) return
        if (pin !== undefined && (latest !== true || !isPackagePinTarget(pin))) return
        if (installing) return

        const label = latest === true ? name + " (latest)" : [name, version].filter(Boolean).join(" ")
        installing = true
        try {
            const choice = await vscode.window.showInformationMessage(
                `Install Arturo package ${label}?`,
                { modal: true },
                pin === undefined ? "Install" : "Install and Pin",
            )
            if (choice !== (pin === undefined ? "Install" : "Install and Pin")) return
            const installedVersion = await vscode.window.withProgress(
                { location: vscode.ProgressLocation.Notification, title: `Installing Arturo package ${label}` },
                async () => {
                    const selectedVersion = latest === true ? await latestPackageVersion(name) : version
                    const installArgs = typeof selectedVersion === "string"
                        ? ["--package", "install", name, selectedVersion]
                        : ["--package", "install", name]
                    const { stdout, stderr } = await runArturo("arturo", installArgs, { cwd })
                    output.append(stdout)
                    output.append(stderr)
                    return selectedVersion
                },
            )
            if (pin !== undefined && typeof installedVersion === "string") {
                if (!await pinInstalledVersion(pin, name, installedVersion)) {
                    void vscode.window.showWarningMessage(
                        "ArtSP could not pin the import. Check that the package is installed and retry from the current document.",
                    )
                }
            }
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
        initializationOptions: { packageInstallQuickFix: true, packageLatestQuickFix: true },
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
