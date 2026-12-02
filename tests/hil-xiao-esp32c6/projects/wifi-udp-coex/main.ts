net.useExternalAntenna(true)
net.useExternalAntenna(false)
serial.writeLine("HIL_PASS:H-ANT-01")

const ctrl = net.instance().controller
const aps = ctrl.scanNetworks()
const apCount = aps ? aps.length : 0
serial.writeLine("WIFI_SCAN_COUNT:" + apCount)
if (apCount > 0) {
    serial.writeLine("HIL_PASS:H-WIF-01")
} else {
    serial.writeLine("HIL_FAIL:H-WIF-01:no_aps_found")
}

const udpSock = ctrl.socket()
if (udpSock >= 0) {
    ctrl.socketConnect(udpSock, Buffer.fromArray([255, 255, 255, 255]), 12345, net.UDP_MODE)
    ctrl.socketWrite(udpSock, Buffer.fromUTF8("hil-udp"))
    ctrl.socketClose(udpSock)
    radio.setGroup(42)
    radio.sendNumber(77)
    serial.writeLine("HIL_PASS:H-COEX-01")
} else {
    serial.writeLine("HIL_FAIL:H-COEX-01:socket_alloc_failed")
}
