# 截图画廊

本页所有画面里的**每一个像素都是代码画出来的**——没有一张贴图、没有一个精灵表、
没有任何外部美术资源。地板是每进一间房烘焙一次的离屏 canvas，角色和敌人是一层层
`arc` / `bezierCurveTo` 叠出来的，警示标识和故障碎片是播种随机撒的。

截图由 `test/gallery.py` 与 `test/visual.py` 自动摆拍生成，可复现。
图看着不过瘾的话，直接去玩：**<https://yisa.codefather.cn>**

- [一局游戏的全过程](#一局游戏的全过程)
- [4 区域 10 层巡礼](#4-区域-10-层巡礼)
- [区域守卫者（Boss）](#区域守卫者boss)
- [战斗与构筑细节](#战斗与构筑细节)
- [移动端](#移动端)
- [自动化测试留影](#自动化测试留影)

---

## 一局游戏的全过程

<table>
<tr>
<td width="50%"><img src="../screenshots/01-title.png" alt="标题界面"><br><b>标题界面</b><br>异常处置队徽志、地铁墙面、警戒光晕，全部实时绘制</td>
<td width="50%"><img src="../screenshots/02-start-room.png" alt="起始房间"><br><b>起始房间</b><br>左上耐久、右上小地图、左下常驻属性面板</td>
</tr>
<tr>
<td><img src="../screenshots/03-shooting.png" alt="发射射弹"><br><b>发射射弹</b><br>射弹继承部分玩家速度，带高度与落地飞溅</td>
<td><img src="../screenshots/04-combat-room.png" alt="战斗房"><br><b>战斗房</b><br>进房门即关闭，清空敌人才开门</td>
</tr>
<tr>
<td><img src="../screenshots/05-room-cleared.png" alt="房间清空"><br><b>房间清空</b><br>掉落硬币、地面留下永久污渍</td>
<td><img src="../screenshots/07-treasure-room.png" alt="补给房"><br><b>补给房</b><br>基座上的道具必得，密码门 + 数据标记</td>
</tr>
<tr>
<td><img src="../screenshots/08-item-picked.png" alt="拾取道具"><br><b>拾取道具</b><br>道具名与效果说明浮现，属性面板同步变化</td>
<td><img src="../screenshots/19-shop.png" alt="商店"><br><b>商店</b><br>第 2 层起出现，三个货架，价格随深度上涨</td>
</tr>
<tr>
<td><img src="../screenshots/10-boss-fight.png" alt="Boss 战"><br><b>Boss 战</b><br>底部血条 + Boss 名，房间锁死</td>
<td><img src="../screenshots/11-boss-defeated.png" alt="击败 Boss"><br><b>击败 Boss</b><br>奖励道具 + 通往下一层的活板门</td>
</tr>
<tr>
<td><img src="../screenshots/13-death-screen.png" alt="报废界面"><br><b>报废界面</b><br>六项统计 + 本局道具清单</td>
<td><img src="../screenshots/14-win-screen.png" alt="通关界面"><br><b>通关界面</b><br>打穿 10 层后撤出末班地铁</td>
</tr>
</table>

---

## 4 区域 10 层巡礼

末班地铁共 4 个区域、10 层：站台层 PLATFORM（L1-2）/ 隧道层 TUNNEL（L3-5）/ 设备层 EQUIPMENT（L6-8）/ 控制层 CONTROL（L9-10）。
每层有独立配色、独立地板烘焙、独立敌人池和独立 Boss 池。四区按蓝灰明度建立深度，警示黄黑做节奏点，故障红只在异常/受击出现，青绿屏幕光集中在仪表与装置。

<table>
<tr>
<td width="50%"><img src="../screenshots/L01-platform.png" alt="Platform"><br><b>L1 · 站台层 PLATFORM</b><br>站台板 + 行车方向板缝 + 黄黑警示带 + 冷白荧光顶灯</td>
<td width="50%"><img src="../screenshots/L02-platform.png" alt="Platform"><br><b>L2 · 站台层 PLATFORM</b><br>闸机、站牌、信号灯，矩形金属框，灯故障时局部转故障红</td>
</tr>
<tr>
<td><img src="../screenshots/L03-tunnel.png" alt="Tunnel"><br><b>L3 · 隧道层 TUNNEL</b><br>纵向轨道槽 + 枕木 + 弧形拱顶，低照度冷青灯具节拍</td>
<td><img src="../screenshots/L04-tunnel.png" alt="Tunnel"><br><b>L4 · 隧道层 TUNNEL</b><br>管线束与电缆夹，接头处黄色小三角警示，蒸汽短脉冲</td>
</tr>
<tr>
<td><img src="../screenshots/L05-tunnel.png" alt="Tunnel"><br><b>L5 · 隧道层 TUNNEL</b><br>检修盖板与轨旁箱，远处青绿雾化光，火花与弧形电弧</td>
<td><img src="../screenshots/L06-equipment.png" alt="Equipment"><br><b>L6 · 设备层 EQUIPMENT</b><br>六边形/矩形模块拼板 + 螺栓编号，高压设备黄黑边框 + FAULT 红故障灯</td>
</tr>
<tr>
<td><img src="../screenshots/L07-equipment.png" alt="Equipment"><br><b>L7 · 设备层 EQUIPMENT</b><br>设备柜与散热片组成阶梯轮廓，中性白混青绿面板光</td>
<td><img src="../screenshots/L08-equipment.png" alt="Equipment"><br><b>L8 · 设备层 EQUIPMENT</b><br>配电箱与机械臂，焊接火花从装置接口产生</td>
</tr>
<tr>
<td><img src="../screenshots/L09-control.png" alt="Control"><br><b>L9 · 控制层 CONTROL</b><br>控制台岛 + 发光网格，垂直服务器柜与悬挂屏幕，扫描扇面与信号噪点</td>
<td><img src="../screenshots/L10-control.png" alt="Control"><br><b>L10 · 控制层 CONTROL（终点）</b><br>最深蓝灰底 + 系统过载红色断续灯带，终点守卫者见 Boss 区</td>
</tr>
</table>

---

## 区域守卫者（Boss）

每个区域守卫者都是独立的状态机 + 独立的程序化绘图，不是换色的同一个模型。
命名采用地铁机械语义（压力罐车 / 清扫机 / 检修炮塔 / 门阵列 等），与 entities.js 显示名同步。

<table>
<tr>
<td width="50%"><img src="../screenshots/BOSS-monstro.png" alt="压力罐车"><br><b>压力罐车 PRESSURE TANK</b> · L1, L2<br>蓄力压扁 → 跳跃冲撞、散射弹幕、高跳砸向落点（红圈预警）+ 环形弹幕，半血狂暴</td>
<td width="50%"><img src="../screenshots/BOSS-duke.png" alt="清扫机"><br><b>清扫机 SWEEPER</b> · L1, L3<br>悬空漂移，召唤机械蚊群、环形吐弹、直线冲刺</td>
</tr>
<tr>
<td><img src="../screenshots/BOSS-larry.png" alt="行李输送带"><br><b>行李输送带 CONVEYOR</b> · L2, L4<br>5 节车体，只走四方向、撞墙朝玩家转向；整条车体都能打也都伤人</td>
<td><img src="../screenshots/BOSS-chub.png" alt="行李拖车"><br><b>行李拖车 BAGGAGE CART</b> · L3, L5<br>三节拖车，与你在某一轴对齐时张嘴蓄力然后高速冲撞，撞墙炸出弹幕</td>
</tr>
<tr>
<td><img src="../screenshots/BOSS-gurdy.png" alt="检修炮塔"><br><b>检修炮塔 REPAIR TURRET</b> · L4, L6<br>钉死在房间顶部的旋转护罩炮塔，5 连扇形弹 / 环形弹 / 召唤飞行小怪</td>
<td><img src="../screenshots/BOSS-monstroII.png" alt="维护压力机"><br><b>维护压力机 HEAVY PRESS</b> · L5, L7<br>两连跳砸、扫射式电弧激光、召唤 Maw / Boom Fly</td>
</tr>
<tr>
<td><img src="../screenshots/BOSS-mom.png" alt="车门网络"><br><b>车门网络 DOOR NETWORK</b> · L6<br>天花板伸下的机械腿，影子锁定后踩击（连石头一起踩碎），只有落地窗口能被打伤；门缝里的监视器持续点射</td>
<td><img src="../screenshots/BOSS-scolex.png" alt="钻掘履带"><br><b>钻掘履带 TRACK DRILL</b> · L7, L8<br>钢甲钻掘机，<b>只有闪光的尾节能被打</b>，大部分时间钻地无敌</td>
</tr>
<tr>
<td><img src="../screenshots/BOSS-momsHeart.png" alt="脉冲电源模块"><br><b>脉冲电源模块 PULSE MODULE</b> · L8<br>顶部悬吊的中枢核心，四套弹幕交替 + 召唤小怪波次，60% 血进二阶段</td>
<td><img src="../screenshots/BOSS-hush.png" alt="广播回声投影"><br><b>广播回声投影 ECHO BROADCAST</b> · L9<br>每掉 20% 血就沉入地面清屏并换位；带缺口的密集弹环、旋转齐射、四向激光十字</td>
</tr>
<tr>
<td><img src="../screenshots/BOSS-satan.png" alt="末班主机"><br><b>末班主机 MAINFRAME</b> · L10<br>三阶段：扇形连射 → 双手半环弹 + 横扫激光 → 离地踩击 + 召唤爆炸蚊</td>
<td><img src="../screenshots/BOSS-isaacBoss.png" alt="信号源"><br><b>信号源 SIGNAL SOURCE</b> · L11<br>三阶段：辐射弹 / 弧线回旋弹 → 激光十字 → 展开翼预判走位冲刺</td>
</tr>
<tr>
<td><img src="../screenshots/BOSS-blueBaby.png" alt="末班幽灵"><br><b>末班幽灵 GHOST TRAIN</b> · L12<br>最终守卫者。与信号源同形但更快，<b>所有射弹带追踪</b>，持续召唤环绕蚊群，六向激光 + 冲刺</td>
<td valign="top"><img src="../screenshots/E-duke-caves.png" alt="隧道层的清扫机"><br><b>同一个守卫者，不同区域</b><br>Boss 池是两选一的，同一层两次进去不一定遇到同一个；换层后配色与地形也跟着变</td>
</tr>
</table>

---

## 战斗与构筑细节

<table>
<tr>
<td width="50%"><img src="../screenshots/A-enemy-lineup.png" alt="敌人"><br><b>普通敌人</b><br>共 15 种，移动与攻击模式各不相同：直线追击、悬空游走、完全固定、撞墙反弹、跳跃逼近、死亡爆炸、正面免伤……</td>
<td width="50%"><img src="../screenshots/B-combat-feedback.png" alt="命中反馈"><br><b>命中反馈</b><br>命中停顿（冻结几帧）、受击几何闪白 + 故障红断续轮廓、机械碎片/电弧/黑烟粒子、击退、屏幕震动</td>
</tr>
<tr>
<td><img src="../screenshots/C-monstro-vomit.png" alt="压力罐车散射"><br><b>弹幕：压力罐车的散射弹幕</b></td>
<td><img src="../screenshots/D-monstro-slam.png" alt="压力罐车砸地"><br><b>预警：压力罐车高跳砸地</b><br>红圈提示落点，落地同时环形弹幕</td>
</tr>
<tr>
<td><img src="../screenshots/H-brimstone-laser.png" alt="ARC WELDER"><br><b>ARC WELDER</b><br>拿到后射击变成蓄力电弧激光，横扫整个房间</td>
<td><img src="../screenshots/09-brimstone.png" alt="ARC WELDER 实战"><br><b>ARC WELDER 实战</b><br>65 件道具里有 21 件会直接改变攻击方式</td>
</tr>
<tr>
<td><img src="../screenshots/Y-familiars.png" alt="僚机与外观"><br><b>道具改变外观</b><br>僚机无人机自动开火、KINETIC SHIELD 护盾泡、SIGNATURE TAG 脚下印记、光环、异常翼</td>
<td><img src="../screenshots/smoke-allitems.png" alt="全道具叠加"><br><b>65 件道具一口气全叠加</b><br>冒烟测试的极端场景，确认没有互相打架的效果</td>
</tr>
<tr>
<td><img src="../screenshots/G-treasure.png" alt="宝物房"><br><b>宝物房基座</b></td>
<td><img src="../screenshots/F-depths-loaded.png" alt="深层满载"><br><b>深层的房间密度</b><br>房间数随深度从 5–6 间增长到 13 间</td>
</tr>
</table>

---

## 移动端

竖屏可玩，横屏画面更大（竖屏会提示旋转）。左下角虚拟摇杆是 360° 模拟量，右下角四向按钮射击。

<table>
<tr>
<td width="33%"><img src="../screenshots/18-mobile-landscape.png" alt="横屏"><br><b>横屏</b></td>
<td width="33%"><img src="../screenshots/17-mobile-portrait-fixed.png" alt="竖屏"><br><b>竖屏</b></td>
<td width="33%"><img src="../screenshots/16-mobile-shooting.png" alt="触控射击"><br><b>触控射击</b></td>
</tr>
</table>

---

## 自动化测试留影

测试全部用 Playwright 真实驱动页面——真键盘 `keyboard.down/up`、真触控 `mouse`，
而不是直接调用内部函数。`test/bot.js` 是一个只通过和人类相同的输入接口
（`__game.press/release/move`）操作的页面内机器人。

<table>
<tr>
<td width="50%"><img src="../screenshots/bot-run-1.png" alt="机器人试玩"><br><b>机器人全流程试玩</b><br>它自己会瞄准前先在某一轴对齐、风筝拉距、躲射弹、绕坑洞、Boss 蓄力时侧向拉开</td>
<td width="50%"><img src="../screenshots/fight-L01-gateArray.png" alt="教学 Boss 实战"><br><b>教学 Boss 实战（gateArray L1）</b><br>机器人在无无敌状态下击杀 180hp 教学门阵列（T12 teachingHp）；真实闭环见 test/realrun_l1_l2.py</td>
</tr>
</table>

完整测试结论见 [README 的自测结果章节](../README.md#自测结果)。
