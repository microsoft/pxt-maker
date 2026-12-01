"use strict";

const fs = require("fs");
const path = require("path");

/**
 * Recursively load a MakeCode package and its `file:` dependencies into an in-memory map.
 * @param {string} pkgDir
 * @param {string} prefix
 * @param {string} commonLibsDir
 * @param {Set<string>} [visited]
 * @param {Record<string, string>} [out]
 * @param {boolean} [includeAllTs]
 * @returns {Record<string, string>}
 */
const DEFAULT_COMMON_LIBS = path.resolve(__dirname, "../../pxt-common-packages/libs");

function loadPackageFiles(pkgDir, prefix, commonLibsDir = DEFAULT_COMMON_LIBS, visited = new Set(), out = {}, includeAllTs = false) {
    const abs = path.resolve(pkgDir);
    if (visited.has(abs)) return out;
    visited.add(abs);

    const cfgPath = path.join(abs, "pxt.json");
    if (!fs.existsSync(cfgPath)) return out;
    const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));

    const dirsToSearch = [abs];
    let curCfg = cfg;
    let curDir = abs;
    while (curCfg.additionalFilePath) {
        const addDir = path.resolve(curDir, curCfg.additionalFilePath);
        dirsToSearch.push(addDir);
        const addCfgPath = path.join(addDir, "pxt.json");
        if (!fs.existsSync(addCfgPath)) break;
        curCfg = JSON.parse(fs.readFileSync(addCfgPath, "utf8"));
        curDir = addDir;
        if (!cfg.dependencies && curCfg.dependencies) cfg.dependencies = curCfg.dependencies;
        if (!cfg.files && curCfg.files) cfg.files = curCfg.files;
    }

    if (!cfg.dependencies) cfg.dependencies = {};
    if (!cfg.files) cfg.files = [];
    out[prefix + "pxt.json"] = JSON.stringify(cfg);

    const wantedFiles = new Set(cfg.files);
    for (const dir of dirsToSearch) {
        for (const fn of fs.readdirSync(dir)) {
            if (fn === "pxt.json") continue;
            const shouldLoad = wantedFiles.has(fn) || (includeAllTs && (wantedFiles.size === 0 || /\.(ts|d\.ts)$/.test(fn)));
            if (!shouldLoad) continue;
            const full = path.join(dir, fn);
            if (fs.statSync(full).isFile() && !(prefix + fn in out)) {
                out[prefix + fn] = fs.readFileSync(full, "utf8");
            }
        }
    }

    const makerLibsDir = path.resolve(commonLibsDir, "../../pxt-maker/libs");
    const allDeps = Object.assign({}, cfg.dependencies, cfg.cppDependencies);
    for (const [dep, depSpec] of Object.entries(allDeps)) {
        if (typeof depSpec !== "string" || !depSpec.startsWith("file:")) continue;
        const rel = depSpec.slice(5);
        let depDir = path.resolve(abs, rel);
        if (!fs.existsSync(depDir)) {
            const candidate = path.join(commonLibsDir, dep);
            const makerCandidate = path.join(makerLibsDir, dep);
            depDir = fs.existsSync(candidate) ? candidate : makerCandidate;
        }
        loadPackageFiles(depDir, `pxt_modules/${dep}/`, commonLibsDir, visited, out, includeAllTs);
    }

    return out;
}

module.exports = { loadPackageFiles };
