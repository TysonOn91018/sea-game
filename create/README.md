# 鱼人创建入口

故事是一条可以自由停留的连续长页面。向下滚动时，相邻段落会同时出现在视野中，旁白与插画根据滚动位置逐步显现。页面使用浏览器原生滚动，没有整页吸附、手势拦截或点击换页。

封面 STORY 按钮滚到正文；故事通过连续向下滚动阅读，所有 SKIP 按钮及图片内的图案已移除。START 进入命名、外观编辑和首个工厂选择，完成后可扫码或点击链接进入游戏。返回故事保留阅读位置。开启“减少动态效果”时，文字直接显示，导航不做平滑滚动。

在仓库根目录运行 `python3 -m http.server 8767`，然后打开 `http://127.0.0.1:8767/create/`。需要从仓库根目录启动，以便加载共享角色资料模块和游戏入口。

主要文件：`story.js` 组织连续章节与滚动显现；`creation.js` 处理角色创建；`wardrobe/` 包含 group 项目的服装目录与渲染源。二维码在本地生成，资料格式见根目录 `onboarding-profile.js`。

海発プロジェクトの3枚の写真は、スクロール量に合わせて左・中央・右の順で、一枚ずつ浮かび上がります。

STORY starts slow, continuous automatic reading (about 23 seconds per viewport). Pause/resume is available at the lower left. Native wheel, touch, pointer interaction, navigation keys, or hiding the tab pauses playback; resume continues from the current position. The reader stops at the final START scene without entering character creation. Cover SKIP opens creation directly.
