# Seeed Studio XIAO RP2040

The **Seeed Studio XIAO RP2040** is a compact, thumb-sized development board powered by the dual-core ARM Cortex-M0+ **RP2040** (133 MHz, 264 KB SRAM, 2 MB Flash) with an onboard **WS2812B NeoPixel**, a 3-color **user RGB LED**, and 4 × 12-bit analog inputs.

```sim
forever(function() {

})
```

```package
seeed-xiao-rp2040
```

## Hardware & Pinout

| Pin | RP2040 GPIO | Function | Notes |
| --- | --- | --- | --- |
| `D0`–`D3` | `GPIO26`–`GPIO29` | GPIO / ADC / PWM | Analog-capable (`pins.A0`–`pins.A3`) |
| `D4` / `D5` | `GPIO6` / `GPIO7` | I2C `SDA` / `SCL` | Hardware I2C1, GPIO, PWM |
| `D6` / `D7` | `GPIO0` / `GPIO1` | UART `TX` / `RX` | Hardware UART0, Jacdac (`D6`), GPIO, PWM |
| `D8` / `D9` / `D10` | `GPIO2` / `GPIO4` / `GPIO3` | SPI `SCK` / `MISO` / `MOSI` | Hardware SPI0, GPIO, PWM |
| `LED` | `GPIO25` (Blue) | User RGB LED | Active-low (`pins.LED_R`=`GPIO17`, `pins.LED_G`=`GPIO16`, `pins.LED_B`=`GPIO25`) |
| `NEOPIXEL` | `GPIO12` | Onboard WS2812B | Powered via `GPIO11` (`pins.NEOPIXEL_POWER`, enabled automatically at boot) |

## Flashing (UF2 Bootloader)

1. Hold the **B** (BOOTSEL) button on the top-right of the board.
2. Tap the **R** (RESET) button on the top-left, then release **B** (or hold **B** while plugging in USB-C).
3. A USB mass-storage drive named **RPI-RP2** will appear.
4. Download your `.uf2` file from MakeCode and drag-and-drop it onto **RPI-RP2**.

## Examples

### Onboard NeoPixel & User LED

```typescript
pixel.setBrightness(40)
forever(function () {
    pixel.setColor(PixelColors.Blue)
    pins.LED.digitalWrite(false) // active-low ON
    pause(500)
    pixel.setColor(PixelColors.Green)
    pins.LED.digitalWrite(true)  // active-low OFF
    pause(500)
})
```

### Dual-Core Execution

```typescript
control.runInParallel(function () {
    forever(function () {
        pins.LED_R.digitalWrite(false)
        pause(250)
        pins.LED_R.digitalWrite(true)
        pause(250)
    })
})
```
