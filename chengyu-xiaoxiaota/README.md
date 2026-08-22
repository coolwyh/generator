# 成语消消塔

Cocos Creator **3.8.8** 竖屏 2D。玩法是羊了个羊式叠层 + 在 7 格槽里排出成语。

打开先到**首页大厅**：背景音乐、进入游戏、选择关卡、排行榜、收藏、分享、每日奖励、设置。点进入游戏才进对局。无体力、无内购。

- 产品：`../docs/chengyu-game/功能清单.md`
- 用 Cursor + Cocos 3.8.8 + Cocos MCP 开发（素材也由 Cursor 生成）：`../docs/chengyu-game/开发步骤.md`  
  新仓库请把文档放到 `wechat-game/docs/` 一起打开。

## 用 Creator 打开

1. 安装 Cocos Creator 3.8.8
2. 打开本目录 `chengyu-xiaoxiaota`
3. 设计分辨率 750×1624，竖屏，宽适配
4. 新建 2D 场景，把 `assets/scripts` 里的组件挂上
5. 微信 / 抖音包把 `assets/scripts/platform` 换成官方激励视频和分享

核心规则已经写在 TypeScript 里，不依赖编辑器也能单测：

- `assets/scripts/core/GameModel.ts` 对局
- `assets/scripts/core/LevelFactory.ts` 100 关
- `assets/scripts/core/Save.ts` 本地存档
- `assets/data/idioms.json` 词库

## Web 预览（可直接玩）

在仓库根目录或本目录起静态服务后打开 `preview/index.html`。

```bash
python3 -m http.server 4173
```

浏览器访问 `http://127.0.0.1:4173/preview/`。

分享链接示例：`/preview/?level=12`，超过自己进度时按试玩进入，不跳主线。
