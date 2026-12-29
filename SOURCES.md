# 素材来源与授权记录

## 交付内容

- 运行库为 [Three.js r180](https://github.com/mrdoob/three.js/tree/r180)，MIT 许可。版权及许可全文见 [THREE-LICENSE.txt](assets/THREE-LICENSE.txt)，同时已嵌入 HTML。
- 建筑、花轿、器物、游人、桃树、动画、天气及灯光由本项目的代码在本地生成。石板贴图 `assets/stone.png` 与梁枋彩画 `assets/beam.png` 通过内置图像生成工具为本项目生成，WebP 是分发副本。梁枋彩画从上到下为牡丹、青绿莲纹、木雕云纹、回纹。其余纹理与招牌在运行时生成。
- 原创配乐、拨弦、笛音、猜谜提示与烟花爆响由本项目的 Web Audio 合成。
- 第二版收录了 17 段经过裁剪和混音的 CC0 环境音效，包括北京景山公园实录、儿童笑声、器物、脚步、钟鼓和欢呼。[环境录音及出处](assets/foley/CREDITS.md) 逐项记录了作者、源文件与使用方式。
- 25 句中文叫卖、对谈及儿童台词用 Kokoro 中文模型在本机合成，其中儿童音色另作调整。台词、读音、音色与生成工具见 [中文配音说明](assets/voices/CREDITS.md)。运行时只解码已经打包的声音，无需连接外部服务。
- 三段展示视频由游戏画布和同一时刻的 Web Audio 输出同步录制。MP4 编码使用本机 FFmpeg，未另外配音。第一版保留在原备份包。
- 网页与招牌从本机可用字体中选择华文行楷、楷体或衬线字体，无字体文件随包分发。对外商用前可采用持有相应许可的字体重新录制。
- 构建和测试使用 esbuild、Playwright Core、Chrome 和 FFmpeg。工具本体未打入交付包。开发依赖版本在 package-lock.json 中锁定。

## 视觉参考

原始压缩包由用户提供，包含主图和来源清单。参考图只用于构图、比例和光色研究，未贴入游戏、视频或随交付包分发。参考图权利归各自权利人，链接本身不提供再利用授权。

| 组别 | 参考 | 采用的视觉线索 |
| --- | --- | --- |
| 00 | 用户提供的 00_main.webp | 远门中轴、近景屋檐、花树与灯影 |
| 01 | [古城](https://p1-tt.byteimg.com/origin/pgc-image/86cce08ddc4947799d2976cce97d01f3) | 重叠天际线与城门 |
| 02 | [楼阁](https://media.sketchfab.com/models/b9649f9d3159405984405f649c8c11be/thumbnails/a03623efcca746429439ada6e7151259/8ceaaf24145f4cfd95578d85b14fc7c2.jpeg) | 柱跨、台基和出檐 |
| 03 | [屋面](https://s3.envato.com/files/199092143/3DO_previews/all.jpg) | 瓦垄、飞檐和脊端 |
| 04 | [街市](https://nie.res.netease.com/r/pic/20260306/bd7c476b-1e0d-4a8f-9be9-46931c458263.png) | 悬灯与视线上方的留白 |
| 05 | [庭院](https://bucket-image.inkmaginecms.com/version/hd/1/image/2025/05/13eebd5b-6d33-4f6c-bd11-ea0ce51c3802.jpg) | 院落与店铺转折 |
| 06 | [建筑](https://media.fab.com/image_previews/gallery_images/979573ce-9978-4875-80b4-20120ac93fc4/750e75c6-ce27-4430-bf48-a90b09af1415.jpg) | 檐下结构和栏杆 |
| 07 | [游玩视点](https://p2.bahamut.com.tw/B/2KU/04/7051ace653ffc25046e0d87c261us8w5.JPG?v=1751513909999) | 街层透视与铺装 |
| 08 | [原灯光链接](https://pic.vjshi.com/2023-07-05/84ab23dc8ffa4dc08c6ea37059621034/online/main.jpg?x-oss-process=style%2Fvideo_cover_20231101) 返回 403，补用[大唐芙蓉园灯会实景](https://k.sina.com.cn/article_2818328853_a7fc491500100h27d.html) | 暖色明暗与反射 |
