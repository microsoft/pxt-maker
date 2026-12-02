namespace pxsim.visuals {
    mkBoardView = (opts: pxsim.visuals.BoardViewOptions): BoardView => {
        const onboard = (opts.boardDef && opts.boardDef.onboardComponents) || [];
        if (onboard.indexOf("christmastree") >= 0) {
            return new visuals.XmasTreeBoardSvg({
                runtime: runtime,
                theme: visuals.randomTheme(),
                visualDef: opts.visual as BoardImageDefinition,
                boardDef: opts.boardDef,
                disableTilt: false,
                wireframe: opts.wireframe
            });
        }
        return new visuals.MetroBoardSvg({
            runtime: runtime,
            theme: visuals.randomTheme(),
            visualDef: opts.visual as BoardImageDefinition,
            boardDef: opts.boardDef,
            disableTilt: false,
            wireframe: opts.wireframe
        });
    }
}