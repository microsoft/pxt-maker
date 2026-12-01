forever(function () {
    pins.LED.digitalWrite(false)
    console.log("LED ON")
    pause(100)
    pins.LED.digitalWrite(true)
    console.log("LED OFF")
    pause(100)
})
