# Mental Health Assistant - 文档中心

**欢迎来到心理健康助手项目文档中心！**  
这里集中管理了所有项目相关文档，便于快速查找和学习。

---

## 📚 快速导航

### 🚀 快速开始
- [项目README](../README.md) - 项目概览与介绍
- [开发指南](../DEVELOPMENT.md) - 开发环境配置与规范
- [后端快速启动](backend/QUICKSTART.md) - 后端服务快速上手
- [前端快速启动](frontend/QUICKSTART_FRONTEND.md) - 前端开发快速上手

### 🏗️ 架构设计
- [后端架构文档](backend/README.md) - 后端技术架构说明
- [数据库设计](backend/DATABASE_DESIGN.md) - 数据库表结构设计
- [CRUD重构指南](backend/QUICKSTART_CRUD_REFACTOR.md) - 通用CRUD基类使用指南
- [前端设计系统](frontend/DESIGN_SYSTEM_GUIDE.md) - UI设计系统完整指南

### 📊 项目分析
- [技术栈详细分析](analysis/TECH_STACK.md) - 前后端技术栈深度分析
- [技术健康度报告](analysis/TECH_HEALTH.md) - 项目健康度可视化报告
- [文件结构优化方案](../FILE_STRUCTURE_OPTIMIZATION.md) - 项目文件组织优化

### 🔧 优化文档
- [优化检查清单](optimization/CHECKLIST.md) - 代码优化检查项
- [优化总结](optimization/SUMMARY.md) - 已完成优化总览
- [优化报告](optimization/REPORT.md) - 详细优化报告
- [快速启动优化](optimization/QUICK_START.md) - 快速启动优化指南
- [最新优化完成报告](optimization/COMPLETED_2024_02_15.md) - 2024年2月15日优化成果
- [优化成功总结](optimization/SUCCESS.md) - 优化成果快速总结

### 🎨 前端专题
- [CSS复用性分析](frontend/CSS_REUSABILITY_ANALYSIS.md) - CSS和组件复用强度分析
- [CSS优化计划](frontend/CSS_OPTIMIZATION_PLAN.md) - CSS优化实施计划
- [CSS复用性总结](frontend/CSS_REUSABILITY_SUMMARY.md) - CSS复用性总结报告

---

## 📂 文档目录结构

```
docs/
├── README.md                    # 本文件 - 文档索引
├── optimization/                # 代码优化相关文档
│   ├── CHECKLIST.md
│   ├── COMPLETED_2024_02_15.md
│   ├── COMPLETION.md
│   ├── QUICK_START.md
│   ├── REPORT.md
│   ├── SUCCESS.md
│   └── SUMMARY.md
├── analysis/                    # 项目分析报告
│   ├── TECH_STACK.md
│   └── TECH_HEALTH.md
├── backend/                     # 后端技术文档
│   ├── README.md
│   ├── QUICKSTART.md
│   ├── QUICKSTART_CRUD_REFACTOR.md
│   └── DATABASE_DESIGN.md
└── frontend/                    # 前端技术文档
    ├── QUICKSTART_FRONTEND.md
    ├── DESIGN_SYSTEM_GUIDE.md
    ├── CSS_OPTIMIZATION_PLAN.md
    ├── CSS_REUSABILITY_ANALYSIS.md
    └── CSS_REUSABILITY_SUMMARY.md
```

---

## 🎯 文档分类说明

### 📁 optimization/ - 优化文档
包含所有代码优化、重构、性能提升相关的文档。记录了项目从初始状态到当前优化状态的完整历程。

**适合人群**: 想了解项目优化历史和最佳实践的开发者

### 📁 analysis/ - 分析报告
技术栈分析、健康度评估等深度分析报告。帮助理解项目的技术选型和代码质量。

**适合人群**: 技术负责人、新加入的团队成员

### 📁 backend/ - 后端文档
后端架构设计、API文档、数据库设计等后端相关文档。

**适合人群**: 后端开发者、全栈开发者

### 📁 frontend/ - 前端文档
前端架构、UI设计系统、组件库使用等前端相关文档。

**适合人群**: 前端开发者、UI设计师

---

## 📖 文档维护规范

### 新增文档
1. 确定文档类型，选择合适的子文件夹
2. 使用清晰的文件名（建议大写，下划线分隔）
3. 在本 README.md 的相应章节添加链接
4. 提交时说明文档用途

### 更新文档
1. 重大更新应在文档顶部注明更新日期
2. 保持文档格式一致性
3. 及时更新相关链接

### 废弃文档
1. 不要直接删除，移至 `archives/` 文件夹
2. 在本 README.md 中移除相关链接
3. 在废弃文档顶部标注废弃原因和替代文档

---

## 🔍 如何使用文档

### 新手入门
1. 阅读 [项目README](../README.md) 了解项目概况
2. 根据角色选择：
   - 后端开发 → [后端快速启动](backend/QUICKSTART.md)
   - 前端开发 → [前端快速启动](frontend/QUICKSTART_FRONTEND.md)
3. 阅读 [开发指南](../DEVELOPMENT.md) 了解开发规范

### 深入学习
1. 查看 [技术栈分析](analysis/TECH_STACK.md) 理解技术选型
2. 学习 [设计系统](frontend/DESIGN_SYSTEM_GUIDE.md) 或 [数据库设计](backend/DATABASE_DESIGN.md)
3. 参考 [优化文档](optimization/) 了解最佳实践

### 问题排查
1. 先在本文档索引中搜索相关关键词
2. 查看对应模块的技术文档
3. 参考优化报告中的常见问题解决方案

---

## 📊 项目状态

- **技术栈健康度**: 8.9/10 (优秀)
- **最后更新**: 2026年2月15日
- **文档总数**: 20+ 篇
- **维护状态**: ✅ 活跃维护中

---

## 💡 贡献文档

欢迎为项目文档做出贡献！

1. Fork 项目
2. 在合适的文件夹创建/修改文档
3. 更新本 README.md 索引
4. 提交 Pull Request

**文档规范**:
- 使用 Markdown 格式
- 添加清晰的标题和目录
- 包含代码示例和截图
- 保持语言简洁专业

---

**文档中心维护者**: GitHub Copilot  
**最后更新**: 2026年2月15日  
**版本**: v1.0
