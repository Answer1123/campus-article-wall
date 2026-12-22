# 校园文章墙

> 一个前后端分离的校园内容分享平台：支持文章发布与编辑、图片上传、点赞、评论、用户认证与个人主页，并提供定时自动刷新功能。

## 项目简介

校园文章墙面向校园用户，以「文章/帖子」为核心，围绕用户生成内容构建完整的交互闭环。前端采用 Vue 3 + NutUI 移动端组件库，后端采用 FastAPI + SQLAlchemy + SQLite，通过 JWT 完成认证与资源属主权限控制。项目包含完整的接口文档与系统架构图，适合作为 Web 全栈开发的学习与展示项目。

## 技术栈

| 层级 | 技术 |
| --- | --- |
| 前端框架 | Vue 3 + Vite |
| UI 组件库 | NutUI 4（按需自动引入） |
| 状态管理 | Pinia + pinia-plugin-persistedstate（本地持久化） |
| HTTP 客户端 | Axios（请求/响应拦截器） |
| 后端框架 | FastAPI + Uvicorn |
| 认证 | fastapi-users + JWT（Bearer） |
| ORM / 数据库 | SQLAlchemy + SQLite（异步认证库 + 同步业务库） |
| 接口文档 | OpenAPI（`/docs`、`/openapi.json`） |

## 功能特性

- **用户认证**：注册、登录、登出、找回密码、重置密码、邮箱验证（基于 fastapi-users + JWT）
- **文章管理**：发布、编辑、删除、点赞/取消点赞、关键词模糊搜索、按用户查看文章
- **图片处理**：前端 Canvas 压缩后上传，后端 multipart 落盘并关联文章图片记录
- **评论互动**：发表、查看、删除评论，支持按文章/按用户查询
- **个人中心**：用户资料、我的文章、我的评论、设置
- **自动刷新**：可配置定时轮询（`time_tag` 标记 + 刷新间隔），自动同步文章与评论列表
- **权限控制**：基于 `owner_id` 的属主校验，作者可修改/删除自己的内容，超级用户可删除任意内容

## 项目结构

```
校园文章墙/
├── 前端程序/                 # Vue 3 + Vite 前端
│   ├── src/
│   │   ├── views/            # 页面（登录注册、文章、评论、个人中心等）
│   │   ├── components/       # 公共组件
│   │   ├── stores/           # Pinia 状态（user / articles / settings）
│   │   ├── services/api.js   # Axios 封装与接口定义
│   │   └── utils/            # 图片压缩、消息提示
│   ├── API文档.md            # 后端接口说明
│   └── system-framework.puml # 系统架构图
└── 后端程序/                 # FastAPI 后端
    ├── main.py               # 应用入口（端口 8080，CORS 全开）
    ├── auth/                 # 认证路由、数据库、用户模型
    ├── sql_app/              # 业务路由、CRUD、数据模型
    ├── requirements.txt      # Python 依赖
    └── API文档.md            # 完整接口文档
```

## 快速开始

### 环境要求

- Python 3.10+
- Node.js 18+ 与 npm

### 1. 启动后端

```bash
cd 后端程序
pip install -r requirements.txt
python main.py
```

后端默认运行在 `http://localhost:8080`，SQLite 数据库（`auth_user.db`、`user_items.db`）会在首次启动时自动创建。

启动后访问在线接口文档：<http://localhost:8080/docs>

### 2. 启动前端

```bash
cd 前端程序
npm install
npm run dev
```

前端开发服务器默认运行在 `http://localhost:5173`。`vite.config.js` 已将 `/api` 与 `/images` 请求代理到后端 `http://localhost:8080`，无需额外配置跨域。

### 3. 构建前端生产包

```bash
cd 前端程序
npm run build
```

## 接口概览

完整请求/响应格式见 [后端程序/API文档.md](./后端程序/API文档.md)。主要模块：

| 模块 | 路径前缀 | 说明 |
| --- | --- | --- |
| 认证 | `/auth` | 注册、JWT 登录/登出、找回与重置密码、邮箱验证 |
| 用户 | `/users` | 账号信息、用户资料、我的主页 |
| 文章 | `/items` | 文章 CRUD、点赞、搜索、自动刷新 |
| 图片 | `/uploadimage`、`/images` | 图片上传与访问 |
| 评论 | `/comments` | 评论 CRUD、自动刷新 |

## 说明

本项目为课程综合实践作品，用于学习与展示，存在以下简化实现，非生产环境配置：

- 数据库使用本地 SQLite，并拆分为认证库与业务库两个文件；
- 找回密码与邮箱验证的 token 在服务端控制台打印输出，未接入真实邮件服务；
- CORS 允许所有来源，`jwt.secret` 等密钥为示例配置，部署到公网前需替换并收紧配置。

仅供学习交流使用。
