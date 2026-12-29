# 末日灯塔（小样）

![画面](shots/title.jpg)

在线试玩：https://wangyuanpei8-del.github.io/last-lighthouse/

单塔塔防。转动光柱照住丧尸，机枪自动开火。Three.js 0.180，自带在 vendor/，无需构建，任意静态服务器打开 index.html。
- 模型：tools/ 里 `npm install` 后 `node build.mjs [名字前缀]`，输出 assets/models.json。丧尸在 zombies.mjs，硬表面在 solids.mjs。
- 玩法数值在 js/main.js（plan 波次、hit 伤害、onClaw 掉血、HALF 光柱宽度），丧尸动作和布娃娃在 js/horde.js。
- 测试：`index.html?bot&q=1` 不自动跑帧，用 window.__g.step(1/60) 推进。
