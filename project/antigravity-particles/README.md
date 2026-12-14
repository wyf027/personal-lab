# Antigravity 粒子调试页

[下载粒子调试页](https://github.com/wyf027/personal-lab/raw/refs/heads/main/project/antigravity-particles/index.html)，用支持 WebGL 2 的浏览器打开保存的 `index.html`。如果浏览器显示源码，按 ⌘S 或 Ctrl+S 将文件保存为 `index.html`，再双击打开。

已克隆仓库的用户可以直接打开本目录的 [index.html](index.html)。页面内嵌渲染脚本和样式，可离线使用，无需安装依赖或启动服务。

## 试调粒子效果

移动鼠标，观察彩色粒子环如何追随光标。试着把右上角的「粒子大小」从 0.59 调到 1.5，再拖动「扩散强度」，观察圆环附近粒子的位置变化。面板还可以调整三种颜色、内外环宽度和粒子密度。点击左下角的「重置参数」恢复默认值。

## 实现与来源

本实验使用 [Google Antigravity 的粒子组件](https://antigravity.google/_astro/MainParticlesComponent.astro_astro_type_script_index_0_lang.CYDHFUdy.js)，只保留粒子动画和调试控件。页面不包含登录、应用跳转或统计脚本。

原页面的背景容器设置了 `pointer-events: none`，放在其中的面板也收不到鼠标事件。这里将面板单独挂载到 `#controls`，让画布继续忽略点击，面板可以接收点击和拖动。

组件来源与第三方依赖声明见 [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt)。
