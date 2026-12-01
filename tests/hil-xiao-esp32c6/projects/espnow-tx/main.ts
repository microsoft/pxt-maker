let txReady = false
radio.setGroup(42)
forever(function () {
    radio.sendNumber(101)
    radio.sendString("HIL_NOW")
    radio.sendValue("temp", 25)
    if (!txReady) {
        txReady = true
        serial.writeLine("HIL_READY:espnow-tx")
    }
    pause(500)
})
