# 古风游园（长安 · 万家灯火 · 盛唐沉浸玩法升级版）

> An interactive Chinese classical garden experience.

## 1. 项目简介

**古风游园（长安 · 万家灯火）** 是一款基于 Three.js（WebGL 2）与 Web Audio API 构建的 3D 盛唐上元灯市交互式夜游体验。

项目在盛唐长安长街、城楼、楼阁、桃花小院与市集商摊的基础上，集成了 4 位高精度 GLB 主角模型、Blender 精雕盛唐 3D 道具以及多项实景互动玩法：非遗打铁花、夜空手绘/题字千灯成阵、3D 物理投壶、提宫灯夜游、飞檐御风集灵、大唐夜市掌柜、鱼灯巡游、上元猜灯谜与宣纸留影。

项目通过 `esbuild` 将全部源码、GLB 模型、贴图与音频内联打包为单文件离线版 **`长安万家灯火.html`**（约 9.65 MB），双击即可在浏览器离线运行。

---

## 2. 当前开发状态

当前仓库为 **`D:\AI3D-Workstation\changan-integrated` 阶段性基准归档版本**（详见 [版本升级说明.md](版本升级说明.md)）：

- **已完成**：
  - 4 位高精度主角 GLB 模型接入（`assets/four_hero_glbs/`），接入动态灯笼光照网格（`tLamps`）并具备近身礼让与迎客转向
  - 原有 98 位行人长袍膝部穿模修复，全街百人动态市井生态与空间声场
  - Blender 5.3 制作并内嵌的盛唐 3D 道具（打铁花熔炉、青铜双耳投壶、雕翎竹箭、六角红木宫灯、金莲灯灵、茶盏、糖葫芦、枣糕、汤饼碗、油纸伞、团扇等）
  - 实景互动玩法：非遗打铁花（`B`）、千灯成阵手绘/题字（`L`）、3D 物理投壶（`J`）、提宫灯夜游与换灯（`G`/`N`）、长安御风飞檐集灵与自动巡游（`V`/`U`）、胡记茶肆夜市掌柜与 3D 场景实时升级（`K`）、上元猜灯谜（`E`）、鱼灯巡游、夜色氛围（`T`）、宣纸留影（`P`）与玩法速达图（`Tab`）
  - 独立离线打包流程（`npm run build`）与自动化验证脚本（`tools/`）
- **计划中（尚未完成）**：
  - 全街 NPC 进一步全面替换至更高精度标准骨骼与服饰管线（`assets/cc0_npcs/` 多级 LOD 资产已保留在库中供后续接入）
  - 建筑室内空间与更多街区扩展探索
  - 真机低端移动设备与多浏览器长时压测优化

---

## 3. 技术栈及主要依赖

- **渲染引擎**：[Three.js](https://threejs.org/) `0.180.0`（WebGL 2，GLTF/GLB 加载与自定义着色器）
- **开发语言与接口**：原生 JavaScript（ES Module）、HTML5 / CSS3、Web Audio API
- **3D 资产管线**：Blender 5.3 导出 + Meshopt 压缩 GLB 模型、WebP 贴图
- **打包构建**：`esbuild` `0.28.2`（内联 `src/`、`assets/foley/`、`assets/voices/`、`assets/four_hero_glbs/`、`assets/props/` 生成单文件 `长安万家灯火.html`）
- **自动化验证与录制**：`playwright-core` `^1.56.1`、本机 Chrome / Edge、Python、FFmpeg（录屏脚本可选）

---

## 4. 项目目录结构

```text
.
├── 长安万家灯火.html            # 打包完成的单文件离线成品（约 9.65 MB）
├── package.json                 # 项目配置、依赖清单与 npm 脚本
├── package-lock.json            # 依赖版本锁文件
├── .gitignore                   # Git 忽略规则
├── .env.example                 # 可选本地测试工具环境变量模板（运行无需密钥）
├── README.md                    # 项目说明文档
├── 版本升级说明.md               # 盛唐沉浸玩法升级版功能与资产说明
├── ART.md                       # 场景构图与历史阶段验收记录
├── SOURCES.md                   # 素材来源、第三方库与授权记录
├── preview_four_heroes.cmd      # Windows 快速预览脚本
├── src/                         # 主工程源码（27 个模块）
│   ├── main.js / template.html  # 主循环、交互调度、HUD 与界面弹窗
│   ├── city.js / roof.js / market.js / peach.js / festival.js / craft.js / light.js / sky.js
│   │                            # 场景建筑、市集、桃树、灯具、材质、光照与夜空烟花
│   ├── tailor.js / crowd.js / life.js / fourHeroCrowd.js / cc0Crowd.js / propsLoader.js
│   │                            # 角色建模、四主角 GLB、群体行为与 3D 道具加载
│   ├── ironFlower.js / skyLanterns.js / touhu.js / glide.js / stallGame.js / stallShop.js / fishParade.js / postcard.js
│   │                            # 打铁花、千灯成阵、投壶、御风集灵、夜市掌柜、鱼灯巡游与留影
│   └── audio.js / streetSound.js / director.js
│                                # 原创配乐、空间市声与电影运镜
├── assets/                      # 全部 3D 模型、贴图与音频资产
│   ├── four_hero_glbs/          # 4 位高精度主角 GLB 模型
│   ├── props/ & props_raw/      # 11 套盛唐 3D 道具 GLB（优化版与原始版）
│   ├── cc0_npcs/                # CC0 NPC 多级 LOD（lod0/lod1/lod2）与共享动画 GLB
│   ├── foley/                   # 17 段 CC0 环境录音与 CREDITS.md
│   ├── voices/                  # 25 句中文市井台词音频、index.json 与 CREDITS.md
│   ├── stone.webp / beam.webp   # 运行时材质贴图（另保留 stone.png / beam.png 原图）
│   └── THREE-LICENSE.txt        # Three.js MIT 许可全文
└── tools/                       # 构建、启动、实机验证、诊断与录制脚本
```

---

## 5. 安装和启动方法

### 方式一：直接离线体验（无需安装）

直接双击根目录的 **`长安万家灯火.html`**，使用支持 WebGL 2 且开启硬件加速的 Chrome 或 Edge 打开即可离线游玩。建议佩戴耳机体验空间市声。

### 方式二：本地开发环境安装与构建

```bash
# 1. 安装依赖
npm ci

# 2. 重新打包单文件离线成品 长安万家灯火.html
npm run build

# 3. 启动并在系统默认浏览器中打开成品
npm start
```

### 自动化验证脚本（可选，需本机 Chrome）

```bash
npm test            # 主功能与帧率验证（tools/verify.mjs）
npm run route       # 键盘走通三处谜灯路线验证（tools/route.mjs）
npm run spacing     # 群体追逐与避障间距验证（tools/spacing.mjs）
node tools/verify_upgrade.mjs  # 升级版实景玩法验证
```

> 说明：项目运行与构建不需要任何外部 API Key 或后端服务。可选本机工具变量见 `.env.example`。

---

## 6. 操作说明

| 按键 / 操作 | 功能说明 |
| --- | --- |
| `C` | 切换自由漫游与电影运镜（保留漫游位置） |
| `W A S D` / `Shift` | 行走 / 快行（鼠标滚轮亦可小步移动） |
| 鼠标拖动 / 方向键 | 环顾视角、转头 |
| `E` | 智能场景交互（入城、人物夜话、打铁花炉、青铜投壶、猜灯谜；无近目标呼出速达图） |
| `B` | 盛唐非遗 · 打铁花 |
| `L` | 夜空手绘 / 题字 · 千灯成阵 |
| `J` | 盛唐游艺 · 3D 物理投壶 |
| `G` / `N` | 提宫灯夜游 / 切换暖金宫灯、朱红荷灯、碧玉仙灯 |
| `V` / `U` | 长安御风 · 飞檐集灵 / 一键自动御风巡游 |
| `K` | 胡记茶肆 · 大唐夜市掌柜（出餐赚铜钱升级 3D 场景） |
| `R` | 抬头放烟花 |
| `T` / `P` / `Tab` | 夜色氛围切换 / 宣纸留影 / 玩法速达图 |
| `M` / `Q` / `F` / `H` | 开关声音 / 切换三档画质 / 全屏 / 清屏 |
| `Space` / `Home` | 暂停或继续 / 返回当前模式起点 |
| 触摸屏 | 左下摇杆移动、拖动环顾、点击界面按钮操作 |

---

## 7. 主要功能介绍

1. **高精度四主角与百人市井生态**：4 位高精度 GLB 主角融入长安灯笼光照网格并支持近身迎客，98 位街市行人修复膝部穿模，配合 17 段 CC0 环境音效与 25 句本地神经语音构建空间声场。
2. **盛唐非遗打铁花**：蓄力挥勺抛起炽热铁水球，半空炸裂为 2,200 道速度拉伸柳丝火花，真实弹跳溅落青石板并联动全街光照与围观行人。
3. **千灯成阵手绘与题字**：支持鼠标手绘、输入 1~4 个汉字或一键选词，召唤 220 盏孔明灯在城楼夜空拼出书法星阵。
4. **3D 物理投壶与提灯夜游**：实时抛物线瞄准、入樽与贯耳双判定；第一人称手持 Blender 精雕六角红木宫灯并照亮青石板路面。
5. **长安御风飞檐集灵**：6 自由度无碰撞御风飞行与一键自动巡游，沿屋脊收集 12 枚金莲灯灵。
6. **大唐夜市掌柜与场景实时升级**：60 秒出餐生成 3D 茶盏/元宵/花灯，赚取铜钱实时点亮华灯连廊、旋转走马灯楼与三连波铁花大典。

---

## 8. 资源及第三方素材说明

详细记录见 [SOURCES.md](SOURCES.md)、[assets/foley/CREDITS.md](assets/foley/CREDITS.md) 与 [assets/voices/CREDITS.md](assets/voices/CREDITS.md)：

- **Three.js r180**：MIT 许可，见 [assets/THREE-LICENSE.txt](assets/THREE-LICENSE.txt)。
- **3D 模型与贴图**：4 位主角模型（`assets/four_hero_glbs/`）、11 套盛唐 3D 道具（`assets/props/`）、CC0 NPC 多级 LOD（`assets/cc0_npcs/`）与石板/梁枋贴图均完整保存在 `assets/`。
- **音效与语音**：17 段 CC0 环境录音与 25 句本地神经语音合成台词，离线打包运行无需外部接口。
- **字体**：优先调用本机系统楷体/行楷/衬线字体，未随包分发商业字体文件。

---

## 9. 后续开发方向（计划中）

- [ ] **计划中**：将 `assets/cc0_npcs/` 多级 LOD 角色进一步整合至全街 NPC 替换方案
- [ ] **计划中**：扩充建筑室内空间与更多可交互盛唐市集摊位
- [ ] **计划中**：开展真机低端移动设备与多浏览器长时性能调优
