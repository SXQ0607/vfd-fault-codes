# 变频器故障码速查 · VFD Fault Codes

> 多品牌变频器（VFD / Inverter / 驱动）故障码速查工具 —— 覆盖 **16 个主流品牌系列**，支持品牌筛选、中英文对照、收藏夹与导出，纯前端、可离线使用。

现场调试变频器时，一个故障码背后可能是几十种成因。本项目把散落在各家手册里的故障码、成因与排查步骤整理成结构化数据，做成随手可查的工具，献给所有在现场跑过的电气人。

---

## ✨ 功能

- **16 品牌 / 1000+ 故障码**：西门子、ABB、安川、台达、汇川、三菱、丹佛斯、施耐德、罗克韦尔、伦茨、富士等主流系列
- **多维度筛选**：按品牌 / 关键字（故障码、名称、成因）快速定位
- **详情面板**：故障名称中英文对照、完整成因说明、排查步骤、相关参数说明
- **品牌筛选持久化**：筛选状态写入 sessionStorage，刷新不丢
- **收藏夹**：常用故障码一键收藏（localStorage 本地存储）
- **导出**：将当前筛选结果导出为 CSV，便于整理成现场报告
- **中英双语**：界面与故障名称支持中/英切换（i18n）

## 📦 收录品牌

| 品牌 | 系列 | 数据文件 |
|---|---|---|
| 西门子 Siemens | SINAMICS G120 | `src/data/faults/siemensG120.ts` |
| 西门子 Siemens | MICROMASTER 440 | `src/data/faults/siemensMm440.ts` |
| 西门子 Siemens | SINAMICS S120 | `src/data/faults/siemensS120.ts` |
| 西门子 Siemens | SINAMICS V20 | `src/data/faults/siemensV20.ts` |
| 西门子 Siemens | SINAMICS V90 | `src/data/faults/siemensV90.ts` |
| ABB | ACS580 | `src/data/faults/abbAcs580.ts` |
| 安川 Yaskawa | A1000 | `src/data/faults/yaskawaA1000.ts` |
| 台达 Delta | MS300 | `src/data/faults/deltaMs300.ts` |
| 汇川 Inovance | MD500 | `src/data/faults/invtMd500.ts` |
| 富士 Fuji | ACE | `src/data/faults/fujiAce.ts` |
| 三菱 Mitsubishi | FR-A800 | `src/data/faults/mitsubishiFrA800.ts` |
| 丹佛斯 Danfoss | FC302 | `src/data/faults/danfossFc302.ts` |
| 施耐德 Schneider | ATV630 | `src/data/faults/schneiderAtv630.ts` |
| 罗克韦尔 Rockwell | PowerFlex | `src/data/faults/rockwellPowerflex.ts` |
| 伦茨 Lenze | 8400 | `src/data/faults/lenze8400.ts` |
| 伦茨 Lenze | 9400 | `src/data/faults/lenze9400.ts` |

## 🚀 快速开始

```bash
npm install
npm run dev        # 本地开发，默认 http://localhost:5173
npm run build      # 生产构建，产物在 dist/
npm run preview    # 预览构建产物
npm test           # 运行数据完整性测试（vitest）
```

> 纯前端应用，`npm run build` 后的 `dist/` 可直接部署到任意静态托管（GitHub Pages / Vercel / Netlify / 内网 nginx）。

## 🧱 技术栈

- **React 19** + **TypeScript 5**
- **Vite 7** 构建
- **Tailwind CSS 4** + **shadcn/ui**（Radix UI）
- **TanStack Router** 路由
- **Vitest** 数据测试

## 📁 目录结构

```
src/
├── components/
│   ├── faults/          # 故障相关组件（详情弹窗、共享组件）
│   └── ui/              # shadcn/ui 基础组件
├── data/
│   ├── faults/          # 各品牌故障码数据（每品牌一个文件）
│   ├── brands.ts        # 品牌定义与类型
│   ├── i18n.ts          # 中英文名称字典
│   └── troubleshoot.ts  # 排查步骤库
├── lib/
│   ├── export.ts        # CSV 导出
│   └── favorites.ts     # 收藏夹（localStorage）
├── routes/index.tsx     # 主界面
└── tests/faults.test.ts # 数据完整性测试
```

## ➕ 新增一个品牌

1. 在 `src/data/faults/` 下新建 `yourBrand.ts`，导出 `FaultEntry[]`
2. 在 `src/data/faults/index.ts` 中 import 并加入 `FAULTS` 数组
3. 在 `src/data/brands.ts` 注册品牌
4. `npm test` 校验数据完整性

## ⚠️ 数据说明

故障码数据整理自各厂商公开手册与现场经验，**仅供参考**。实际检修请以对应型号最新官方手册为准，涉及安全连锁与人身安全的操作务必按规程断电验电。

## 🤝 贡献

欢迎提交 PR 补充你熟悉品牌的故障码、修正错漏，或改进 UI。提交数据时请注明来源手册版本。

## 📄 许可

[MIT](./LICENSE)

---

## English

**VFD Fault Codes** — a multi-brand inverter fault-code lookup tool covering 16 mainstream VFD series (Siemens, ABB, Yaskawa, Delta, Inovance, Mitsubishi, Danfoss, Schneider, Rockwell, Lenze, Fuji). Pure front-end, works offline. Features brand/keyword filtering, CN/EN bilingual details, troubleshooting steps, favorites and CSV export. Built with React 19 + TypeScript + Vite 7 + Tailwind CSS 4.

> Data is compiled from public manuals and field experience for reference only — always follow the latest official manual for your exact model.
