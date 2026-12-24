import { existsSync } from "fs"
import { homedir } from "os"
import { join } from "path"

export function artspExecutable(override: string | undefined, home = homedir()) {
    if (override) return { command: override }

    const launcher = join(home, ".arturo", "packages", "cache", "artsp", "0.1.1", "bin", "artsp")
    if (process.platform !== "win32" && existsSync(launcher)) {
        // The package archive can be extracted without the launcher’s executable bit.
        return { command: "/bin/sh", args: [launcher] }
    }

    return { command: "artsp" }
}
