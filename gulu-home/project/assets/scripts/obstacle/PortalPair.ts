import { _decorator, Collider2D, Component, Contact2DType, IPhysics2DContact, Node, Vec3 } from 'cc';
import { AnimalController } from '../animal/AnimalController';

const { ccclass, property } = _decorator;

/** A/B 成对传送门：进入 A 从 B 出现，速度方向保持不变。冷却避免来回瞬移。 */
@ccclass('PortalPair')
export class PortalPair extends Component {
    @property(Node)
    portalA: Node | null = null;

    @property(Node)
    portalB: Node | null = null;

    private _cool = new WeakSet<Node>();

    onLoad() {
        this.bind(this.portalA, this.portalB);
        this.bind(this.portalB, this.portalA);
    }

    private bind(from: Node | null, to: Node | null) {
        if (!from || !to) return;
        const col = from.getComponent(Collider2D);
        col?.on(Contact2DType.BEGIN_CONTACT, (_s: Collider2D, other: Collider2D, _c: IPhysics2DContact | null) => {
            const animal = other.getComponent(AnimalController);
            if (!animal || this._cool.has(animal.node)) return;
            animal.node.setPosition(new Vec3(to.position.x, to.position.y, 0));
            this._cool.add(animal.node);
            this.scheduleOnce(() => this._cool.delete(animal.node), 0.25);
        }, this);
    }
}
