# iOS 侧载包的构建与更新说明

本文档说明本仓库（`leochen522/folo`，分支 `build-064`）如何把定制版 Folo 编译成 iOS 可直接侧载的安装包，以及相对上游定制版（0.5.11）做了哪些个性化更新。

上游定制源：[luoshuhui/folo](https://github.com/luoshuhui/folo) ｜ 官方开源项目：[RSSNext/follow](https://github.com/RSSNext/follow)

---

## 1. 构建思路

### 1.1 核心约束

iOS 应用**必须**在 macOS + Xcode 上编译，而本机是 Windows、没有 Mac。因此构建不在本地做，而是交给 CI：

- 编译器：GitHub Actions 的 GitHub 托管 macOS runner（`macos-26`，Apple Silicon，3 vCPU / 7 GB）
- 产出：**未签名**的 `Folo-unsigned.ipa`（`Payload/Folo.app` 打包，arm64）
- 签名：交给你在手机上用 LiveContainer / SideStore / AltStore 自己签

**为什么出未签名包**：ad-hoc 分发需要付费 Apple 开发者账号（$99/年）的证书与设备 UDID 登记。侧载工具本身就是签名方，所以 CI 侧只需 `CODE_SIGNING_ALLOWED=NO` 出一个可被第三方签名的干净包，既不需要证书，也不需要开发者账号。

### 1.2 分支与基线

| 项 | 值 |
| --- | --- |
| 构建分支 | `build-064` |
| 上游基线 | `RSSNext/follow` 的 `dev` 分支（mobile **0.6.4**） |
| 为什么用 dev | 官方 `main` 是 0.6.3，`dev` 比 `main` 多 10 个提交，0.6.4 是当前最新 |
| 定制提交 | 12 个（来自定制源），全部重放到 0.6.4 之上 |

基线升级过程：定制提交与上游重叠的只有 9 个文件，其中真正冲突的 4 个（`summary/store.ts`、`translation/store.ts`、`user/store.ts`、桌面端 `ByokProviderModalContent.tsx`）已按 0.6.4 的新结构重写，其余（BYOK 服务、配置类、文档）为纯新增，无冲突。

### 1.3 流水线（`.github/workflows/build-ipa-unsigned.yml`）

1. `actions/checkout`
2. pnpm 12.5.1 + Node 22 → `pnpm install --frozen-lockfile --child-concurrency=1`（monorepo，postinstall 会编译所有 workspace 包）
3. 构建 RN web renderer 资源到 `out/rn-web/html-renderer`（App 内 HTML 渲染依赖它）
4. `pod install`（本仓库开启了 `buildReactNativeFromSource` + Firebase 静态框架，依赖较重）
5. `xcodebuild -workspace Folo.xcworkspace -scheme Folo -configuration Release -sdk iphoneos CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO`
6. 打包 `Payload` → `Folo-unsigned.ipa`，上传 Actions artifact 并挂到 Release

实测耗时：**机器到手后约 25 分钟**。

### 1.4 免费 runner 的坑（重要）

公开仓库的 GitHub 托管 macOS runner 不花钱，但容量紧张。典型症状是：**排队满 15 分钟仍未分配机器，作业被直接取消，零步骤执行、无任何日志**。这不是代码问题，重跑即可（本次就是重试到第 8 次才拿到机器）。判断方法：作业的 step 一个都没执行 → 容量问题；有 step 执行后失败 → 才是代码问题。

另外，向任意分支推送都会触发仓库自带的 `Build Desktop` / `Build Android` / `Build iOS` 工作流，它们需要仓库 secrets，会白占 macOS 并发槽位，建议手动取消。

为对冲容量问题，流水线曾用 `macos-26` 与 `macos-15` 双镜像竞速。实测结论：`macos-26`（Xcode 26）能完整编出包，`macos-15`（Xcode 16）在 `xcodebuild` 阶段报 `Could not resolve package dependencies` 失败，因此现恢复为只跑 `macos-26`，靠自动重试解决排队超时。

---

## 2. 本版（0.6.4）的个性化更新

### 2.1 版本与基线

- **0.5.11 → 0.6.4（build 19）**
- 12 个定制提交（解锁客户端付费限制、BYOK 服务、摘要/翻译接管、桌面 BYOK 界面增强等）全部保留

### 2.2 新增：移动端 BYOK（iOS / Android 同时生效）

**问题**：定制源的 BYOK 只落在桌面端。`CustomAIService` 从 `window.localStorage.getItem("follow:ai")` 读取配置，而 React Native 没有 `localStorage`，因此在手机上 `isConfigured` 永远为 `false` —— AI 摘要与翻译依旧走官方接口，仍会撞上 402 计费限制。

**改动**（共 5 处）：

| 文件 | 改动 |
| --- | --- |
| `packages/internal/store/src/services/custom-ai.ts` | 新增 `setRuntimeByokProviders()` 运行时注入点：有注入则优先使用，无则回退 web 存储路径（桌面行为不变） |
| `apps/mobile/src/atoms/settings/custom-ai.ts` | 新增持久化设置（`enabled` / `baseURL` / `apiKey` / `model`）与 `syncCustomAIProviders()` |
| `apps/mobile/src/modules/settings/routes/CustomAI.tsx` | 新增「设置 → 自定义 AI」页面：开关、接口地址、API Key、模型、保存 |
| `apps/mobile/src/modules/settings/SettingsList.tsx` | 设置列表挂入入口 |
| `apps/mobile/src/main.tsx` | 启动时把本机配置同步给 AI 服务 |
| `locales/settings/{en,zh-CN,ja}.json` | 新增 17 个文案键，三语齐全 |

**生效范围**：AI 摘要、AI 翻译直连你填写的 OpenAI 兼容接口（OneAPI / NewAPI / Ollama / 自建中转均可）；客户端角色已覆写为 Pro，界面上的付费拦截不再弹出。

### 2.3 改不了的边界（如实说明）

- **服务端 402 类限制**：RSSHub 付费路由、订阅数/列表数上限、私密订阅等由官方服务器判定，客户端无法绕过；能绕开的是 AI 相关调用（因为改走你自己的接口）
- **容器环境限制**：未签名包在 LiveContainer 内运行，Sign in with Apple、推送通知、后台音频不可用，登录建议用邮箱
- **Key 存储**：API Key 目前存放在本机普通持久化存储，尚未使用 Keychain / SecureStore（后续可改）

---

## 3. 安装步骤

1. 用 SideStore / AltStore 安装 **LiveContainer** 本体（免费 Apple ID 即可）
2. 打开 LiveContainer → `+` → 导入本仓库 Releases 里的 `Folo-unsigned-*.ipa`
3. 启动 Folo → **设置 → 自定义 AI** → 打开开关，填接口地址 / API Key / 模型 → 保存
4. 回到文章页使用 AI 摘要或 AI 翻译，请求会直接发往你配置的接口

---

## 4. 复现构建

- 触发：向 `build-064` 分支推送，或在 Actions 页面手动运行 `Build unsigned iOS IPA`（`workflow_dispatch`）
- 产物：Actions artifact `folo-unsigned-ipa`，或直接取 Releases 里的 ipa
- 计费：公开仓库的 GitHub 托管 runner 免费；若仓库为私有，macOS 分钟按 10 倍折算额度

---

## 5. 更新记录

| 版本 | 内容 |
| --- | --- |
| `v0.6.4-custom.2` | **修复**点 AI 摘要必现的 `Cannot read property 'getItem' of undefined`：`getUIByokProvider()` 原先只判断 `window` 存在，而 React Native 的 `window` 壳子没有 `localStorage`；现改为判断 `localStorage` 本身，并在移动端注入配置后跳过 web 存储查找 |
| `v0.6.4-custom.1` | 0.6.4 基线上重建 + 移动端 BYOK（设置页 / 注入点 / 启动同步 / 三语文案）；已知问题：点 AI 摘要崩溃 |
| 0.5.11 构建 | 早期版本，仅桌面端定制生效，不含移动端 BYOK，已归档 |

## 6. 当前构建校验信息

| 项 | 值 |
| --- | --- |
| 文件名 | `Folo-unsigned-0.6.4-r2.ipa` |
| 大小 | 22.9 MB |
| SHA256 | `3DAB6D5AF9F85AC8BE8FD379C3FB158DCBF97E92676DD51797D5E15A1CCC1C8A` |
| Bundle ID / 版本 | `is.follow` / `0.6.4 (19)` |
| 架构 / 签名 | arm64 / 无 `_CodeSignature`、无 mobileprovision（未签名） |