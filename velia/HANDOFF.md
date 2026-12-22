# VELIA 换机交接

## 当前版本
V26 为当前试玩版本，入口为 velia/care26.html。
试玩地址 https://lannifu666-hash.github.io/NieNie/velia/care26.html?v=26

## 本地运行
克隆 NieNie 仓库，进入 velia 目录。通过本地静态 HTTP 服务打开 care26.html。
例如在仓库根目录运行 python -m http.server 8000，然后访问 http://localhost:8000/velia/care26.html 。
需要保留同目录 three.min.js 和 tools18.webp。皮肤图和备用工具素材已内嵌在 HTML 中。

## 当前交互
- 吸附仪持续按住并移动清理，微距窗不显示连续吸出计数。
- 精细镊第一次选中单颗，第二次点击画面任意位置拔出原先选中的黑头。
- 粉刺圈第一次圈选区域，第二次点击画面任意位置挤出原先圈内黑头。
- 护理铲已从工具栏移除。
- V26 使用独立本地存档键 velia.fresh26，旧版文件保留。

## 开发注意
优先修改 care26.html 的对应逻辑。页面包含 WebGL 3D 和 Canvas 兼容模式，两边都需要同步检查。
保留 V22 的黑头外观和原有五个部位、4640 颗黑头及后续护理流程。
测试时检查首次选点、第二次在其他位置点击、工具切换及刷新后的进度。
V26 已在浏览器模拟测试两种模式的两步操作，微信真机效果仍需实机确认。

## 继续开发
打开仓库后告诉 Codex
“先阅读 velia/HANDOFF.md，以 velia/care26.html 为当前版本继续开发，保留历史版本，修改后另存新版本。”
