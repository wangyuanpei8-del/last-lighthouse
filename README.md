# 末日灯塔

![画面](shots/battle.jpg)

在线试玩：https://wangyuanpei8-del.github.io/last-lighthouse/

海中小岛上只有一座灯塔，丧尸从四面的海里爬上来。光柱照住的丧尸会变慢并被开火。打倒丧尸攒补给，用补给招兵和晋升，每守住一波给灯塔添一样装备，守满 12 波天亮，之后可以继续守。

操作：鼠标或手指转光柱。数字键 1 到 5 招募，Shift 加数字晋升，1 到 3 选装备，回车开始下一波。

## 开发
Three.js 0.180，自带在 vendor/，无需构建，任意静态服务器打开 index.html。
- js/upgrades.js：升级项目、每波的敌人、敌人血量和速度的成长。
- js/crew.js：五个兵种的价格、伤害、射程、晋升。
- js/horde.js：丧尸的种类、动作、布娃娃。js/world.js：小岛。js/fx.js：特效。js/main.js：流程、界面、画质。js/assets.js：模型读取和自写的光照（直接画到屏幕，不经过后期合成）。
- 模型：tools/ 里 `npm install` 后 `node build.mjs [名字前缀]`，输出 assets/models.json。人物在 zombies.mjs，硬表面在 solids.mjs。
- 测试：`index.html?bot&q=1` 不自动跑帧，用 window.__g.step(1/60) 推进。
