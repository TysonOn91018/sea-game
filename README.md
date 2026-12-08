# 海底城市・蘋果農場體驗原型

線上試玩：[https://fumoto0226.github.io/sea-game/](https://fumoto0226.github.io/sea-game/)

這是企劃中「Section 2：經營遊戲」的目前原型，主要測試玩家能否看懂建造、種植、賣貨、招募魚人和升級的流程。每次開啟或重新整理頁面都會從頭開始；遊戲內切換語言會保留當下進度。語言和音效偏好會保存在目前瀏覽器，不會同步到其他裝置。

## 試玩流程

1. 按提示逐步建好蘋果農場。
2. 開始經營後，按下生產按鈕種蘋果。
3. 集滿第一箱後賣出蘋果，換取金幣。
4. 用金幣招募魚人，觀察不同角色的效果。
5. 繼續經營並嘗試升級農場。

目前第一箱需要 30 個蘋果，之後每箱 50 個；每箱基礎收入為 50 金幣。魚人價格、效果和遊玩節奏仍在測試中，請把數值視為原型設定。

## 目前範圍

- 建造步驟採用「每次點擊完成一個部件」，並提供逐步提示。
- 關鍵操作會以動畫或提示對話引導；支援簡體中文與日文切換。
- 建造、手動生產、賣貨和招募有不同的音效回饋。
- 金蘋果效果持續 20 秒。
- 目前聚焦個人經營與建設體驗；排行榜及海上城市總覽不在這個原型的主要流程內。

## 給試玩者的回饋

請特別留意：你是否知道下一步要做什麼？你能否理解賣蘋果、招募魚人和升級農場如何幫助工場發展？有哪一步讓你覺得等待太久、操作太多或看不懂？

## 本機執行

不需要安裝依賴。在此資料夾執行：

```sh
python3 world_server.py --port 5174
```

然後開啟 `http://localhost:5174/`。直接以 `file://` 開啟可能無法正常載入所有素材。


## Firebase 共用工厂地图

游戏 `index.html` 和大屏 `homepage.html` 独立运行，所有玩家共用一张云端地图，不再使用房间码。首次打开游戏时填写公开名字；名字保存到当前浏览器，可从「设置 → 修改工厂名字」更新。`join.html` 也可填写名字后进入。每个浏览器的匿名玩家对应一座工厂，升级更新同一座工厂。清除站点资料会失去匿名身份。

配置完成后，GitHub Pages 可以直接托管页面，不再依赖本地 Python 同步 API。`world_server.py` 和旧 SQLite 数据保留作为历史本地服务，旧房间工厂不会自动上传 Firebase。

### 首次配置

1. 在 Firebase 控制台创建项目，注册 Web 应用，把公开的 `firebaseConfig` 对象填写到 `firebase-config.js` 的 `window.SEA_FIREBASE_CONFIG`。不要放服务账号私钥。
2. 在 Authentication → Sign-in method 中启用 Anonymous（匿名）登录。
3. 在 Authentication → Settings → Authorized domains 中添加实际 GitHub Pages 主机名（例如 `li-kaka.github.io`；以实际发布账号为准）。本地测试也添加 `localhost` 和 `127.0.0.1`。
4. 创建 Cloud Firestore 默认数据库，选生产模式。将本目录 `firestore.rules` 的完整内容复制到 Rules 并发布。规则允许已匿名登录的用户读取地图，只能创建、升级自己的工厂，不能修改其他玩家的工厂或删除数据。
5. 将更新后的静态文件上传现有 GitHub Pages 仓库，包括 `firebase-config.js`、`firebase-world.js`、`factory-sync.js` 和页面素材。项目约定不自动提交或推送。
6. 在电脑打开 `/homepage.html`，在手机打开 `/index.html` 或 `/join.html`，两边无须在同一个 Wi-Fi。

规则只能约束资料结构、归属和升级方向；当前客户端游戏的完成条件不具备服务端防作弊验证。昵称为公开展示资料。

首页首次加载会恢复已有工厂，不重播历史通知；之后收到新工厂会缓缓升起并通知。断线后的新工厂在重连时显示；游戏未同步的工厂保存在当前浏览器待重试。未配置 Firebase 时首页会明确提示，游戏仍可继续，完成的工厂留待配置后同步。旧版房间缓存不会上传。

### 验证

```sh
node --test tests/test_factory_sync.cjs tests/test_firebase_world.cjs
```

目前仍需填入真实 Firebase 配置、启用匿名登录并发布规则，才能验证真实跨设备同步。SDK 使用 Firebase 官方 CDN，离线且尚未加载过 SDK 时不能建立首次连接。

## 首页昼夜变化

首页按查看设备的当地时间更新太阳、月亮、天空渐变和海水明暗。日出固定为 06:00，日落固定为 18:00；这是游戏化的时间表现，不使用定位，也不计算当地真实天文日出日落。每 30 秒校准，后台暂停定时器，回到页面时立即跟随当前时间。

时间逻辑验证：`node --test tests/test_sky_clock.cjs`。


## 角色创建与扫码进入游戏（v1.0.223）

首次打开 `index.html` 会进入 `create/`。完成故事、命名、换装和工厂选择后，完成页会在浏览器本地生成二维码；也可点击「この端末でゲームを始める」。二维码使用同站点 `index.html#fishman=…`，包含版本、名字、10 个穿搭槽位、5 个体型参数和首选工厂。手机可独立导入，不依赖 iPad 的 localStorage，也不需要部署新的云数据库规则。

角色资料通过 `onboarding-profile.js` 校验并保存到 `sea-game-creator-profile-v1`。名字同步到现有工厂地图的名字设置；链接导入完成后会移除地址栏中的角色片段。收到的穿搭会解锁并交给原角色 SVG 引擎恢复。

首选工厂支持苹果、草莓、可可、咖啡、茶叶、羊毛、鸡蛋、猪肉、蜂蜜和牛奶；初期产物文字、图标和身份牌随选择切换。当前建筑场景与经营数值及后续升级仍沿用原游戏的三级流程，尚未新增十套独立建筑或经营平衡。

`?skipCreate=1` 可用于跳过创建的旧流程测试。无效角色链接会回到创建页并显示重建提示。`create/vendor/qrcode.js` 使用 MIT 许可的 qrcode-generator 1.4.4，版权声明保留在文件头。

本地验证：`python3 -m http.server 8767 --bind 127.0.0.1`，打开 `http://127.0.0.1:8767/`。角色 iframe 可用 `python3 character/build-embed.py` 重新打包；其源文件统一位于 `create/wardrobe/`。

自动检查：`node tests/test_onboarding_profile.cjs`，以及现有 `test_factory_sync.cjs`、`test_firebase_world.cjs`、`test_sky_clock.cjs`。
