# 咕噜回家 · Cocos Creator 3.8.8 开发文档包

这是一份**可直接复制到 Cursor IDE** 的从 0 开发包，目标引擎锁定 **Cocos Creator 3.8.8**，发布平台为 **微信小游戏（竖屏）**。

## 你现在要做什么

1. 安装 **Cocos Creator 3.8.8**（版本必须一致，不要用 3.8.2 / 3.8.6 顶替）。
2. 把整个 `gulu-home/` 目录复制到本机。
3. 用 Creator **打开 `gulu-home/project/`**（若打不开，按 `docs/02-工程目录与小游戏规范.md` 新建空 2D 工程后把 `assets/` `settings/` `build-templates/` 拷进去）。
4. 在 Cursor 打开 `gulu-home/`，安装 **Cocos MCP**，把 `docs/00-CURSOR-PROMPT.md` **全文粘贴**给 Cursor，让它按文档生成场景、预制体和剩余关卡。
5. 构建目标选 **WeChat Mini Game**，方向 **portrait**。

## 文档索引

| 文件 | 用途 |
| --- | --- |
| [docs/00-CURSOR-PROMPT.md](docs/00-CURSOR-PROMPT.md) | **粘贴到 Cursor 的总指令** |
| [docs/01-技术设计文档.md](docs/01-技术设计文档.md) | 玩法落地、模块边界、场景流 |
| [docs/02-工程目录与小游戏规范.md](docs/02-工程目录与小游戏规范.md) | 3.8.8 目录、包体、构建 |
| [docs/03-资源清单与生成提示词.md](docs/03-资源清单与生成提示词.md) | 全部美术/音效提示词 |
| [docs/04-物理手感与碰撞.md](docs/04-物理手感与碰撞.md) | 重力、质量、摩擦 |
| [docs/05-关卡数据规范.md](docs/05-关卡数据规范.md) | JSON 关卡格式 |
| [docs/06-代码架构.md](docs/06-代码架构.md) | 脚本职责 |
| [docs/07-分阶段开发计划.md](docs/07-分阶段开发计划.md) | P0→P4 实现顺序 |
| [docs/08-Cocos-MCP工作流.md](docs/08-Cocos-MCP工作流.md) | 用 MCP 搭场景 |

## 已经生成好的内容

- `project/`：Cocos 3.8.8 工程骨架（脚本、关卡 JSON、纹理、音效、微信构建模板）
- `assets-source/`：Cursor 生成的原画（角色 / 家 / 障碍 / UI / 背景）
- `project/assets/textures/`：已缩放、去底的游戏用图
- `project/assets/audio/sfx/`：占位音效（可后续替换）
- `project/assets/resources/levels/level-001.json` ~ `level-012.json`：前 12 关数据
- `project/assets/scripts/`：核心玩法 TypeScript

## 引擎硬约束

- Creator **3.8.8**
- 2D 项目，物理必须是 **Box2D**（不要 Builtin 2D）
- 关闭 3D 物理 / Video / WebView，控制微信主包
- 设计分辨率 **750 × 1334**，竖屏
- 自定义关卡是 V1.1，V1.0 只预留接口，不要做编辑器
