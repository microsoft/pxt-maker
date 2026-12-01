# Christmas Tree ESP32-C6

The **Christmas Tree ESP32-C6** is a standalone 60-LED WS2812B Christmas Tree PCB powered by an **ESP32-C6** baseboard (160 MHz RISC-V, 512 KB SRAM, 4 MB Flash) with integrated 2.4 GHz **Wi-Fi 6 (802.11ax)**, **Bluetooth 5.3 (BLE)**, and **IEEE 802.15.4 (Thread & Zigbee 3.0)** radios.

```sim
christmasTree.initTree(TreeType.PCB, 80, true)
christmasTree.fillSegment(TreeSegment.Star, 0xffd700)
christmasTree.show()
```

```package
xmas-tree-pro
```

## Onboard Peripherals

| Peripheral | Pin / Mapping | Notes |
| --- | --- | --- |
| 60× WS2812B LEDs | `D10` (`GPIO18`) | 5 segments (`BoughLow` 0..17, `BoughMid` 18..31, `BoughHigh` 32..44, `Stem` 45..49, `Star` 50..59) |
| Button A | `D5` (`GPIO23`) | Active-low with internal pull-up (`TreeButton.A`) |
| Button B | `D6` (`GPIO16`) | Active-low with internal pull-up (`TreeButton.B`) |
| User LED | `LED` (`GPIO15`) | Active-low yellow user LED on ESP32-C6 baseboard |
| BOOT Button | `input.buttonA` (`GPIO9`) | Baseboard BOOT button |

## Baseboard Expansion Pinout

| Pin | Function | Notes |
| --- | --- | --- |
| `D0`–`D2` | GPIO / ADC | Analog-capable (`pins.A0`–`pins.A2`) |
| `D3`–`D10` | GPIO / PWM | Digital I/O, PWM, Servo, SPI (`D8` SCK, `D9` MISO, `D10` MOSI), I2C (`D4` SDA, `D5` SCL) |
| `D6` / `D7` | UART TX / RX | Hardware serial (`serial`) |
| `GPIO3` / `GPIO14` | RF Switch | Internal vs. external U.FL antenna switch (`net.useExternalAntenna(true)`) |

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
