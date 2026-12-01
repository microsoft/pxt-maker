const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");
const { execFileSync } = require("child_process");

require("../../pxt/built/pxt.js");
const { loadPackageFiles } = require("./pxt-package-loader");

const makerDir = path.resolve(__dirname, "..");
const commonLibsDir = path.resolve(makerDir, "../pxt-common-packages/libs");
const projDir = path.join(__dirname, "e2e-xiao-rp2040-blink");
const pxtarget = JSON.parse(fs.readFileSync(path.join(makerDir, "pxtarget.json"), "utf8"));

function verifyBlocksProject() {
    const pkgJson = JSON.parse(fs.readFileSync(path.join(projDir, "pxt.json"), "utf8"));
    assert.ok(pkgJson.files.includes("main.blocks"), "pxt.json must include main.blocks");
    assert.ok(pkgJson.files.includes("main.ts"), "pxt.json must include main.ts");
    assert.ok(pkgJson.dependencies["seeed-xiao-rp2040"], "pxt.json must depend on seeed-xiao-rp2040");

    const blocksXml = fs.readFileSync(path.join(projDir, "main.blocks"), "utf8");
    assert.ok(blocksXml.includes('type="forever"'), "main.blocks must contain forever block");
    assert.ok(blocksXml.includes('type="device_set_digital_pin"'), "main.blocks must contain digital write block");
    assert.ok(blocksXml.includes(">pins.LED<"), "main.blocks must target pins.LED");
    assert.ok(blocksXml.includes('type="device_pause"'), "main.blocks must contain pause block");
    console.log("✔ Step 1: Minimal XIAO RP2040 Blink blocks project validated (main.blocks + main.ts)");
}

function buildNativeUf2() {
    const pxtBin = path.resolve(makerDir, "../pxt/built/pxt.js");
    execFileSync(
        process.execPath,
        [pxtBin, "build", "--localbuild", "--hwvariant", "rp2040"],
        {
            cwd: projDir,
            env: Object.assign({}, process.env, { PXT_FORCE_LOCAL: "1", PXT_NODOCKER: "force" }),
            stdio: "inherit"
        }
    );

    const uf2Path = path.join(projDir, "built", "binary.uf2");
    assert.ok(fs.existsSync(uf2Path), `expected ${uf2Path} to exist`);
    const buf = fs.readFileSync(uf2Path);
    assert.ok(buf.length > 50 * 1024 && buf.length % 512 === 0, "UF2 size must be valid");
    assert.strictEqual(buf.readUInt32LE(0), 0x0a324655, "UF2 magic0");
    assert.strictEqual(buf.readUInt32LE(28), 0xe48bff56, "RP2040 UF2 family ID");
    console.log(`✔ Step 2: Native RP2040 UF2 built at ${uf2Path} (${buf.length}B)`);
}

async function compileForSimulator() {
    pxtarget.bundledpkgs = pxtarget.bundledpkgs || {};
    pxtarget.versions = pxtarget.versions || { target: "0.0.0", pxt: "0.0.0" };
    pxt.setAppTarget(pxtarget);

    const fileSystem = loadPackageFiles(projDir, "", commonLibsDir, new Set(), {}, true);
    loadPackageFiles(path.join(commonLibsDir, "base"), "pxt_modules/base/", commonLibsDir, new Set(), fileSystem, true);
    const baseBuiltDir = fs.existsSync(path.join(makerDir, "libs/base/built/pxt-core.d.ts"))
        ? path.join(makerDir, "libs/base/built")
        : path.resolve(makerDir, "../pxt/libs/pxt-common");
    fileSystem["pxt_modules/base/pxt-core.d.ts"] = fs.readFileSync(path.join(baseBuiltDir, "pxt-core.d.ts"), "utf8");
    fileSystem["pxt_modules/base/pxt-helpers.ts"] = fs.readFileSync(path.join(baseBuiltDir, "pxt-helpers.ts"), "utf8");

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
    const res = pxtc.compile(opts);
    assert.strictEqual(res.success, true, "Simulator JS compilation failed: " + JSON.stringify(res.diagnostics));
    return res.outfiles[pxtc.BINARY_JS];
}

async function runOnEmulator(binaryJs) {
    const pxtsimJs = fs.readFileSync(path.resolve(makerDir, "../pxt/built/pxtsim.js"), "utf8");
    const commonSimJs = fs.readFileSync(path.join(makerDir, "built/common-sim.js"), "utf8");
    const simJs = fs.readFileSync(path.join(makerDir, "built/sim.js"), "utf8");
    const boardJson = JSON.parse(fs.readFileSync(path.join(makerDir, "libs/seeed-xiao-rp2040/board.json"), "utf8"));

    const serialLines = [];
    const ledTransitions = [];
    let neoPowerEnabled = false;

    const sandbox = {
        console: {
            log: (...args) => {
                const line = args.join(" ").replace(/^l>/, "").trim();
                if (line) serialLines.push(line);
                console.log(...args);
            },
            error: (...args) => console.error(...args),
            warn: (...args) => console.warn(...args),
        },
        setTimeout, clearTimeout, setInterval, clearInterval,
        Math, Uint8Array, Uint16Array, Uint32Array, Int32Array,
        ArrayBuffer, DataView, Map, Set, Promise, Error,
        btoa, atob, TextEncoder, TextDecoder,
        performance: { now: () => Date.now() },
        navigator: {},
        document: {
            createElementNS: () => ({ setAttribute: () => {}, appendChild: () => {}, style: {} }),
            createElement: () => ({ setAttribute: () => {}, appendChild: () => {}, style: {} }),
            getElementById: () => null,
            body: { appendChild: () => {} }
        },
        addEventListener: () => {},
        parent: {
            postMessage: (msg) => {
                if (msg && msg.type === "serial" && msg.data) {
                    serialLines.push(String(msg.data).trim());
                }
            }
        },
    };
    sandbox.window = sandbox;
    sandbox.self = sandbox;

    vm.createContext(sandbox);
    vm.runInContext(pxtsimJs, sandbox);
    vm.runInContext(commonSimJs, sandbox);
    vm.runInContext(simJs, sandbox);

    const pxsim = sandbox.pxsim;
    pxsim.Runtime.postMessage = (msg) => {
        if (msg && msg.type === "serial" && msg.data) {
            serialLines.push(String(msg.data).trim());
        }
    };

    const rt = new pxsim.Runtime({
        type: "run",
        code: binaryJs,
        boardDefinition: boardJson,
        parts: [],
        partDefinitions: {},
        cdnUrl: ""
    });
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

    // PIN_LED = PIN_LED_B = 25 | CFG_PIN_CONFIG_ACTIVE_LO
    const origDigitalWrite = pxsim.DigitalInOutPinMethods.digitalWrite;
    pxsim.DigitalInOutPinMethods.digitalWrite = function (pin, value) {
        if (pin && (pin.id & 0xff) === 25) {
            ledTransitions.push(value ? 1 : 0);
        }
        if (pin && (pin.id & 0xff) === 11 && value) {
            neoPowerEnabled = true;
        }
        return origDigitalWrite.call(this, pin, value);
    };

    rt.run(() => { });
    await new Promise(resolve => setTimeout(resolve, 650));
    rt.kill();

    assert.ok(neoPowerEnabled, "Expected init.ts to enable GPIO11 (NEOPIXEL_POWER)");
    assert.ok(ledTransitions.includes(0) && ledTransitions.includes(1), "Expected LED (GPIO25) to toggle HIGH and LOW");
    assert.ok(serialLines.includes("LED ON") && serialLines.includes("LED OFF"), "Expected serial output from Blink loop");
    console.log("✔ Step 3: XIAO RP2040 Blink verified on pxsim emulator (GPIO11 NeoPixel power, GPIO25 LED toggle, serial output)");
}

(async () => {
    verifyBlocksProject();
    buildNativeUf2();
    const binaryJs = await compileForSimulator();
    await runOnEmulator(binaryJs);
})().catch(err => {
    console.error(err);
    process.exit(1);
});
