import { _decorator, Collider2D, Component, Contact2DType, Vec2 } from 'cc';
import { GravityDir } from '../core/GameTypes';
import { AnimalController } from '../animal/AnimalController';

const { ccclass, property } = _decorator;

@ccclass('SpringBoard')
export class SpringBoard extends Component {
    @property({ type: String })
    dir: GravityDir = GravityDir.Up;

    @property
    impulse = 12;

    onLoad() {
        this.getComponent(Collider2D)?.on(Contact2DType.BEGIN_CONTACT, this.onHit, this);
    }

    private onHit(_s: Collider2D, other: Collider2D) {
        const a = other.getComponent(AnimalController);
        if (!a?.body) return;
        const v = new Vec2();
        if (this.dir === GravityDir.Up) v.y = this.impulse;
        if (this.dir === GravityDir.Down) v.y = -this.impulse;
        if (this.dir === GravityDir.Left) v.x = -this.impulse;
        if (this.dir === GravityDir.Right) v.x = this.impulse;
        a.body.applyLinearImpulseToCenter(v, true);
    }
}
