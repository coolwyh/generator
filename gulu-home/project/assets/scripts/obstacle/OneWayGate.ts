import { _decorator, Collider2D, Component, Contact2DType, IPhysics2DContact, Vec2 } from 'cc';
import { GravityDir } from '../core/GameTypes';
import { AnimalController } from '../animal/AnimalController';

const { ccclass, property } = _decorator;

/** 只允许从箭头方向穿过；反向视为墙。实现：传感器检测反向速度则把速度投影掉。 */
@ccclass('OneWayGate')
export class OneWayGate extends Component {
    @property({ type: String })
    allowDir: GravityDir = GravityDir.Right;

    onLoad() {
        const col = this.getComponent(Collider2D);
        col?.on(Contact2DType.BEGIN_CONTACT, this.onHit, this);
    }

    private onHit(_self: Collider2D, other: Collider2D, contact: IPhysics2DContact | null) {
        const animal = other.getComponent(AnimalController);
        if (!animal?.body) return;
        const v = animal.body.linearVelocity;
        const allowed =
            (this.allowDir === GravityDir.Right && v.x > 0) ||
            (this.allowDir === GravityDir.Left && v.x < 0) ||
            (this.allowDir === GravityDir.Up && v.y > 0) ||
            (this.allowDir === GravityDir.Down && v.y < 0);
        if (!allowed) {
            if (contact) {
                contact.disabled = true;
            }
            animal.body.linearVelocity = new Vec2(
                this.allowDir === GravityDir.Left || this.allowDir === GravityDir.Right ? 0 : v.x,
                this.allowDir === GravityDir.Up || this.allowDir === GravityDir.Down ? 0 : v.y,
            );
        }
    }
}
