christmasTree.initTree(TreeType.PCB, 255, true);
christmasTree.fillSegment(TreeSegment.Star, 0xffd700);
christmasTree.setPixel(0, 0x00ff00);
christmasTree.show();
serial.writeLine("XMAS PRO FRAME1");

christmasTree.onButtonPressed(TreeButton.A, () => {
    serial.writeLine("XMAS PRO BTN_A");
});

forever(() => {
    pause(20);
});
