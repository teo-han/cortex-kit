// Shared `which(cmd)` — detect whether a CLI is on PATH.
//
// Used by bin/setup.mjs and bin/status.mjs so detection is consistent between
// them (audit S-1: setup used `which ... || where ...`, status used only
// `which`, causing divergence on Windows).
//
// Avoids `2>/dev/null` (audit S-2): on Windows cmd.exe that redirect is invalid
// and writes a stray `\dev\null` file. We rely on `stdio: "pipe"` + try/catch
// to suppress output, so the redirect is both harmful and redundant. We try
// `which` first (POSIX) and fall back to `where` (Windows) for cross-platform.
import { execSync } from "node:child_process";

export function which(cmd) {
  // POSIX `which`. stdio:"pipe" suppresses stdout/stderr; non-zero exit throws.
  try {
    execSync(`which ${cmd}`, { stdio: "pipe", timeout: 5000, shell: true });
    return true;
  } catch {}
  // Windows `where`. Same suppression; ignored on POSIX (where is absent).
  try {
    execSync(`where ${cmd}`, { stdio: "pipe", timeout: 5000, shell: true });
    return true;
  } catch {}
  return false;
}
