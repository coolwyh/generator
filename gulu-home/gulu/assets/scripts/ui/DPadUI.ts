import { _decorator, Component } from 'cc';
import { GravityDir } from '../core/GameTypes';
import { GravityController } from '../core/GravityController';
import { LevelManager } from '../level/LevelManager';
import { UndoManager } from '../core/UndoManager';

const { ccclass, property } = _decorator;

@ccclass('DPadUI')
export class DPadUI extends Component {
    @property(GravityController)
    gravity: GravityController | null = null;

    @property(UndoManager)
    undo: UndoManager | null = null;

    @property(LevelManager)
    levels: LevelManager | null = null;

    onClickUp() {
        this.push(GravityDir.Up);
    }
    onClickDown() {
        this.push(GravityDir.Down);
    }
    onClickLeft() {
        this.push(GravityDir.Left);
    }
    onClickRight() {
        this.push(GravityDir.Right);
    }
    onClickUndo() {
        this.undo?.undo();
    }
    onClickReset() {
        const id = this.levels?.current?.id ?? 1;
        this.levels?.loadLevel(id);
    }

    private push(dir: GravityDir) {
        this.undo?.push();
        this.gravity?.setDir(dir);
    }
}
