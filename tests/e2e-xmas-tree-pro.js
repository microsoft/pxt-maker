"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");

require("../../pxt/built/pxt.js");

const makerDir = path.resolve(__dirname, "..");
const pxtCoreDir = path.resolve(makerDir, "../pxt");
const commonLibsDir = path.resolve(makerDir, "node_modules/pxt-common-packages/libs");
const projDir = path.join(__dirname, "e2e-xmas-tree-pro");
const pxtarget = JSON.parse(fs.readFileSync(path.join(makerDir, "pxtarget.json"), "utf8"));

function loadPackageFiles(pkgDir, prefix, visited = new Set(), out = {}) {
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
        if (fs.existsSync(addCfgPath)) {
            curCfg = JSON.parse(fs.readFileSync(addCfgPath, "utf8"));
            curDir = addDir;
            if (!cfg.dependencies && curCfg.dependencies) cfg.dependencies = curCfg.dependencies;
            if (!cfg.files && curCfg.files) cfg.files = curCfg.files;
        } else {
            break;
        }
    }
    if (!cfg.dependencies) cfg.dependencies = {};
    if (!cfg.files) cfg.files = [];
    out[prefix + "pxt.json"] = JSON.stringify(cfg);

    const wantedFiles = new Set(cfg.files || []);
    for (const d of dirsToSearch) {
        for (const fn of fs.readdirSync(d)) {
            if (fn === "pxt.json") continue;
            if (wantedFiles.size === 0 || wantedFiles.has(fn) || /\.(ts|d\.ts)$/.test(fn)) {
                const full = path.join(d, fn);
                if (fs.statSync(full).isFile() && !(prefix + fn in out)) {
                    out[prefix + fn] = fs.readFileSync(full, "utf8");
                }
            }
        }
    }

    const deps = Object.assign({}, cfg.dependencies || {});
    for (const dep of Object.keys(deps)) {
        const depSpec = deps[dep];
        if (depSpec.startsWith("file:")) {
            const rel = depSpec.slice(5);
            let depDir = path.resolve(abs, rel);
            if (!fs.existsSync(depDir)) {
                depDir = path.join(commonLibsDir, dep);
            }
            loadPackageFiles(depDir, `pxt_modules/${dep}/`, visited, out);
        }
    }
    return out;
}

function decodeWs2811Frame(bytes, numLeds) {
    assert.strictEqual(bytes.length, numLeds * 3, `Expected ${numLeds * 3} bytes for ${numLeds} LEDs, got ${bytes.length}`);
    const pixels = [];
    for (let i = 0; i < numLeds; i++) {
        const off = i * 3;
        pixels.push({ r: bytes[off + 1], g: bytes[off], b: bytes[off + 2] });
    }
    return pixels;
}

async function compileSimulatorJs() {
    pxtarget.bundledpkgs = pxtarget.bundledpkgs || {};
    pxtarget.versions = pxtarget.versions || { target: "0.0.0", pxt: "0.0.0" };
    pxt.setAppTarget(pxtarget);

    const boardDir = path.join(makerDir, "libs/xmas-tree-pro");
    const fileSystem = loadPackageFiles(boardDir, "pxt_modules/xmas-tree-pro/");
    loadPackageFiles(path.join(commonLibsDir, "base"), "pxt_modules/base/", new Set(), fileSystem);
    const baseBuiltDir = path.join(makerDir, "libs/base/built");
    fileSystem["pxt_modules/base/pxt-core.d.ts"] = fs.readFileSync(path.join(baseBuiltDir, "pxt-core.d.ts"), "utf8");
    fileSystem["pxt_modules/base/pxt-helpers.ts"] = fs.readFileSync(path.join(baseBuiltDir, "pxt-helpers.ts"), "utf8");

    fileSystem["pxt.json"] = JSON.stringify({
        name: "xmas-tree-pro-sim",
        dependencies: {
            "xmas-tree-pro": "file:pxt_modules/xmas-tree-pro"
        },
        files: ["main.ts"]
    });
    fileSystem["main.ts"] = fs.readFileSync(path.join(projDir, "main.ts"), "utf8");

    const host = {
        readFile: (pkg, fn) => {
            const p = pkg.id === "this" ? fn : `pxt_modules/${pkg.id}/${fn}`;
            return fileSystem[p] !== undefined ? fileSystem[p] : null;
        },
        writeFile: () => { },
        getHexInfoAsync: async () => ({ hex: [] }),
        cacheStoreAsync: async () => { },
        cacheGetAsync: async () => null,
        downloadPackageAsync: async () => { },
        resolveVersionAsync: async () => "*",
    };

    const mainPkg = new pxt.MainPackage(host);
    const opts = await mainPkg.getCompileOptionsAsync({ isNative: false, hasHex: false, switches: {} });
    opts.computeUsedParts = true;
    const res = pxtc.compile(opts);
    assert.strictEqual(res.success, true, "Simulator JS compilation failed: " + JSON.stringify(res.diagnostics));
    assert.ok(res.usedParts && res.usedParts.indexOf("christmastree") >= 0,
        "Expected usedParts to contain 'christmastree', got: " + JSON.stringify(res.usedParts));
    console.log("✔ Step 1: Compiled e2e-xmas-tree-pro JS (usedParts:", res.usedParts, ")");
    return res;
}

async function runOnEmulator(binaryJs) {
    const pxtsimJs = fs.readFileSync(path.join(pxtCoreDir, "built/pxtsim.js"), "utf8");
    const commonSimJs = fs.readFileSync(path.join(makerDir, "built/common-sim.js"), "utf8");
    const simJs = fs.readFileSync(path.join(makerDir, "built/sim.js"), "utf8");
    const boardJson = JSON.parse(fs.readFileSync(path.join(makerDir, "libs/xmas-tree-pro/board.json"), "utf8"));

    assert.ok(boardJson.onboardComponents && boardJson.onboardComponents.includes("christmastree"),
        "xmas-tree-pro board.json must list 'christmastree' in onboardComponents");

    const serialLines = [];
    const frames = [];

    const sandbox = {
        console,
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        Math,
        Uint8Array,
        Uint16Array,
        Uint32Array,
        Int32Array,
        ArrayBuffer,
        DataView,
        Map,
        Set,
        Promise,
        Error,
        btoa,
        atob,
        TextEncoder,
        TextDecoder,
        performance: { now: () => Date.now() },
        navigator: {},
        document: {
            createElementNS: () => ({ setAttribute: () => {}, appendChild: () => {}, style: {} }),
            createElement: () => ({ setAttribute: () => {}, appendChild: () => {}, style: {} }),
            getElementById: () => null,
            body: { appendChild: () => {} }
        },
        addEventListener: () => {},
        parent: { postMessage: () => {} },
    };
    sandbox.window = sandbox;
    sandbox.self = sandbox;

    vm.createContext(sandbox);
    vm.runInContext(pxtsimJs, sandbox);
    vm.runInContext(commonSimJs, sandbox);
    vm.runInContext(simJs, sandbox);

    const pxsim = sandbox.pxsim;
    pxsim.Runtime.postMessage = () => {};

    const runMsg = {
        type: "run",
        code: binaryJs,
        boardDefinition: Object.assign({ id: "xmas-tree-pro" }, boardJson),
        parts: ["christmastree"],
        partDefinitions: {},
        cdnUrl: ""
    };
    const rt = new pxsim.Runtime(runMsg);
    pxsim.runtime = rt;
    rt.board.initAsync = (msg) => pxsim.CoreBoard.prototype.initAsync.call(rt.board, msg);

    const origWriteBuf = pxsim.SerialDevice.prototype.writeBuffer;
    pxsim.SerialDevice.prototype.writeBuffer = function (buffer) {
        if (buffer && buffer.data) {
            const text = Buffer.from(buffer.data).toString("utf8");
            for (const line of text.split(/\r?\n/)) {
                if (line.trim()) serialLines.push(line.trim());
            }
        }
        if (origWriteBuf) return origWriteBuf.call(this, buffer);
    };

    const origSendBuffer = pxsim.light.sendBuffer;
    pxsim.light.sendBuffer = function (pin, clk, mode, buf) {
        if (pin && buf && buf.data) {
            frames.push({
                pinId: pin.id,
                mode: mode & 0xff,
                pixels: decodeWs2811Frame(Array.from(buf.data), 60)
            });
        }
        if (origSendBuffer) return origSendBuffer.call(this, pin, clk, mode, buf);
    };

    await rt.board.initAsync(runMsg);
    rt.run(() => {});

    const start = Date.now();
    let pressedBtn = false;
    while (Date.now() - start < 3000) {
        await new Promise(r => setTimeout(r, 50));
        if (!pressedBtn && serialLines.includes("XMAS PRO FRAME1")) {
            const d5 = rt.board.edgeConnectorState.getPin(23);
            assert.ok(d5, "Expected D5 (GPIO23) pin in DalBoard");
            d5.setValue(0);
            pressedBtn = true;
        }
        if (serialLines.includes("XMAS PRO BTN_A") && frames.length >= 1) {
            break;
        }
    }
    rt.kill();

    assert.ok(serialLines.includes("XMAS PRO FRAME1"), "Expected XMAS PRO FRAME1 serial marker");
    assert.ok(serialLines.includes("XMAS PRO BTN_A"), "Expected onButtonPressed(D5) to fire XMAS PRO BTN_A");

    const d10Frames = frames.filter(f => f.pinId === 18);
    assert.strictEqual(d10Frames.length, 1, `Expected 1 WS2811 frame on D10 (GPIO18), got ${d10Frames.length}`);
    assert.deepStrictEqual(d10Frames[0].pixels[0], { r: 0, g: 176, b: 0 }, "Expected LED 0 green with white balance");
    assert.ok(d10Frames[0].pixels[50].r > 200 && d10Frames[0].pixels[50].g > 100, "Expected Star LED 50 gold");

    console.log("✔ Step 2: Verified xmas-tree-pro 60-LED WS2811 frame on GPIO18 (D10) and D5 button event");
}

function captureStandaloneLayout(compileRes) {
    const chromeBin = "/usr/bin/google-chrome";
    if (!fs.existsSync(chromeBin)) {
        console.log("⚠ Step 3 skipped: /usr/bin/google-chrome not found");
        return;
    }

    const pxtsimJs = fs.readFileSync(path.join(pxtCoreDir, "built/pxtsim.js"), "utf8");
    const commonSimJs = fs.readFileSync(path.join(makerDir, "built/common-sim.js"), "utf8");
    const simJs = fs.readFileSync(path.join(makerDir, "built/sim.js"), "utf8");
    const boardJson = JSON.parse(fs.readFileSync(path.join(makerDir, "libs/xmas-tree-pro/board.json"), "utf8"));
    const boardSvg = fs.readFileSync(path.join(makerDir, "libs/xmas-tree-pro/board.svg"), "utf8");
    boardJson.visual.image = "data:image/svg+xml;base64," + Buffer.from(boardSvg, "utf8").toString("base64");

    const runMsg = {
        type: "run",
        code: compileRes.outfiles[pxtc.BINARY_JS],
        boardDefinition: Object.assign({ id: "xmas-tree-pro" }, boardJson),
        parts: compileRes.usedParts,
        partDefinitions: {},
        fnArgs: compileRes.usedArguments || {},
        cdnUrl: ""
    };

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    html, body { width: 100%; height: 100%; margin: 0; padding: 12px; box-sizing: border-box; background: #f4f6f8; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    svg { max-width: 100%; max-height: 100%; }
  </style>
  <script>${pxtsimJs}</script>
  <script>${commonSimJs}</script>
  <script>${simJs}</script>
</head>
<body>
  <script>
    window.addEventListener("load", () => {
      pxsim.Embed.run(${JSON.stringify(runMsg)});
    });
  </script>
</body>
</html>`;

    const tmpHtml = "/tmp/e2e-xmas-tree-pro-sim.html";
    const outPng = "/tmp/e2e-xmas-tree-pro-layout.png";
    fs.writeFileSync(tmpHtml, html, "utf8");

    const dom = execFileSync(
        chromeBin,
        [
            "--headless",
            "--no-sandbox",
            "--disable-gpu",
            "--virtual-time-budget=2000",
            "--dump-dom",
            `file://${tmpHtml}`
        ],
        { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }
    );
    const bodyStart = dom.indexOf("<body");
    const bodyDom = bodyStart >= 0 ? dom.slice(bodyStart) : dom;
    assert.ok(bodyDom.includes("Christmas Tree ESP32-C6 (60 LEDs"), "Expected standalone Christmas Tree ESP32-C6 inspector text in body DOM");
    assert.ok(!bodyDom.includes("sim-breadboard"), "Expected standalone board to render without breadboard");

    execFileSync(
        chromeBin,
        [
            "--headless",
            "--no-sandbox",
            "--disable-gpu",
            "--window-size=640,860",
            "--virtual-time-budget=2000",
            `--screenshot=${outPng}`,
            `file://${tmpHtml}`
        ],
        { stdio: "ignore" }
    );
    assert.ok(fs.existsSync(outPng) && fs.statSync(outPng).size > 4096, "Expected non-empty layout screenshot");
    console.log(`✔ Step 3: Verified standalone XmasTreeBoardSvg DOM (no breadboard) & screenshot (${fs.statSync(outPng).size}B)`);
}

(async () => {
    assert.ok(pxtarget.bundleddirs.includes("libs/xmas-tree-pro"), "pxtarget.json must include libs/xmas-tree-pro");
    const compileRes = await compileSimulatorJs();
    await runOnEmulator(compileRes.outfiles[pxtc.BINARY_JS]);
    if (!process.argv.includes("--skip-screenshot")) {
        captureStandaloneLayout(compileRes);
    }
    console.log("✔ End-to-End xmas-tree Pro test passed!");
})().catch(err => {
    console.error(err);
    process.exit(1);
});
