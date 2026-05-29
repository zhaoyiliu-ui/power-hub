# 动力港能源管理平台

基于 Vue3 + TypeScript + Element Plus 的新能源汽车充电运营管理后台。

## 在线预览

> 部署后可在此处粘贴链接

## 技术栈

| 层 | 技术 |
|---|------|
| 框架 | Vue 3 + Composition API |
| 语言 | TypeScript |
| UI 库 | Element Plus |
| 状态管理 | Pinia |
| 路由 | Vue Router 4 |
| 图表 | ECharts 6 |
| AI | 接入 DeepSeek / Ollama |
| Markdown | marked + highlight.js |
| 构建 | Vite 8 |

## 功能模块

- 数据看板 · KPI 概览 · 设备运行状态 · 能源统计图表
- 充电站管理 · 监控列表 · 营收统计 · 充电桩状态
- 电子地图 · 全国充电站分布可视化
- 运营管理 · 订单管理 · 计费模板 · 峰谷电价
- 报警管理 · 实时告警 · 批量处理 · 严重级别标识
- 会员卡管理 · 余额充值 · 消费记录 · 冻结/解冻
- 招商管理 · 文章发布 · 多发布渠道
- 系统设置 · 用户管理 · 角色权限 · 系统配置
- AI 助手 · 在线/离线对话 · 对话历史 · 流式输出
- 深色模式 · 全局搜索 · 面包屑 · 标签页右键

## 快速开始

```bash
npm install
npm run dev
```

登录账号：`admin` / `admin666` （管理员）或 `user` / `user666`（普通用户）

## 国内在线部署（免费）

推荐使用 **Cloudflare Pages**，国内直接访问，无需翻墙。

### 方法一：Cloudflare Pages（推荐）

1. 代码推到 GitHub
2. 打开 [dash.cloudflare.com](https://dash.cloudflare.com) → Workers & Pages → Pages → 连接到 Git
3. 选择仓库，构建设置：
   - 构建命令：`npm run build`
   - 输出目录：`dist`
4. 部署完成，得到 `xxx.pages.dev` 域名

### 方法二：GitHub Actions + GitHub Pages

代码推到 GitHub 后，创建 `.github/workflows/deploy.yml`：

```yaml
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist
```

然后在仓库 Settings → Pages → Source 选 `gh-pages` 分支。

## 项目结构

```
src/
├── api/           # API 层
├── assets/        # 图片资源
├── components/    # 公共组件
├── hooks/         # Composable（useChart / useFormDraft）
├── layouts/       # 布局组件
├── mock/          # Mock 数据（localStorage 持久化）
├── router/        # 路由配置
├── stores/        # Pinia Store（auth / tabs）
├── types/         # TypeScript 类型
├── utils/         # 工具函数（axios 封装）
└── views/         # 页面组件
    ├── dashboard/       # 数据看板
    ├── chargingstation/ # 充电站管理
    ├── operations/      # 运营管理
    ├── alarm/           # 报警管理
    ├── equipment/       # 会员卡管理
    ├── document/        # 招商管理
    ├── system/          # 系统设置
    ├── personal/        # 个人中心
    ├── chat/            # AI 助手
    └── map/             # 电子地图
```
