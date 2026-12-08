# 星际战舰编队｜舰队视觉协助试验

同一道题，三位模型导演。Astra 6.2 主控，三席各自与互不看稿的 Sol 6.2（统一 xhigh 档）技术助手合作，用同一套 Three.js 底座实现舰队与镜头。导演各看了两张带秒点的初稿审片图（共 12 帧），再提出要保留和修改的画面。

| 导演 | 原速成片 | 可运行源码 | 对话与审片 |
| --- | --- | --- | --- |
| DeepSeek V4.1 Flash | [MP4 · 78 秒](https://github.com/nibushiyigeren123-bot/starship-fleet-assist/releases/download/v1.0.0/deepseek-v4.1-flash.mp4) | [源码](DeepSeek%20V4.1%20Flash/作品源码/) | [对话](DeepSeek%20V4.1%20Flash/对话记录.md) · [审片](DeepSeek%20V4.1%20Flash/导演过程/README.md) |
| MiniMax M4 | [MP4 · 78 秒](https://github.com/nibushiyigeren123-bot/starship-fleet-assist/releases/download/v1.0.0/minimax-m4.mp4) | [源码](MiniMax%20M4/作品源码/) | [对话](MiniMax%20M4/对话记录.md) · [审片](MiniMax%20M4/导演过程/README.md) |
| Step 5 | [MP4 · 76 秒](https://github.com/nibushiyigeren123-bot/starship-fleet-assist/releases/download/v1.0.0/step-5.mp4) | [源码](Step%205/作品源码/) | [对话](Step%205/对话记录.md) · [审片](Step%205/导演过程/README.md) |

## 本地播放

下载并解压仓库，在所选导演的 `作品源码` 文件夹里打开终端：

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

用 Chrome 打开 [http://127.0.0.1:8000/](http://127.0.0.1:8000/)，影片会自动循环。Three.js 已随源码提供，无需安装前端依赖；看完按 **Ctrl+C** 停止服务。

## 封面原图

《当有了同样的协助，模型的审美是否能发挥？》的三张高清 PNG：

- [无字原画](封面/七人封面-无字原画.png)（3840 × 2160）
- [16:9 标题封面](封面/七人封面-投稿-16x9.png)（3840 × 2160）
- [4:3 标题封面](封面/七人封面-投稿-4x3.png)（2880 × 2160）

封面由 AI 绘制。Astra、Sol、DeepSeek 的形象来自 [Meow AI Arena](https://github.com/chen-006/meow-ai-arena)，原作署名为「角色形象设计参考：小叶子XIYZ；美术和制作：喵了个猫了个咪了个猫」。MiniMax 依据人物与海螺的截图重绘；阶跃星辰依据本期使用的原立绘重绘。

## 原题与共同材料

原题出自望月星逸《AI 十项全能》的[星际战舰编队](https://octathlon.wendystars.com/decathlon/tasks/visual/starship/)。[完整题面](公共资料/原题/题面.md)取自[上游提交 `f54b6217432465fc7bdb9e2031b34e8f6a2a72df`](https://github.com/Wendystar0628/AI-All-Round-Bench/tree/f54b6217432465fc7bdb9e2031b34e8f6a2a72df)，随附[上游题面许可](公共资料/原题/LICENSE)。

[共同发题](公共资料/原题/首轮导演指令.md)汇集了[协助规则](公共资料/原题/给参测模型.md)和[技术起点](公共资料/技术底座/技术起点.md)。MiniMax M4 首段三次未返回公开导演正文，随后进行了[三轮加试](MiniMax%20M4/对话记录.md)。

各作品附带的 Three.js r170 使用其自身的 [MIT 许可](公共资料/技术底座/vendor/LICENSE-three.txt)。
