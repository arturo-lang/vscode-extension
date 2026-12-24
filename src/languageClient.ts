import * as vscode from "vscode"
import { LanguageClient, TransportKind } from "vscode-languageclient/node"

const languages = ["art", "art-test", "art-config"]
let client: LanguageClient | undefined

export async function startLanguageClient(context: vscode.ExtensionContext): Promise<void> {
    const outputChannel = vscode.window.createOutputChannel("ArtSP")
    context.subscriptions.push(outputChannel)
    const command = vscode.workspace.getConfiguration("arturo.languageServer")
        .get<string>("executable") || "artsp"
    client = new LanguageClient("artsp", "ArtSP", {
        command,
        args: ["--stdio"],
        transport: TransportKind.stdio,
        options: { cwd: context.extensionPath },
    }, {
        documentSelector: languages.flatMap(language =>
            ["file", "untitled"].map(scheme => ({ language, scheme }))),
        outputChannel,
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
