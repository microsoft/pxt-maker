namespace config {
    // Edge pins D0..D10 mapped to RP2040 GPIOs (XIAO RP2040 baseboard)
    export const PIN_D0 = 26
    export const PIN_D1 = 27
    export const PIN_D2 = 28
    export const PIN_D3 = 29
    export const PIN_D4 = 6
    export const PIN_D5 = 7
    export const PIN_D6 = 0
    export const PIN_D7 = 1
    export const PIN_D8 = 2
    export const PIN_D9 = 4
    export const PIN_D10 = 3

    // Analog inputs (ADC0..ADC3)
    export const PIN_A0 = PIN_D0
    export const PIN_A1 = PIN_D1
    export const PIN_A2 = PIN_D2
    export const PIN_A3 = PIN_D3

    // Default I2C1, UART0, and SPI0 pins
    export const PIN_SDA = PIN_D4
    export const PIN_SCL = PIN_D5
    export const PIN_TX = PIN_D6
    export const PIN_RX = PIN_D7
    export const PIN_SCK = PIN_D8
    export const PIN_MISO = PIN_D9
    export const PIN_MOSI = PIN_D10

    // Onboard 3-color User RGB LED (active-low on XIAO RP2040 baseboard)
    export const PIN_LED_R = 17 | DAL.CFG_PIN_CONFIG_ACTIVE_LO
    export const PIN_LED_G = 16 | DAL.CFG_PIN_CONFIG_ACTIVE_LO
    export const PIN_LED_B = 25 | DAL.CFG_PIN_CONFIG_ACTIVE_LO
    export const PIN_LED = PIN_LED_B

    // Onboard WS2812B NeoPixel on XIAO RP2040 baseboard (data = GPIO12, power enable = GPIO11)
    export const PIN_NEOPIXEL = 12
    export const NUM_NEOPIXELS = 1
    export const PIN_P11 = 11

    // Jacdac single-wire serial
    export const PIN_JACK_TX = PIN_D6
}
