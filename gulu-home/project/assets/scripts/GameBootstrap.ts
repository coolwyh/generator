import { _decorator, Component, PhysicsSystem2D } from 'cc';
import { GravityController } from './core/GravityController';
import { LevelManager } from './level/LevelManager';
import { SaveManager } from './save/SaveManager';

const { ccclass, property } = _decorator;

@ccclass('GameBootstrap')
export class GameBootstrap extends Component {
    @property(GravityController)
    gravity: GravityController | null = null;

    @property(LevelManager)
    levels: LevelManager | null = null;

    @property
    startLevel = 1;

    onLoad() {
        PhysicsSystem2D.instance.enable = true;
        const saved = SaveManager.load();
        const id = saved.currentLevel || this.startLevel;
        this.levels?.loadLevel(id);
        this.levels?.node.on('level-cleared', this.onCleared, this);
    }

    private onCleared(id: number) {
        SaveManager.unlock(id + 1);
        this.scheduleOnce(() => this.levels?.loadLevel(id + 1), 1.2);
    }
}
