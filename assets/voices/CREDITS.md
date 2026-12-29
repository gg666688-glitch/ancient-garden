# 中文声演

`index.json` 中 25 句为本项目编写，离线合成并随游戏提供。含 5 类摊主各 3 句，3 组双人闲谈与两对孩子的追逐台词。没有真人对白录制，也没有对个人做声音克隆。笑声与人群底声是另外取得的现场录音，详见 [音效出处](../foley/CREDITS.md)。

- 使用 [Kokoro v1.1 中文 ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.1-zh-ONNX/tree/6cc0f0d2ebe369a68b0df87c2b65c1af8c0ac3e3)，上游为 [hexgrad/Kokoro-82M-v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh)。ONNX 模型卡标注 [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0)。
- 预设来自同一仓库的 voices 目录，使用 zf_004、zf_018、zf_024、zf_040、zf_077、zf_086、zm_020、zm_031、zm_033。角色性别为剧中身份。童声使用两种较轻的预设，另调音高、速度与语尾。
- [台词与生成脚本](../../tools/voices.py) 保留读音、断句、局部音高和时长控制。作者工具使用 NumPy、SciPy、ONNX Runtime、Praat-Parselmouth 与 FFmpeg。MP3 生成后，游戏运行和播放不再使用模型或网络。模型权重和合成工具本体未随包分发。
- 首次试音使用的其他合成结果未纳入成品。
