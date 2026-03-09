# 五厂商主题打包器

从零重建的桌面主题打包工具（Tauri + React + TypeScript）。

## V1 范围

- 一次导出五厂商：小米 / 华为 / 荣耀 / OPPO / vivo
- 核心模块：`preview`、`icons`、`lockscreen`、`wallpaper`
- 规则优先级：真实样本包优先，文档规则兜底

## 启动与构建

- `npm run dev`：Web 开发模式
- `npm run build`：构建前端
- `npm run test`：运行核心测试
- `npm run tauri:dev`：桌面开发模式
- `npm run tauri:build`：打包桌面应用

## 项目结构

- `src/core/analyzer`：样本包解析与规则抽取
- `src/core/rules`：规则引擎与结构校验
- `src/core/transform`：统一模型到厂商结构转换
- `src/core/pack`：一键五厂商打包
- `src/ui`：深色专业风格的 Studio 界面
- `src-tauri`：桌面壳与发布配置

## 图标跨平台规范（V1）

- 入口：Studio 页 `图标智能映射`，支持一次上传多张图标源图
- 识别方式：优先用文件名语义匹配（如 `58同城.png`、`微信.jpg`、`支付宝.webp`）
- 命名转换：自动映射为各平台包名文件（示例：`58同城` -> `com.wuba.png`）
- 尺寸转换（基于两套样本归纳）：
  - 华为 / 荣耀：`192x192`
  - OPPO：`180x180`
  - vivo：`192x192`
  - 小米：`168x168`
- 导出策略：
  - 统一输出 `icons/<包名>.png`
  - OPPO / 小米附加输出 `icons/fancy_icons/<包名>/<包名>.png`
  - OPPO 有版本后缀时（如 `_002` / `_003`），自动镜像后缀命名
- 当前已内置常用应用别名（微信、QQ、支付宝、淘宝、京东、美团、抖音、小红书、58同城、高德）
- 对于未识别图标，可在界面手动指定目标应用，再自动生成五厂商包名
- 支持 `智能识图识别`（OCR 测试版）：读取图标中的中英文文字线索并自动映射应用
- 未识别图标会给出 warning，不阻断主流程；建议把文件名改为应用中文名或常用英文名后重试
- 对 vivo 发行包会显示“外层/内层图标来源”提示，避免误判为无 icons
