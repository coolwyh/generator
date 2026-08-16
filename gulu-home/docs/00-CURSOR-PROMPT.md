# 粘贴到 Cursor 的总指令（Cocos Creator 3.8.8）

把本文件**全文**发给 Cursor。工作区根目录必须是 `gulu-home/`。已安装 Cocos MCP 时优先用 MCP 创建场景和节点；没有 MCP 就按 `docs/08-Cocos-MCP工作流.md` 写出人工搭建清单，同时把脚本和 JSON 补全。

---

你是《咕噜回家》的实现工程师。用 **Cocos Creator 3.8.8** 做 **微信小游戏**，从 0 把工程做到可在编辑器里跑通第 1–6 关，再按阶段补完。

## 0. 绝对约束

1. 引擎版本锁定 **3.8.8**。禁止升级/降级，禁止当成 2.x 或 3.x 通用 API 乱写。
2. 这是 **2D + Box2D** 游戏。`项目设置 → 功能裁剪`：开启 **2D 物理 / Box2D**，关闭 3D 物理、VideoPlayer、WebView。
3. 发布平台：**微信小游戏**，`deviceOrientation = portrait`，设计分辨率 **750×1334**。
4. 玩法以用户给的《咕噜回家》需求文档为准，细节以本仓库 `docs/` 和已有脚本为准。**不要发明新玩法、新动物、新障碍。**
5. 不要做 V1.1 自定义关卡编辑器。只允许预留 `SaveManager` / 关卡 JSON 接口。
6. 不要手写 `.meta` UUID 去覆盖 Creator 已生成的 meta。新资源丢进 `project/assets/` 让编辑器生成 meta。
7. 代码用 TypeScript，`strict` 友好；组件用 `cc._decorator`。物理入口只有 `GravityController.setDir()`。
8. 先完成 **P0 可玩垂直切片**，再 P1、P2。不要一上来做 100 关美术。
9. 资源优先使用仓库里已有 PNG/JPG/WAV。缺的才按 `docs/03-资源清单与生成提示词.md` 用图像生成补。
10. 微信主包目标 < 4MB：背景用 JPG，精灵 256px，远程资源方案写在构建说明里，但 P0 可以全部打进包方便调试。

## 1. 游戏一句话

玩家点上/下/左/右，**整个世界重力瞬间转向**，所有小动物同时向该方向坠落。把每只动物送进**颜色/物种匹配**的家即通关。进错家会被婉拒并回到自己的出生点；已送对的动物保留。

## 2. 工程位置

- Creator 打开：`gulu-home/project/`
- 脚本已在：`project/assets/scripts/`
- 关卡 JSON：`project/assets/resources/levels/`
- 纹理：`project/assets/textures/`
- 音效：`project/assets/audio/sfx/`
- 微信模板：`project/build-templates/wechatgame/`

若 `project/` 不能被 3.8.8 直接打开：用 Creator 新建 **空 2D 项目（3.8.8）**，项目名 `gulu-home`，然后把本仓库的 `assets/`、`build-templates/`、`settings/` 合并进去，保留 Creator 生成的 `library/`。

## 3. 必须创建的场景

用 Cocos MCP（或手动）创建 3 个场景，放到 `assets/scenes/`：

### Boot.scene
- Canvas（750×1334）
- 节点 `Splash` 显示 `textures/backgrounds/splash.jpg`
- 脚本：2 秒后 `director.loadScene('Menu')`

### Menu.scene
- 背景 `bg-play.jpg`
- 标题「咕噜回家」
- 按钮：开始游戏 → 读档进入 `Game`
- 按钮：选关（P1 再做，P0 可隐藏）

### Game.scene（核心）
层级必须如下（名字不要改，脚本在找这些节点）：

```
Canvas
├─ Background          Sprite: bg-play.jpg
├─ Playfield           空节点，LevelManager 往这里实例化
├─ UI
│  ├─ TopBar           关卡号、撤销、重置
│  └─ DPad
│     ├─ BtnUp / BtnDown / BtnLeft / BtnRight
│     └─ 绑定 DPadUI
└─ Systems
   ├─ GravityController
   ├─ LevelManager
   ├─ UndoManager
   ├─ AudioManager
   └─ GameBootstrap
```

`LevelManager.playfield` 拖 Playfield。  
`GameBootstrap.levels / gravity` 拖对应组件。  
`DPadUI` 四个按钮 `clickEvents` 绑 `onClickUp/Down/Left/Right`。

## 4. 必须创建的预制体

全部放到 `assets/prefabs/`，每个动物/家/地块一个 prefab。节点上的组件以脚本注释和 `docs/06-代码架构.md` 为准。

动物 prefab（`prefabs/animals/Frog` 等，**prefab 文件名必须包含类型英文**：frog/chick/fox/lion/dolphin）：

- `Sprite`
- `RigidBody2D`：Dynamic，AwakeOnLoad，EnabledContactListener
- `CircleCollider2D`
- `AnimalController`（animalType 对应）

家 prefab（`prefabs/homes/HomeFrog` 等，名字包含类型）：

- `Sprite`
- `RigidBody2D`：Static
- `CircleCollider2D`：sensor = true
- `HomeController`
- 子节点 `OccupiedWall` 默认 inactive，带静态盒碰撞（入住后当墙）

地块：

- `Wall`：BoxCollider2D + Static RigidBody2D，friction 见 GameConfig
- `Snow`：同上，摩擦极低
- `RampNE/NW/SE/SW`：PolygonCollider2D 直角三角形

障碍：PortalA/PortalB（传感器）、OneWay、GravityField、Spring。Portal 由 LevelManager 按 JSON 成对生成。

## 5. 物理（必须按这个实现）

真实世界里轻重物体落地一样快。本游戏**刻意不做伽利略**：用 `gravityScale` 让重的更快，用 `density` 让重的推得动轻的。

参数只允许改 `GameConfig.ts` 的 `ANIMAL_FEEL`，不要在 prefab 上偷偷改一套。

切换重力：

```ts
PhysicsSystem2D.instance.gravity = GRAVITY_VEC[dir];
```

只允许 `GravityController` 调用。

卡住：2 秒位移 < 2px，给随机冲量。玩家无感知。

进错家：HomeController 弹开后 `resetToSpawn()`。已入住的家不重置。

## 6. 关卡

- 数据驱动。禁止把关卡硬编码在场景里。
- `resources.load('levels/level-00X')`
- 已提供 1–12 关 JSON。P0 先跑通 1、2。
- 坐标：格子，左下为 (0,0)，`tileSize=40`，`cols=16`，`rows=22`
- 生成 13–30 关时遵守教学表（见需求文档），31–100 按难度曲线用 JSON 生成，不要手摆 100 个场景。

## 7. UI 与反馈（P0 最小）

P0 可以没有家长探头骨骼动画，但必须有：

- 进对家：动物消失 + 短音效 `home-success.wav` + 家亮起 occupied
- 进错家：动物回出生点 + `home-fail.wav`（可爱噗声，禁止警报声）
- 全到家：`win.wav`，1.2 秒进下一关
- 方向键：`gravity-switch.wav`

P1 再补：家长表情、领进门、尴尬退两步。

## 8. 验收标准（P0 完成才算第一阶段结束）

在 Creator 预览或微信开发者工具里：

1. 点 ↓，青蛙向下滚。
2. 滚进绿色家，关卡通关，自动进第 2 关。
3. 第 2 关需要 ↓ 再 → 才能到家。
4. 点错方向撞墙会弹，不会死、不会扣生命。
5. 撤销能回到上一次按键前（允许简化为重置关卡，但代码里要留 UndoManager）。
6. 控制台无持续报错。

## 9. 工作顺序（严格执行）

1. 确认工程能用 3.8.8 打开，Box2D 已开。
2. 导入已有 textures/audio/scripts/levels（不要重新生成已有文件，除非要修 bug）。
3. 创建 prefab 和 Game.scene。
4. 跑通 level-001、level-002。
5. 再接 3–6（斜坡、双动物、错误匹配）。
6. 再接 7–12（雪地、传送门、单向门）。
7. 补 Menu/Boot、存档、撤销。
8. 出微信构建说明。

每一步改完跑一次预览。不要平行重构目录。

## 10. 参考文件（必须读完再写代码）

- `docs/01-技术设计文档.md`
- `docs/02-工程目录与小游戏规范.md`
- `docs/04-物理手感与碰撞.md`
- `docs/05-关卡数据规范.md`
- `docs/06-代码架构.md`
- `docs/07-分阶段开发计划.md`
- `docs/08-Cocos-MCP工作流.md`

已有脚本若与文档冲突，**以已有脚本 + GameConfig 为准**，只修 bug，不重写架构。
