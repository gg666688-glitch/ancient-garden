# 市井环境录音

下列来源页均标明 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。使用公开 MP3，按场景裁剪、转码，调整高低频和响度。各作者署名及源文件链接保留于此。部分声音在游戏中再做小幅变速、淡化及空间定位。

| 成品文件名 | 作者和原录音 | 用法 |
| --- | --- | --- |
| bed、talk | Lenguaverde · [Chinese speaking crowd](https://freesound.org/people/Lenguaverde/sounds/401906/) | 北京景山公园普通话人群，分开取两个时间段 |
| laugh、laughB | medyk3D · [Child's laugh 1](https://freesound.org/people/medyk3D/sounds/616088/)、[Child's laugh 3](https://freesound.org/people/medyk3D/sounds/616086/) | 跑过时的笑声 |
| chuckle | OBXJohn · [Boy or Young Child Laughing](https://freesound.org/people/OBXJohn/sounds/365632/) | 追逐时的短笑 |
| cheer | craigsmith · [S12-01 Crowd reactions](https://freesound.org/people/craigsmith/sounds/675056/) | 截取 5.70 至 7.95 秒的欢呼 |
| china、clink | TheHiraHira · [Tea cup set down 2](https://freesound.org/people/TheHiraHira/sounds/460241/) | 摊位瓷器碰响 |
| pot | JohnLaVine333 · [Soup.wav](https://freesound.org/people/JohnLaVine333/sounds/405589/) | 汤锅沸腾 |
| step0 至 step5 | vestibule-door · [footsteps shoes on stone](https://freesound.org/people/vestibule-door/sounds/669081/) | 在石路上的不同落脚声 |
| drum | sazanami12 · [Chinese Bass Drum Dagu](https://freesound.org/people/sazanami12/sounds/856550/) | 城楼鼓点 |
| bell | ilmari_freesound · [Lingjiushan bell](https://freesound.org/people/ilmari_freesound/sounds/622799/) | 远寺钟声 |

[处理脚本](../../tools/foley.py) 记录源素材别名与裁剪时段。需要重新裁剪时，将以上源录音按顺序存入 tmp/fx，依次命名为 bed、laugh、laugh2、kid、cheer、cup、soup、step、drum、bell，扩展名均为 mp3。游戏只依赖当前目录已附的 17 段声音。
