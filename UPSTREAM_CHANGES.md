# Upstream Diff Inventory & Cherry-Pick Proposal

Complete comparison of the `chatelao/*` forks against their upstream parents, followed by a prioritized set of self-contained cherry-pick PRs to propose upstream.

## Repository Divergence Overview

| Repository | Branch | Upstream Parent | Delta vs. Upstream | Other Custom Branches? |
| :--- | :--- | :--- | :--- | :--- |
| [chatelao/pxt-maker](https://github.com/chatelao/pxt-maker) | `master` (`6956323`) | `microsoft/pxt-maker:master` | **+36 commits** (0 behind) | None (all other branches match upstream) |
| [chatelao/qemu](https://github.com/chatelao/qemu) | `esp-develop` (`8146f7ee`) | `espressif/qemu:esp-develop` | **+1 commit** (0 behind; 5 files, +190) | None (all 8 other branches match `espressif/qemu` identically) |
| [chatelao/pxt](https://github.com/chatelao/pxt) | `master` (`1a04a89a`) | `microsoft/pxt:master` | **+10 commits** (3 behind; 2 cancel out via revert) | None |
| [chatelao/pxt-common-packages](https://github.com/chatelao/pxt-common-packages) | `master` (`a19ad919`) | `microsoft/pxt-common-packages:master` | **+12 commits** (0 behind) | None |
| [chatelao/codal-pi-pico2](https://github.com/chatelao/codal-pi-pico2) | `main` (`096409fc`) | `codal-pi-pico` Snapshot `v0.0.10` (`3c5ca9d9`) | **+3 commits** (new repo for RP2350) | None |

---

## Part 1: Full List of Changes vs. Upstream

### 1. `chatelao/qemu` (vs. `espressif/qemu:esp-develop`)

All other branches (`master`, `esp-develop-based-on-9.2.0`, `esp-develop-based-on-9.2.2`, `bugfix/ci_github`, `ci/update-actions-node24`, `fix/ci-windows-mkvenv-file-url`, `fix/windows-dll-bundling`, `test/github_ci`) are identical to `espressif/qemu`. Only `esp-develop` has custom work:

- **`8146f7ee`** — `hw/misc: add ESP32-C6 APB SARADC device for calibration and oneshot reads`
  - Adds [`hw/misc/esp32c6_saradc.c`](https://github.com/chatelao/qemu/blob/esp-develop/hw/misc/esp32c6_saradc.c) and [`include/hw/misc/esp32c6_saradc.h`](https://github.com/chatelao/qemu/blob/esp-develop/include/hw/misc/esp32c6_saradc.h), registers `DR_REG_APB_SARADC_BASE` in [`include/hw/misc/esp32c6_reg.h`](https://github.com/chatelao/qemu/blob/esp-develop/include/hw/misc/esp32c6_reg.h), wires it into [`hw/riscv/esp32c6.c`](https://github.com/chatelao/qemu/blob/esp-develop/hw/riscv/esp32c6.c) and [`hw/misc/meson.build`](https://github.com/chatelao/qemu/blob/esp-develop/hw/misc/meson.build).

---

### 2. `chatelao/pxt-maker` (vs. `microsoft/pxt-maker:master` — 36 commits)

#### A. New Boards & Core Variants
1. **Seeed Studio XIAO ESP32-C6 + `esp32c6` variant (ESP-IDF v5.5.6)**
   - `f8185c86`: Adds [`libs/seeed-xiao-esp32c6`](libs/seeed-xiao-esp32c6), [`libs/core---esp32c6`](libs/core---esp32c6), [`libs/serial---esp32`](libs/serial---esp32), `esp32c6` variant in [`pxtarget.json`](pxtarget.json), and Blink + NeoPixel E2E tests.
   - `677560bf`, `be96eda6`: Updates front-layout `board.svg` / LED & button coordinates and adds overview thumbnail SVG.
   - `6b794b54`: Enables radio/ESP-NOW and Wi-Fi 6 UDP intercomm + E2E tests.
   - `ea648284`: Enables BLE 5.3 ([`libs/bluetooth---esp32`](libs/bluetooth---esp32)) + E2E tests.
   - `1470d8d4`: Syncs SoftAP and Web Dashboard shims/enums in [`libs/wifi---esp32`](libs/wifi---esp32).
   - `cba0fefe`: Enables Thread ([`libs/thread---esp32c6`](libs/thread---esp32c6)) and Zigbee 3.0 ([`libs/zigbee---esp32c6`](libs/zigbee---esp32c6)) + E2E tests.
   - `f96da9db`, `44132635`: Adds hardware-in-the-loop (HIL) test suite ([`tests/hil-xiao-esp32c6`](tests/hil-xiao-esp32c6)), shared [`tests/pxt-package-loader.js`](tests/pxt-package-loader.js), and wireless board docs.

2. **Raspberry Pi Pico 2 & Pico 2 W + `rp2350` variant**
   - `15cc8cda`: Adds [`libs/rpi-pico2`](libs/rpi-pico2), [`libs/rpi-pico2-w`](libs/rpi-pico2-w), [`libs/core---rp2350`](libs/core---rp2350), `rp2350` variant in [`pxtarget.json`](pxtarget.json), E2E tests ([`tests/e2e-pico2.js`](tests/e2e-pico2.js), [`tests/pico2-verify.js`](tests/pico2-verify.js)), and [`.github/workflows/pico2-ci.yml`](.github/workflows/pico2-ci.yml).
   - `6aa99968`: Adds Pico 2 & Pico 2 W photos/visuals, updates [`libs/rpi-pico/pxt.json`](libs/rpi-pico/pxt.json) (`weight: 1004`, removes `- beta`), and adds RP2350 Pages hexcache.

3. **Seeed Studio XIAO RP2040**
   - `0745ce38`, `17eff8f1`, `e92ad70b`: Adds [`libs/seeed-xiao-rp2040`](libs/seeed-xiao-rp2040), docs, 320x240 thumbnail SVG, E2E/verify tests ([`tests/e2e-xiao-rp2040-blink.js`](tests/e2e-xiao-rp2040-blink.js), [`tests/xiao-rp2040-verify.js`](tests/xiao-rp2040-verify.js)), and Pages precompile.

4. **Multi-Core Support (`numCores: 2`)**
   - `7902177e`: Enables `runtime.numCores = 2` on `rp2040` and `esp32` variants in [`pxtarget.json`](pxtarget.json) + [`tests/e2e-multicore.js`](tests/e2e-multicore.js).

#### B. Custom Product / Extension: Christmas Tree 60-LED PCB & Standalone Boards
- `c6eb5272`, `f9c28602`, `1434edfb`: Adds [`libs/christmas-tree`](libs/christmas-tree) (60-LED WS2811 tree module, TwinkleFOX palettes, `VirtualSegment`, distance LUTs, `onButtonPressed`), simulator component ([`sim/visuals/christmastree.ts`](sim/visuals/christmastree.ts)), WS2811 frame verifier, and QEMU E2E test.
- `0ddb162d`, `99b17b45`: Adds standalone [`libs/xmas-tree-pro`](libs/xmas-tree-pro) ("Christmas Tree ESP32-C6") board + docs + E2E test.
- `6956323`: Adds standalone [`libs/xmas-tree`](libs/xmas-tree) ("Christmas Tree RP2040") board.

#### C. Theme, Galleries & Docs Customization
- `d7cf0b6e`: Enables `appTheme.coloredToolbox: true` in [`pxtarget.json`](pxtarget.json).
- `2daf6b3c`, `845ab949`, `c1bd55c2`, `533a97d1`: Customizes [`targetconfig.json`](targetconfig.json) and `docs/` galleries to focus on Christmas Trees, Seeed Studio, Raspberry, Adafruit, and SparkFun (removing Arduino, Jacdac, and other categories).

#### D. CI / GitHub Pages Workflows
- `6c4db9e7`, `c96fdd20`, `b75e8abf`, `fe50d8ee`, `79d465cf`, `d8fd51dc`, `22044c36`: Adds [`.github/workflows/gh-pages.yml`](.github/workflows/gh-pages.yml) (static deployment + precompiled hexcache for XIAO ESP32-C6, Pico, Pico 2/2 W, XIAO RP2040), pins `ubuntu-24.04`, sets `CMAKE_POLICY_VERSION_MINIMUM=3.5` for CMake 4 compatibility.
- `b6e10c3c`, `c87802b8`, `4d7034e3`: Updates [`.github/workflows/pxt-buildpush.yml`](.github/workflows/pxt-buildpush.yml) to build against `chatelao/pxt` and `chatelao/pxt-common-packages` and run `staticpkg --quick`, `checkdocs`, and `testblocks`.

---

### 3. Companion Repos Supporting `pxt-maker`

#### `chatelao/pxt` (vs. `microsoft/pxt:master` — 10 commits, net 8 effective)
- `c42b6949` + `5b9f38fd`: ESP32-C6 image emitter, Web Serial + `esptool-js` flasher ([`pxtlib/webserial.ts`](https://github.com/chatelao/pxt/blob/master/pxtlib/webserial.ts), [`webapp/src/espflasher.ts`](https://github.com/chatelao/pxt/blob/master/webapp/src/espflasher.ts)), USB-Serial/JTAG hard reset fix, and compile tests.
- `b58b84a1`: CLI `staticpkg --quick`, `PXT_SAVE_HEXCACHE`, and `renderDocs` guard ([`cli/cli.ts`](https://github.com/chatelao/pxt/blob/master/cli/cli.ts)).
- `89d109d3`: Fix `/static/` card image resolution with `relprefix`/`localDir` in `staticpkg` ([`cli/cli.ts`](https://github.com/chatelao/pxt/blob/master/cli/cli.ts), [`webapp/src/codecard.tsx`](https://github.com/chatelao/pxt/blob/master/webapp/src/codecard.tsx)).
- `e32c06d9`: Fix aspect ratio preservation of project share thumbnail ([`react-common/styles/share/share.less`](https://github.com/chatelao/pxt/blob/master/react-common/styles/share/share.less)).
- `fb8ac010`: CLI auto-discovery of `.svg` board icons in `docs/static/libs` ([`cli/cli.ts`](https://github.com/chatelao/pxt/blob/master/cli/cli.ts)).
- `0812518d`: `multiCore` block filtering, `FieldCoreSelector`, and `pxsim` secondary core runtime support.
- `1a04a89a`: Emit `.json` alongside `.hex` in hexcache and fall back to `.json` on 403/failure ([`cli/cli.ts`](https://github.com/chatelao/pxt/blob/master/cli/cli.ts), [`pxtlib/cpp.ts`](https://github.com/chatelao/pxt/blob/master/pxtlib/cpp.ts)).
- *(No-op pair)* `11fb0850` reverted by `3bb214c5`.

#### `chatelao/pxt-common-packages` (vs. `microsoft/pxt-common-packages:master` — 12 commits)
- `cc9ca864`, `5afea2aa`: ESP32-C6 (ESP-IDF v5.5.6) runtime, peripherals (I2C, SPI, buttons, RMT NeoPixel, Serial), Wi-Fi RF switch, GC tag bit-30 fix on ESP32-C6 (`0x40000000`).
- `fb477ee5`, `c102cab5`, `2eaa6f5b`, `63ab0e05`, `9aa628f4`, `0e55a4f3`, `6c014bb9`: ESP32-C6 wireless stacks — ESP-NOW radio + Wi-Fi 6/UDP intercomm + C++ stub tests, BLE 5.3 (NimBLE), SoftAP + Web Dashboard, Thread (OpenThread) & Zigbee 3.0, plus refactors/CI fixes.
- `b16a7e3a`: RP2350 (`libs/core---rp2350`) core platform and 4MB flash support in [`libs/settings/RP2040Flash.cpp`](https://github.com/chatelao/pxt-common-packages/blob/master/libs/settings/RP2040Flash.cpp).
- `d05d9298`: Multi-core secondary main loops (`foreverOnCore`, `onStartOnCore`) for Blocks, GC, RP2040, and dual-core ESP32.
- `a19ad919`: PIO WS2812B NeoPixel driver for RP2040 and CODAL multicore launch fix ([`libs/core---rp2040/platform.cpp`](https://github.com/chatelao/pxt-common-packages/blob/master/libs/core---rp2040/platform.cpp), [`libs/core/light.cpp`](https://github.com/chatelao/pxt-common-packages/blob/master/libs/core/light.cpp)).

#### `chatelao/codal-pi-pico2` (3 commits on top of `codal-pi-pico` `v0.0.10`)
- `02f4a95f`, `20bb470e`, `096409fc`: Configures RP2350 (`PI-PICO2`, Cortex-M33, PICOBIN image definition with C linkage and force-link).

---

## Part 2: Proposed Upstream Cherry-Picks

Organized from **easiest / highest-acceptance standalone PRs** to **larger coordinated multi-repo features**.

### Tier 1 — Small, Zero-Dependency PRs (Ready to Submit Immediately)

These are self-contained bug fixes, hardware models, and tooling improvements with no cross-repo blockers:

| # | Target Upstream Repo | Proposed PR | Commits to Cherry-Pick | Notes |
| :---: | :--- | :--- | :--- | :--- |
| **1** | `espressif/qemu` | **ESP32-C6 APB SARADC peripheral model** | `8146f7ee` | Clean 5-file (+190 LoC) peripheral implementation for calibration & oneshot reads. Consider adding a small qtest in `tests/qtest/esp/` to match upstream's recent commit `9dbef78`. |
| **2** | `microsoft/pxt` | **Fix project share thumbnail aspect ratio** | `e32c06d9` | 4-line CSS fix in `react-common/styles/share/share.less`. |
| **3** | `microsoft/pxt` | **Fix `/static/` card image resolution in `staticpkg`** | `89d109d3` | 2-file fix (`cli/cli.ts`, `webapp/src/codecard.tsx`) for subpath/local static deployments. |
| **4** | `microsoft/pxt` | **Auto-discover `.svg` board icons in `docs/static/libs`** | `fb8ac010` | 1-line improvement in `cli/cli.ts` alongside existing `.jpg`/`.png` discovery. |
| **5** | `microsoft/pxt` | **CLI `staticpkg --quick`, `PXT_SAVE_HEXCACHE`, and `.json` hexcache fallback** | `b58b84a1`, `1a04a89a` | Very useful for static hosting / CDNs where `.hex` triggers 403 or slow rebuilds. |
| **6** | `microsoft/pxt-common-packages` | **RP2040 PIO WS2812B NeoPixel driver** | `a19ad919` *(PIO NeoPixel part; split out multicore fix if submitting before Tier 3)* | Replaces bit-banged NeoPixel timing on RP2040 with deterministic PIO state machine. |
| **7** | `microsoft/pxt-maker` | **Add Seeed Studio XIAO RP2040 board** | `0745ce38`, `17eff8f1`, `e92ad70b` *(drop `gh-pages.yml` hunk)* | Uses existing upstream `core---rp2040`! Completely independent of ESP32-C6, RP2350, or fork changes. |
| **8** | `microsoft/pxt-maker` | **Enable `coloredToolbox: true` & graduate `rpi-pico` from beta** | `d7cf0b6e` + `libs/rpi-pico/pxt.json` hunk from `6aa99968` | Tiny, low-risk polish PR (optional; check if MakeCode prefers `coloredToolbox` off in `pxt-maker`). |

---

### Tier 2 — Self-Contained Hardware Platforms (Small Dependency Chain)

| # | Target Upstream Repos (in merge order) | Proposed PR Stack | Commits to Cherry-Pick | Notes |
| :---: | :--- | :--- | :--- | :--- |
| **9** | 1. `codal-pi-pico2` (publish/upstream)<br>2. `microsoft/pxt-common-packages`<br>3. `microsoft/pxt-maker` | **Raspberry Pi Pico 2 & Pico 2 W (RP2350) support** | • `codal-pi-pico2`: `02f4a95f`..`096409fc`<br>• `pxt-common-packages`: `b16a7e3a`<br>• `pxt-maker`: `15cc8cda`, `6aa99968` *(drop `gh-pages.yml`)*, `fe50d8ee` / `79d465cf` / `d8fd51dc` *(for `pico2-ci.yml`)* | Clean, well-tested platform addition. Upstream `pxt-maker` will need `pxtarget.json` to point at an upstream/canonical `codal-pi-pico2` URL (or Microsoft's mirror) and compile service `codal2pico2`. |
| **10** | 1. `microsoft/pxt`<br>2. `microsoft/pxt-common-packages`<br>3. `microsoft/pxt-maker` | **Multi-core secondary loops (`foreverOnCore` / `onStartOnCore`)** | • `pxt`: `0812518d`<br>• `pxt-common-packages`: `d05d9298` + multicore fix from `a19ad919` + scheduler CI fix from `0e55a4f3`<br>• `pxt-maker`: `7902177e` | Great standalone feature for RP2040 and dual-core ESP32; independent of ESP32-C6. |

---

### Tier 3 — Large Coordinated Platform Stack (RISC-V, ESP32-C6 & Wireless)

Split into a **chip-agnostic RISC-V / ESP-IDF v5 base**, a **thin ESP32-C6 + XIAO board layer**, and **4 independent wireless protocol stacks** so upstream maintainers can review focused, self-contained PRs:

| # | Target Upstream Repos (in merge order) | Proposed PR Stack | Commits to Cherry-Pick | Notes |
| :---: | :--- | :--- | :--- | :--- |
| **11a-1** | 1. `microsoft/pxt`<br>2. `microsoft/pxt-common-packages`<br>3. `microsoft/pxt-maker` | **RISC-V, ESP-IDF v5 & Web Serial Base (chip-agnostic)** | • `pxt`: Web Serial + `esptool-js` (`webserial.ts`, `espflasher.ts`, `5b9f38fd`), unified DROM/IROM segment sorting in `esp.ts`, `backvm.ts`, `buildengine.ts` (from `c42b6949`)<br>• `pxt-common-packages`: `5afea2aa` (GC bit-30 avoidance, generalizable via `PXT_GC_AVOID_BIT30`), RISC-V `scheduler.cpp`/`core.cpp` fixes, ESP-IDF v5 `core---esp32` & shared drivers (I2C, SPI, buttons, RMT NeoPixel), `serial---esp32`, `settings---esp32`, `wifi---esp32` compat (from `cc9ca864`)<br>• `pxt-maker`: `libs/serial---esp32/*` (from `f8185c86`) | Benefits all modern RISC-V / ESP-IDF v5 chips (ESP32-C3, C6, H2, C5, S3, etc.). |
| **11a-2** | 1. `microsoft/pxt`<br>2. `microsoft/pxt-common-packages`<br>3. `microsoft/pxt-maker` | **ESP32-C6 Chip & Seeed Studio XIAO ESP32-C6 Board** | • `pxt`: `esp32-c6` (`chipId: 13`) memmap in `esp.ts`, `esp32c6-image.ts`, `docs/targets/esp32.md` (from `c42b6949`)<br>• `pxt-common-packages`: `libs/core---esp32c6/*`, `CONFIG_IDF_TARGET_ESP32C6` defines in `platform.h`, RF switch hook, `tests/esp32c6-compile-test.js` (from `cc9ca864`)<br>• `pxt-maker`: `esp32c6` variant in `pxtarget.json`, `libs/core---esp32c6/*`, `libs/seeed-xiao-esp32c6/*`, docs/thumbnail, Blink & NeoPixel E2E tests (`f8185c86`, `677560bf`, `be96eda6`) | Thin chip- and board-specific layer on top of **11a-1**. |
| **11b-1** | 1. `microsoft/pxt-common-packages`<br>2. `microsoft/pxt-maker` | **ESP-NOW Radio & Wi-Fi 6 / UDP Intercomm** | • `pxt-common-packages`: `fb477ee5` + public `net.useExternalAntenna` hunk from `6c014bb9`<br>• `pxt-maker`: `6b794b54` + ESP-NOW/UDP HIL tests from `f96da9db` / `44132635` | Adds `libs/radio` ESP-NOW backend, UDP intercomm, and C++ stub unit tests (`cpptests/esp32_intercomm`). |
| **11b-2** | 1. `microsoft/pxt-common-packages`<br>2. `microsoft/pxt-maker` | **BLE 5.3 (NimBLE `bluetooth---esp32`)** | • `pxt-common-packages`: `c102cab5` + atomic BLE flags & shared NVS helper from `6c014bb9`<br>• `pxt-maker`: `ea648284` + BLE HIL tests from `f96da9db` / `44132635` | UART, beacons, scanning, and simulator support for ESP32 BLE 5.3. |
| **11b-3** | 1. `microsoft/pxt-common-packages`<br>2. `microsoft/pxt-maker` | **SoftAP & Drag-and-Drop Web Dashboard (`wifi---esp32`, `net`)** | • `pxt-common-packages`: `2eaa6f5b`, `9aa628f4` + SoftAP cpptest/sim fixes from `0e55a4f3`<br>• `pxt-maker`: `1470d8d4` | Adds `libs/net/dashboard.ts`, SoftAP mode, and embedded HTTP server in `wifi---esp32`. |
| **11b-4** | 1. `microsoft/pxt-common-packages`<br>2. `microsoft/pxt-maker` | **Thread (OpenThread) & Zigbee 3.0 (802.15.4)** | • `pxt-common-packages`: `63ab0e05` + Thread bounds check & shared NVS helper from `6c014bb9`<br>• `pxt-maker`: `cba0fefe` + Thread/Zigbee HIL tests & wireless docs from `f96da9db` / `44132635` | ESP32-C6 IEEE 802.15.4 packages (`thread---esp32c6`, `zigbee---esp32c6`) with simulator shims and E2E tests. |

---

### Keep Fork-Only (Do **Not** Upstream)

| Area | Commits (`pxt-maker` / `pxt`) | Reason to Keep in Fork |
| :--- | :--- | :--- |
| **Gallery & docs pruning** (removing Arduino, Jacdac, etc.) | `2daf6b3c`, `845ab949`, `c1bd55c2`, `533a97d1` | Fork-specific curation for your site; upstream `pxt-maker` hosts all vendor boards. |
| **Christmas Tree 60-LED PCB, `xmas-tree` & `xmas-tree-pro` boards** | `c6eb5272`, `f9c28602`, `1434edfb`, `0ddb162d`, `99b17b45`, `6956323` | Custom hardware products; better distributed as a standalone MakeCode GitHub extension (`pxt-christmas-tree`) or kept in your fork. |
| **Fork CI & GitHub Pages deployment** | `6c4db9e7`, `c96fdd20`, `b75e8abf`, `b6e10c3c`, `c87802b8`, `4d7034e3`, `22044c36` | Hardcodes `chatelao/pxt`, `chatelao/pxt-common-packages`, and GitHub Pages static deployment. |
| **Reverted gulp change** | `pxt`: `11fb0850` + `3bb214c5` | Net no-op; omit completely. |
