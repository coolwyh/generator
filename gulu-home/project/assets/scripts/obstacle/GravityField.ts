import { _decorator, Collider2D, Component, Contact2DType, IPhysics2DContact, Vec2 } from 'cc';
import { GRAVITY_MPS2, PTM } from '../core/GameConfig';
import { GravityDir } from '../core/GameTypes';
import { AnimalController } from '../animal/AnimalController';

const { ccclass, property } = _decorator;

/** 局部重力场：动物在区域内额外施加力，不改全局重力。 */
@ccclass('GravityField')
export class GravityField extends Component {
    @property({ type: String })
    dir: GravityDir = GravityDir.Left;

    private _inside = new Set<AnimalController>();

    onLoad() {
        const col = this.getComponent(Collider2D);
        col?.on(Contact2DType.BEGIN_CONTACT, this.enter, this);
        col?.on(Contact2DType.END_CONTACT, this.leave, this);
    }

    private enter(_s: Collider2D, other: Collider2D) {
        const a = other.getComponent(AnimalController);
        if (a) this._inside.add(a);
    }

    private leave(_s: Collider2D, other: Collider2D) {
        const a = other.getComponent(AnimalController);
        if (a) this._inside.delete(a);
    }

    update() {
        const force = new Vec2();
        const mag = GRAVITY_MPS2 * PTM * 0.6;
        if (this.dir === GravityDir.Up) force.y = mag;
        if (this.dir === GravityDir.Down) force.y = -mag;
        if (this.dir === GravityDir.Left) force.x = -mag;
        if (this.dir === GravityDir.Right) force.x = mag;
        for (const a of this._inside) {
            a.body?.applyForceToCenter(force, true);
        }
    }
}
