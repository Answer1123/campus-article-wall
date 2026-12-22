# 后端 API 接口文档（以当前源码 / OpenAPI 为准）

## 1. 项目概述

- 框架：FastAPI（fastapi==0.110.0）
- 认证：fastapi-users + JWT（Bearer）
- 端口：默认 `http://{host}:8080`
- CORS：允许所有源（`allow_origins=["*"]`）
- 数据库（SQLite）：
  - 认证库：`auth_user.db`（异步 SQLAlchemy，存登录账户/邮箱）
  - 业务库：`user_items.db`（同步 SQLAlchemy，存用户资料/商品/图片/评论）
- 在线文档：`/docs`、`/openapi.json`

## 2. 认证方式

需要登录的接口在请求头带：

```
Authorization: Bearer <access_token>
```

获取 `access_token`：调用 `POST /auth/jwt/login`。

## 3. 通用错误格式

大部分错误返回：

```json
{
  "detail": "错误信息"
}
```

## 4. 数据模型（业务库）

说明：以下是接口中常见字段，时间字段为 ISO 8601 字符串。

### 4.1 用户资料（业务库 users 表）

```json
{
  "id": 1,
  "uuid": "string(=认证用户UUID)",
  "name": "string",
  "avatar": "string|null"
}
```

### 4.2 商品（items）

```json
{
  "id": 1,
  "title": "string|null",
  "description": "string|null",
  "src": "string|null",
  "price": 0,
  "vipPrice": 0,
  "content": "string|null",
  "owner_id": "string(uuid)",
  "star": 0,
  "modify_time": "2026-01-01T00:00:00",
  "create_time": "2026-01-01T00:00:00",
  "owner": {
    "name": "string",
    "avatar": "string|null"
  },
  "comment_count": 0
}
```

### 4.3 商品详情（含图片/评论）

```json
{
  "id": 1,
  "title": "string|null",
  "description": "string|null",
  "src": "string|null",
  "price": 0,
  "vipPrice": 0,
  "content": "string|null",
  "owner_id": "string(uuid)",
  "star": 0,
  "modify_time": "2026-01-01T00:00:00",
  "create_time": "2026-01-01T00:00:00",
  "owner": {
    "name": "string",
    "avatar": "string|null"
  },
  "comment_count": 0,
  "images": [
    {
      "name": "string",
      "url": "string",
      "img_content": "string|null",
      "order": 0,
      "id": 1
    }
  ],
  "comments": [
    {
      "content": "string",
      "order": 0,
      "hint": "string",
      "id": 1,
      "create_time": "2026-01-01T00:00:00",
      "owner_id": "string(uuid)",
      "owner": {
        "name": "string",
        "avatar": "string|null"
      }
    }
  ]
}
```

## 5. 认证接口（/auth）

### 5.1 注册

```
POST /auth/register
Content-Type: application/json
```

请求体：

```json
{
  "email": "user@example.com",
  "password": "string",
  "is_active": true,
  "is_superuser": false,
  "is_verified": false
}
```

响应（201）：

```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "email": "user@example.com",
  "is_active": true,
  "is_superuser": false,
  "is_verified": false
}
```

### 5.2 登录（JWT）

```
POST /auth/jwt/login
Content-Type: application/x-www-form-urlencoded
```

表单字段（必填）：
- `username`：邮箱（即注册时的 email）
- `password`：密码

示例：

```bash
curl -X POST "http://localhost:8080/auth/jwt/login" ^
  -H "Content-Type: application/x-www-form-urlencoded" ^
  -d "username=user@example.com&password=123456"
```

响应（200）：

```json
{
  "access_token": "string",
  "token_type": "bearer"
}
```

### 5.3 登出

```
POST /auth/jwt/logout
Authorization: Bearer <access_token>
```

响应（200）：空 JSON 对象（OpenAPI 显示 `{}`）。

### 5.4 忘记密码（发起）

```
POST /auth/forgot-password
Content-Type: application/json
```

请求体：

```json
{
  "email": "user@example.com"
}
```

响应（202）：空 JSON 对象（OpenAPI 显示 `{}`）。实际 token 在服务端 `print` 输出（示例代码中未接入邮件/短信）。

### 5.5 重置密码（提交）

```
POST /auth/reset-password
Content-Type: application/json
```

请求体：

```json
{
  "token": "string",
  "password": "string"
}
```

响应（200）：返回被重置密码的用户（UserRead）。

### 5.6 请求邮箱验证 token

```
POST /auth/request-verify-token
Content-Type: application/json
```

请求体：

```json
{
  "email": "user@example.com"
}
```

响应（202）：空 JSON 对象（OpenAPI 显示 `{}`）。实际 token 在服务端 `print` 输出（示例代码中未接入邮件）。

### 5.7 验证邮箱

```
POST /auth/verify
Content-Type: application/json
```

请求体：

```json
{
  "token": "string"
}
```

响应（200）：返回验证后的用户（UserRead）。

## 6. 用户接口（/users）

说明：`/users/me`、`/users/{id}`、`DELETE /users/{id}` 由 fastapi-users 自动生成；`/users/rename/`、`/users/mine/`、`/users/items/{user_uuid}`、`GET /users/` 为业务扩展接口。

### 6.1 获取当前认证用户（账号信息）

```
GET /users/me
Authorization: Bearer <access_token>
```

响应（200）（UserRead）：

```json
{
  "id": "uuid",
  "email": "user@example.com",
  "is_active": true,
  "is_superuser": false,
  "is_verified": false
}
```

### 6.2 更新当前认证用户（账号信息）

```
PATCH /users/me
Authorization: Bearer <access_token>
Content-Type: application/json
```

请求体（UserUpdate，可选字段）：

```json
{
  "password": "string|null",
  "email": "user@example.com|null",
  "is_active": true,
  "is_superuser": false,
  "is_verified": false
}
```

### 6.3 获取指定认证用户（账号信息）

```
GET /users/{id}
Authorization: Bearer <access_token>
```

### 6.4 更新指定认证用户（账号信息）

```
PATCH /users/{id}
Authorization: Bearer <access_token>
```

请求体同 6.2（UserUpdate）。

### 6.5 删除指定认证用户（账号信息）

```
DELETE /users/{id}
Authorization: Bearer <access_token>
```

### 6.6 初始化/修改“用户资料”（业务库）

用途：首次登录后建议先调用一次，用于在业务库创建用户资料（后续商品的 owner 会关联到该资料）。

```
POST /users/rename/
Authorization: Bearer <access_token>
Content-Type: application/json
```

请求体：

```json
{
  "name": "string",
  "avatar": "string|null"
}
```

响应（200）（业务库 User）：

```json
{
  "id": 1,
  "uuid": "string(uuid)",
  "name": "string",
  "avatar": "string|null"
}
```

失败场景（400）：
- `name already registered`：用户名已被其他 uuid 占用
- `name can't be registered to other user's email`：用户名不能等于其他用户的邮箱

### 6.7 获取“我的资料”（业务库，含 items/comments）

```
GET /users/mine/
Authorization: Bearer <access_token>
```

响应（200）（UserProfile）包含 `email`、`items`、`comments`：

```json
{
  "id": 1,
  "uuid": "string(uuid)",
  "name": "string",
  "avatar": "string|null",
  "email": "user@example.com",
  "items": [],
  "comments": []
}
```

### 6.8 获取用户详情（业务库：某个 uuid 的资料+items+comments）

```
GET /users/items/{user_uuid}
Authorization: Bearer <access_token>
```

响应（200）（UserDetail）：不包含 email。

### 6.9 获取用户列表（业务库）

```
GET /users/?skip=0&limit=100
Authorization: Bearer <access_token>
```

响应（200）（业务库 User 列表）：

```json
[
  {
    "id": 1,
    "uuid": "string(uuid)",
    "name": "string",
    "avatar": "string|null"
  }
]
```

## 7. 商品接口（/items）

### 7.1 创建商品

```
POST /items/
Authorization: Bearer <access_token>
Content-Type: application/json
```

请求体（ItemCreate）：

```json
{
  "title": "string",
  "description": "string",
  "src": "string|null",
  "price": 0,
  "vipPrice": 0,
  "content": "string|null"
}
```

响应（200）（Item）。

### 7.2 修改商品

```
POST /items/put/{item_id}
Authorization: Bearer <access_token>
Content-Type: application/json
```

规则：只能修改自己创建的商品（否则 404：`The Item owner is not you`）。

### 7.3 商品点赞（star +1）

```
POST /items/put/addstar/{item_id}
Authorization: Bearer <access_token>
```

### 7.4 商品取消点赞（star -1，最低为 0）

```
POST /items/put/decreasestar/{item_id}
Authorization: Bearer <access_token>
```

### 7.5 获取商品列表（支持关键字搜索）

```
GET /items/?skip=0&limit=100&keyword=
```

说明：
- `keyword` 非空时，会在标题/描述/内容/图片文本/用户名等字段中做模糊搜索。
- 返回按 `modify_time` 倒序。

### 7.6 自动刷新商品列表（time_tag 仅用于前端刷新标记）

```
GET /items/auto-refresh/{time_tag}?skip=0&limit=100&keyword=
```

### 7.7 获取商品详情

```
GET /items/{item_id}
```

响应（200）（ItemDetail，含 images/comments）。

### 7.8 获取某个用户的商品列表

```
GET /items/users/{user_uuid}?keyword=
```

说明：此接口不要求登录。

### 7.9 删除商品

```
DELETE /deleteitem-byid/{item_id}
Authorization: Bearer <access_token>
```

规则：
- 商品作者可删除自己的商品
- 超级用户（`is_superuser=true`）可删除任意商品

响应（200）：

```json
{
  "ack": "string"
}
```

## 8. 图片接口

### 8.1 上传图片（通用）

```
POST /uploadimage/
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

表单字段：
- `file`：图片文件

响应（200）：

```json
{
  "src": "/images/1711414327100_abcd.png"
}
```

说明：实现里还会返回 `name`，但由于 `response_model` 限制，实际响应会被过滤为只包含 `src`。

### 8.2 上传并创建“商品图片记录”（images 表）

```
POST /uploadimage/{item_id}
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

表单字段：
- `file`：图片文件

规则：只能给自己的商品上传（否则 404：`The Item owner is not you`）。

响应（200）（Image）：

```json
{
  "id": 1,
  "name": "string",
  "url": "/images/1711414327100_abcd.png",
  "item_id": 1,
  "owner_id": "string(uuid)"
}
```

### 8.3 修改图片记录（by image_id）

```
POST /modifyimage/{image_id}
Authorization: Bearer <access_token>
Content-Type: application/json
```

请求体（ImageModify）：

```json
{
  "name": "string",
  "url": "string",
  "img_content": "string|null",
  "order": 0
}
```

### 8.4 添加/修改图片记录（按 item_id + image_id）

```
POST /modifyimage/{item_id}/{image_id}
Authorization: Bearer <access_token>
Content-Type: application/json
```

说明：
- `image_id=0`：新增
- `image_id!=0`：存在则修改，不存在则新增

### 8.5 删除图片记录（并删除文件）

```
DELETE /deleteimage-byid/{image_id}
Authorization: Bearer <access_token>
```

### 8.6 仅删除图片文件（不删数据库记录）

```
DELETE /deleteimage-bypath/images/{path}
Authorization: Bearer <access_token>
```

说明：`path` 通常是文件名（例如 `1711414327100_abcd.png`）。`logo.png` 会被保护不删除。

### 8.7 获取图片文件

```
GET /images/{image_path}
```

返回：二进制图片内容（`Content-Type` 根据扩展名推断）。

## 9. 评论接口

### 9.1 创建评论（并返回该商品的评论列表）

```
POST /comments/{item_id}
Authorization: Bearer <access_token>
Content-Type: application/json
```

请求体（CommentCreate）：

```json
{
  "content": "string",
  "order": 0,
  "hint": "string"
}
```

响应（200）：`CommentDetail[]`。

### 9.2 获取某个商品的评论列表

```
GET /comments/by-itemid/{item_id}
```

说明：此接口不要求登录。

### 9.3 自动刷新商品评论（time_tag 仅用于前端刷新标记）

```
GET /comments/auto-refresh/by-itemid/{item_id}/{time_tag}
```

### 9.4 获取某个用户的评论列表

```
GET /comments/by-user/{uuid}
Authorization: Bearer <access_token>
```

### 9.5 获取我的评论列表

```
GET /comments/mine/
Authorization: Bearer <access_token>
```

### 9.6 删除评论

```
DELETE /delete-comment/{comment_id}
Authorization: Bearer <access_token>
```

规则：
- 作者可删除自己的评论
- 超级用户可删除任意评论

响应（200）：

```json
{
  "ack": "Comment {comment_id} deleted"
}
```
