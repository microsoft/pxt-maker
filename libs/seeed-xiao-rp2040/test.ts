// Comprehensive XIAO RP2040 peripheral & NeoPixel verification

// 1. Onboard User RGB LED (active-low: blue=LED, red=LED_R, green=LED_G)
pins.LED.digitalWrite(false);
pause(50);
pins.LED.digitalWrite(true);
pins.LED_R.digitalWrite(true);
pins.LED_G.digitalWrite(true);
pins.LED_B.digitalWrite(true);

// 2. Onboard WS2812B NeoPixel (GPIO12, powered by GPIO11)
pixel.setBrightness(64);
pixel.setColor(PixelColors.Blue);
pixel.setColor(PixelColors.Black);

// 3. External WS2812B Strip on D10 & Christmas Tree PCB
const strip = light.createStrip(pins.D10, 8);
strip.setBrightness(32);
strip.setAll(Colors.Green);

// 4. Digital I/O & Edge Interrupts (D0 = GPIO26)
pins.D0.setPull(PinPullMode.PullUp);
let d0Val = pins.D0.digitalRead();
pins.D0.onEvent(PinEvent.Rise, () => {
    pins.LED.digitalWrite(false);
});

// 5. 12-bit ADC (A0..A3 -> GPIO26..GPIO29)
let adc0 = pins.A0.analogRead();
let adc1 = pins.A1.analogRead();
let adc2 = pins.A2.analogRead();
let adc3 = pins.A3.analogRead();

// 6. PWM & Servo (D2..D5)
pins.D2.analogWrite(512);
pins.D4.analogSetPeriod(20000);
pins.D4.servoWrite(90);
pins.D4.servoSetPulse(1500);

// 7. USB CDC Console Output
console.log("XIAO RP2040 OK");
console.logValue("a0", adc0);

// 8. Hardware I2C (SDA=D4/GPIO6, SCL=D5/GPIO7)
pins.i2cWriteNumber(0x3c, 0x00, NumberFormat.UInt8BE);
let i2cData = pins.i2cReadBuffer(0x3c, 2);

// 9. Hardware SPI (MOSI=D10/GPIO3, MISO=D9/GPIO4, SCK=D8/GPIO2)
pins.spiFrequency(1000000);
pins.spiMode(0);
let spiRx = pins.spiWrite(0x9f);

// 10. Dual-core parallel execution
control.runInParallel(() => {
    pause(10);
});
