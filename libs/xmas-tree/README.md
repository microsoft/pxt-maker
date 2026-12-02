# Christmas Tree RP2040

Standalone MakeCode board for the **Christmas Tree RP2040** 60-LED WS2812B Christmas Tree PCB powered by a **Seeed Studio XIAO RP2040** baseboard (133 MHz dual-core ARM Cortex-M0+, 264 KB SRAM, 2 MB Flash).

- **Onboard 60-LED Tree (`D10` / `GPIO3`):** Built-in `christmasTree` blocks with segments, virtual segments, CIE-L* luminance curve, white balance, and TwinkleFOX palettes.
- **Onboard Buttons (`D5` / `GPIO7`, `D6` / `GPIO0`):** Taster A (`D5`) and Taster B (`D6`) with internal pull-up and debounce.
- **Baseboard Expansion (`D0`–`D10`):** Full RP2040 GPIO, 12-bit ADC (`A0`–`A3`), I2C (`D4`/`D5`), SPI (`D8`–`D10`), onboard WS2812B NeoPixel (`GPIO12`), and dual-core execution.
