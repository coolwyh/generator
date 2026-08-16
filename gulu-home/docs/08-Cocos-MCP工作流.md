# Cocos MCP 工作流（Creator 3.8.8）

本环境不一定带 Cocos MCP。在 **本机 Cursor + 已打开的 Creator 3.8.8 工程** 上按下面做。MCP 工具名以你安装的插件为准（常见：创建节点、挂组件、设属性、保存场景）。没有 MCP 时，把本节当成人工 Checklist，一项项在编辑器点。

## 1. 连接前检查

- Creator 版本显示 3.8.8
- 打开的工程路径是 `gulu-home/project`
- 脚本编译无红字
- 项目设置里 2D 物理为 Box2D

## 2. MCP 优先做的事（不要用 MCP 写玩法代码）

MCP 擅长：建场景树、加 Sprite、加 Button、挂已有脚本、拖引用。  
代码和 JSON 已经在仓库里，**不要让 MCP 重新生成一套脚本。**

## 3. Game.scene 节点表

全部挂在 Canvas 下。Canvas 设计分辨率 750×1334。

| 节点路径 | 组件 | 关键属性 |
| --- | --- | --- |
| Canvas/Background | Sprite | spriteFrame = bg-play.jpg，铺满 |
| Canvas/Playfield | UITransform | 锚点 0.5,0.5，居中偏上 |
| Canvas/UI/TopBar/LabelLevel | Label | 初始「第 1 关」 |
| Canvas/UI/TopBar/BtnUndo | Button | click → DPadUI.onClickUndo |
| Canvas/UI/TopBar/BtnReset | Button | click → DPadUI.onClickReset |
| Canvas/UI/DPad/BtnUp | Button+Sprite | onClickUp |
| Canvas/UI/DPad/BtnDown | Button+Sprite | onClickDown |
| Canvas/UI/DPad/BtnLeft | Button+Sprite | onClickLeft |
| Canvas/UI/DPad/BtnRight | Button+Sprite | onClickRight |
| Canvas/Systems | — | 空节点 |
| Canvas/Systems/Gravity | GravityController | |
| Canvas/Systems/Levels | LevelManager | playfield、gravity、三组 prefab 数组 |
| Canvas/Systems/Undo | UndoManager | gravity、playfield |
| Canvas/Systems/Audio | AudioManager + AudioSource | 五个 clip |
| Canvas/Systems/Boot | GameBootstrap | levels、gravity、startLevel=1 |
| Canvas/UI | DPadUI | gravity、undo、levels |

DPad 放屏幕下半：Y ≈ -420。四键菱形排列。

## 4. 动物 Prefab 搭建步骤（以 Frog 为例）

1. 空节点 `frog`，layer UI_2D。
2. UITransform 内容 64×64。
3. Sprite = `textures/characters/frog`。
4. Add **RigidBody2D**：Type Dynamic，Gravity Scale 先随便，运行时被脚本覆盖。AwakeOnLoad 勾选。Enabled Contact Listener 勾选。Bullet 勾选。
5. Add **CircleCollider2D**：Radius 18，Density 0.35。
6. Add **AnimalController**：animalType = `frog`。
7. 拖到 `assets/prefabs/animals/frog.prefab`。
8. 复制出 chick/fox/lion/dolphin，换图和 animalType。

家 Prefab：

1. 节点 `HomeFrog`。
2. Sprite = home-frog。
3. RigidBody2D Static。
4. CircleCollider2D Sensor，radius 28。
5. HomeController homeType=frog。
6. 子节点 OccupiedWall：Sprite occupied.png + BoxCollider2D + Static RigidBody，默认 active=false。

墙 Prefab：Sprite wall.png + Static + BoxCollider2D size 40×40。

斜坡：Sprite 对应 ramp-* + PolygonCollider2D 三点。编辑器里用 Physics Debug 看线是否贴图。

## 5. LevelManager 数组怎么填

在 Inspector 里：

- `animalPrefabs`：frog, chick, fox, lion, dolphin 五个
- `homePrefabs`：五个 Home*
- `tilePrefabs`：wall, snow, ramp-ne, ramp-nw, ramp-se, ramp-sw

缺一个，JSON 里对应 type 会 `console.warn('missing prefab')` 然后关卡残缺。

## 6. 障碍生成

P0 可以先不接 JSON 的 obstacles。P2 在 `LevelManager.build` 里按 `data.obstacles` instantiate。传送门一次生成两个节点并加 `PortalPair`。

## 7. 预览顺序

1. 把起始场景设为 Game（P0 可跳过 Boot）。
2. 点击预览。
3. 若动物不动：检查 Box2D 是否启用、GravityScale 是否 0、body type 是否 Dynamic。
4. 若穿过墙：检查 collider 是否在同一物理分组、墙是否 Static。
5. 若 JSON 加载失败：确认文件在 `assets/resources/levels/` 且文件名 `level-001`。

## 8. 微信预览

1. 构建发布 → WeChat Mini Game → portrait。
2. 生成后用微信开发者工具打开 `build/wechatgame`。
3. 详情 → 本地设置 → 不校验合法域名（P0）。
4. `libVersion` 用 `latest`（模板已写）。

## 9. MCP 失败时

不要改玩法。改为输出一份「编辑器点击步骤」给用户，并保证脚本可编译。
