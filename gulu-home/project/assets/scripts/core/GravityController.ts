import { _decorator, Component, PhysicsSystem2D, Vec2 } from 'cc';
import { GRAVITY_VEC } from './GameConfig';
import { GravityDir } from './GameTypes';

const { ccclass } = _decorator;

/**
 * 全局重力唯一入口。所有方向键只调用 setDir，禁止业务脚本直接改 PhysicsSystem2D.gravity。
 */
@ccclass('GravityController')
export class GravityController extends Component {
    private _dir: GravityDir = GravityDir.Down;
    private _locked = false;

    get dir(): GravityDir {
        return this._dir;
    }

    onLoad() {
        PhysicsSystem2D.instance.enable = true;
        this.setDir(GravityDir.Down, true);
    }

    setLocked(locked: boolean) {
        this._locked = locked;
    }

    setDir(dir: GravityDir, force = false): boolean {
        if (this._locked && !force) {
            return false;
        }
        if (!force && dir === this._dir) {
            return false;
        }
        this._dir = dir;
        const g = GRAVITY_VEC[dir];
        PhysicsSystem2D.instance.gravity = new Vec2(g.x, g.y);
        this.node.emit('gravity-changed', dir);
        return true;
    }
}
