import {
    _decorator,
    CircleCollider2D,
    Collider2D,
    Component,
    Contact2DType,
    ERigidBody2DType,
    IPhysics2DContact,
    RigidBody2D,
    Vec2,
    Vec3,
} from 'cc';
import { HOME_TRIGGER_RADIUS, WRONG_HOME_KNOCKBACK } from '../core/GameConfig';
import { AnimalType } from '../core/GameTypes';
import { AnimalController, AnimalState } from '../animal/AnimalController';

const { ccclass, property } = _decorator;

@ccclass('HomeController')
export class HomeController extends Component {
    @property({ type: String })
    homeType: AnimalType = AnimalType.Frog;

    occupied = false;

    onLoad() {
        const body = this.getComponent(RigidBody2D) ?? this.addComponent(RigidBody2D);
        body.type = ERigidBody2DType.Static;
        const sensor = this.getComponent(CircleCollider2D) ?? this.addComponent(CircleCollider2D);
        sensor.sensor = true;
        sensor.radius = HOME_TRIGGER_RADIUS;
        sensor.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
    }

    private onBeginContact(_self: Collider2D, other: Collider2D, _contact: IPhysics2DContact | null) {
        const animal = other.getComponent(AnimalController);
        if (!animal || animal.state === AnimalState.Home || animal.state === AnimalState.EnteringHome) {
            return;
        }
        if (this.occupied) {
            this.reject(animal, true);
            return;
        }
        if (animal.animalType === this.homeType) {
            this.accept(animal);
        } else {
            this.reject(animal, false);
        }
    }

    private accept(animal: AnimalController) {
        animal.state = AnimalState.EnteringHome;
        if (animal.body) {
            animal.body.linearVelocity = new Vec2(0, 0);
        }
        this.occupied = true;
        this.scheduleOnce(() => {
            animal.markHome();
            this.node.emit('home-success', this.homeType);
            this.enableOccupiedCollider();
        }, 0.6);
    }

    private reject(animal: AnimalController, occupiedBounce: boolean) {
        animal.state = AnimalState.Rejected;
        if (animal.body) {
            const delta = new Vec3();
            Vec3.subtract(delta, this.node.position, animal.node.position);
            const dir = new Vec2(-Math.sign(delta.x) || 0, -Math.sign(delta.y) || 1);
            animal.body.applyLinearImpulseToCenter(dir.multiplyScalar(WRONG_HOME_KNOCKBACK), true);
        }
        this.node.emit('home-fail', animal.animalType, occupiedBounce);
        this.scheduleOnce(() => animal.resetToSpawn(), 0.45);
    }

    private enableOccupiedCollider() {
        let wall = this.node.getChildByName('OccupiedWall');
        if (!wall) {
            return;
        }
        wall.active = true;
    }
}
