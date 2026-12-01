// Christmas Tree RP2040 standalone board verification
christmasTree.initTree(TreeType.PCB, 80, true);
christmasTree.fillSegment(TreeSegment.Star, 0xffd700);
christmasTree.setPixel(0, 0x00ff00);
christmasTree.show();

christmasTree.onButtonPressed(TreeButton.A, () => {
    christmasTree.clear();
    christmasTree.show();
});

console.log("Christmas Tree RP2040 OK");
