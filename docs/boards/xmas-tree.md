# Christmas Tree RP2040

The **Christmas Tree RP2040** is a standalone 60-LED WS2812B Christmas Tree PCB powered by a **Seeed Studio XIAO RP2040** baseboard (133 MHz dual-core ARM Cortex-M0+, 264 KB SRAM, 2 MB Flash).

```sim
christmasTree.initTree(TreeType.PCB, 80, true)
christmasTree.fillSegment(TreeSegment.Star, 0xffd700)
christmasTree.show()
```

```package
xmas-tree
```

## Onboard Peripherals

| Peripheral | Pin / Mapping | Notes |
| --- | --- | --- |
| 60× WS2812B LEDs | `D10` (`GPIO3`) | 5 segments (`BoughLow` 0..17, `BoughMid` 18..31, `BoughHigh` 32..44, `Stem` 45..49, `Star` 50..59) |
| Button A | `D5` (`GPIO7`) | Active-low with internal pull-up (`TreeButton.A`) |
| Button B | `D6` (`GPIO0`) | Active-low with internal pull-up (`TreeButton.B`) |
| User RGB LED | `LED` (`GPIO25` Blue) | Active-low (`pins.LED_R`=`GPIO17`, `pins.LED_G`=`GPIO16`, `pins.LED_B`=`GPIO25`) |
| Onboard NeoPixel | `NEOPIXEL` (`GPIO12`) | Powered via `GPIO11` (`pins.NEOPIXEL_POWER`, enabled automatically at boot) |

## Baseboard Expansion Pinout

| Pin | Function | Notes |
| --- | --- | --- |
| `D0`–`D3` | GPIO / ADC | Analog-capable (`pins.A0`–`pins.A3`) |
| `D4`–`D10` | GPIO / PWM | Digital I/O, PWM, Servo, SPI (`D8` SCK, `D9` MISO, `D10` MOSI), I2C (`D4` SDA, `D5` SCL) |

## Example: TwinkleFOX + Button Mode Switch

```typescript
let palette = TreePalette.RetroC9
christmasTree.initTree(TreeType.PCB, 90, true)

christmasTree.onButtonPressed(TreeButton.A, function () {
    palette = christmasTree.nextPalette(palette)
})

forever(function () {
    christmasTree.renderTwinkleTree(palette, palette, 4, 5, 0x000000)
    christmasTree.show()
    pause(30)
})
```
