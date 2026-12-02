const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { execFileSync } = require("child_process");

require("../../pxt/built/pxt.js");
const { loadPackageFiles } = require("./pxt-package-loader");

const makerDir = path.resolve(__dirname, "..");
const commonLibsDir = path.resolve(makerDir, "../pxt-common-packages/libs");
const pxtarget = JSON.parse(fs.readFileSync(path.join(makerDir, "pxtarget.json"), "utf8"));

function verifyTargetConfig() {
    assert.ok(pxtarget.bundleddirs.includes("libs/core---rp2040"), "missing libs/core---rp2040 in bundleddirs");
    assert.ok(pxtarget.bundleddirs.includes("libs/seeed-xiao-rp2040"), "missing libs/seeed-xiao-rp2040 in bundleddirs");

    const v = pxtarget.variants.rp2040;
    assert.ok(v, "missing variants.rp2040");
    assert.strictEqual(v.compile.hasHex, true);
    assert.strictEqual(v.compile.flashEnd, 2097152);
    assert.strictEqual(v.compile.uf2Family, "0xe48bff56");
    assert.strictEqual(v.compileService.codalBinary, "PI-PICO");
    console.log("✔ pxtarget.json rp2040 variant & bundleddirs verified");
}

function verifyBoardFiles() {
    const boardDir = path.join(makerDir, "libs/seeed-xiao-rp2040");
    const pxtJson = JSON.parse(fs.readFileSync(path.join(boardDir, "pxt.json"), "utf8"));
    assert.strictEqual(pxtJson.compileServiceVariant, "rp2040");
    assert.strictEqual(pxtJson.dependencies["core---rp2040"], "file:../core---rp2040");

    const boardJson = JSON.parse(fs.readFileSync(path.join(boardDir, "board.json"), "utf8"));
    assert.strictEqual(boardJson.driveDisplayName, "RPI-RP2");
    assert.strictEqual(boardJson.visual.pinBlocks.length, 14, "expected 14 XIAO edge pins");
    assert.strictEqual(boardJson.i2cPins.SDA, "D4");
    assert.strictEqual(boardJson.i2cPins.SCL, "D5");
    assert.strictEqual(boardJson.spiPins.MOSI, "D10");
    assert.strictEqual(boardJson.spiPins.MISO, "D9");
    assert.strictEqual(boardJson.spiPins.SCK, "D8");
    assert.ok(boardJson.onboardComponents.includes("pixel"));
    assert.ok(fs.existsSync(path.join(boardDir, "board.svg")), "seeed-xiao-rp2040/board.svg must exist");
    console.log("✔ seeed-xiao-rp2040/board.json and board.svg verified");
}

async function verifySamplesCompile() {
    pxtarget.bundledpkgs = pxtarget.bundledpkgs || {};
    pxtarget.versions = pxtarget.versions || { target: "0.0.0", pxt: "0.0.0" };
    pxt.setAppTarget(pxtarget);

    const boardDir = path.join(makerDir, "libs/seeed-xiao-rp2040");
    const sampleTest = fs.readFileSync(path.join(boardDir, "test.ts"), "utf8");

    const fileSystem = loadPackageFiles(boardDir, "pxt_modules/seeed-xiao-rp2040/", commonLibsDir, new Set(), {}, true);
    loadPackageFiles(path.join(commonLibsDir, "base"), "pxt_modules/base/", commonLibsDir, new Set(), fileSystem, true);
    const baseBuiltDir = fs.existsSync(path.join(makerDir, "libs/base/built/pxt-core.d.ts"))
        ? path.join(makerDir, "libs/base/built")
        : path.resolve(makerDir, "../pxt/libs/pxt-common");
    fileSystem["pxt_modules/base/pxt-core.d.ts"] = fs.readFileSync(path.join(baseBuiltDir, "pxt-core.d.ts"), "utf8");
    fileSystem["pxt_modules/base/pxt-helpers.ts"] = fs.readFileSync(path.join(baseBuiltDir, "pxt-helpers.ts"), "utf8");

    fileSystem["pxt.json"] = JSON.stringify({
        name: "xiao-rp2040-samples",
        dependencies: {
            "seeed-xiao-rp2040": "file:pxt_modules/seeed-xiao-rp2040"
        },
        files: ["main.ts"]
    });
    fileSystem["main.ts"] = sampleTest;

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
    const targetOpts = { isNative: false, hasHex: false, switches: {} };
    const opts = await mainPkg.getCompileOptionsAsync(targetOpts);
    const res = pxtc.compile(opts);
    if (!res.success) {
        console.error("Diagnostics:", JSON.stringify(res.diagnostics, null, 2));
    }
    assert.strictEqual(res.success, true, "expected all XIAO RP2040 samples to compile without errors");
    assert.ok(res.outfiles[pxtc.BINARY_JS], "expected binary.js simulator output");
    console.log("✔ All XIAO RP2040 samples (LED, NeoPixel, GPIO, ADC, PWM/Servo, Serial/UART, I2C, SPI, Dual-core) compiled cleanly (JS simulator)!");
}

async function verifyNativeUf2Build() {
    const pxtBin = path.resolve(makerDir, "../pxt/built/pxt.js");
    const boardDir = path.join(makerDir, "libs/seeed-xiao-rp2040");

    execFileSync(
        process.execPath,
        [pxtBin, "build", "--localbuild", "--hwvariant", "rp2040"],
        {
            cwd: boardDir,
            env: Object.assign({}, process.env, { PXT_FORCE_LOCAL: "1", PXT_NODOCKER: "force" }),
            stdio: "inherit"
        }
    );

    const uf2Path = path.join(boardDir, "built", "binary.uf2");
    assert.ok(fs.existsSync(uf2Path), `expected ${uf2Path} to exist`);
    const buf = fs.readFileSync(uf2Path);
    assert.ok(buf.length > 50 * 1024 && buf.length % 512 === 0, "UF2 size must be non-empty multiple of 512");

    const magic0 = buf.readUInt32LE(0);
    const magic1 = buf.readUInt32LE(4);
    const flags = buf.readUInt32LE(8);
    const targetAddr = buf.readUInt32LE(12);
    const payloadSize = buf.readUInt32LE(16);
    const familyId = buf.readUInt32LE(28);
    const magicEnd = buf.readUInt32LE(508);

    assert.strictEqual(magic0, 0x0a324655, "UF2 magic0");
    assert.strictEqual(magic1, 0x9e5d5157, "UF2 magic1");
    assert.strictEqual(flags & 0x2000, 0x2000, "UF2 familyID present flag");
    assert.strictEqual(targetAddr, 0x10000000, "RP2040 XIP flash start address 0x10000000");
    assert.strictEqual(payloadSize, 256, "UF2 256-byte flash payload");
    assert.strictEqual(familyId, 0xe48bff56, "RP2040 UF2 family ID 0xe48bff56");
    assert.strictEqual(magicEnd, 0x0ab16f30, "UF2 magicEnd");

    console.log(`✔ seeed-xiao-rp2040: Native RP2040 UF2 compiled & verified (${buf.length} bytes, familyId=0xe48bff56)`);
}

(async () => {
    verifyTargetConfig();
    verifyBoardFiles();
    await verifySamplesCompile();
    await verifyNativeUf2Build();
})().catch(err => {
    console.error(err);
    process.exit(1);
});
