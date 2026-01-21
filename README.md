# HashChain Traceability System - Design Document

## 1. 项目概述
本项目旨在构建一个基于哈希链（Hash Chain）结构的单点事件存储系统。通过结合区块链的核心思想与 Merkle Tree 组织方式，实现数据的不可篡改性与可追溯性。底层存储使用 CouchDB（K-V 存储），利用其文档型存储特性记录区块与事件。

## 2. 核心技术栈
*   **后端框架**: Spring Boot 2.7.18 (Java 8)
*   **数据库**: CouchDB (通过 HTTP API 或 Spring Data CouchDB 交互)
*   **数据结构**: 
    *   **Hash Chain**: 区块间通过 `previous_hash` 串联。
    *   **Merkle Tree**: 区块内多个事件通过默克尔树组织，区块头仅存储 `merkle_root`。

## 3. 数据模型设计

### 3.1 事件 (Event)
系统处理的最小数据单元。
```json
{
  "eventId": "uuid",
  "payload": "string/json",
  "timestamp": 1737450000,
  "signature": "optional_signature"
}
```

### 3.2 区块 (Block)
哈希链的基本组成部分。
```json
{
  "index": 1,
  "timestamp": 1737450000,
  "prevHash": "0000000000000000...",
  "merkleRoot": "hash_of_all_events",
  "events": [
    { "eventId": "e1", ... },
    { "eventId": "e2", ... }
  ],
  "hash": "current_block_hash"
}
```

## 4. 核心逻辑流程

### 4.1 数据上传与打包 (Upload & Packaging)
系统采用 **“阈值 + 定时”** 的混合打包策略：
1.  **暂存区 (Pending Queue)**：所有上传的事件先进入内存暂存队列。
2.  **触发条件**:
    *   **数量阈值**: 当暂存队列中的事件达到 **32个** 时，立即触发打包逻辑。
    *   **时间阈值**: 每隔 **1分钟**，如果暂存队列不为空，强制触发打包逻辑。
3.  **打包流程**: 
    *   从队列中取出所有事件。
    *   构建 Merkle Tree 并生成 `merkle_root`。
    *   获取当前链尾区块哈希作为 `prevHash`。
    *   计算当前区块 `hash` 并持久化至 CouchDB。
    *   清空暂存区，更新链尾指针。

### 4.2 溯源与验证 (Trace & Verify)
1.  **查询**: 根据 `eventId` 或 `blockHash` 获取数据。
2.  **完整性验证**:
    *   **区块级**: 重新计算区块哈希，验证是否等于存储的 `hash`。
    *   **事件级**: 利用 Merkle Path 验证某个事件是否确实存在于该区块的 `merkle_root` 中。
    *   **链级**: 沿着 `prevHash` 向上追溯，验证整条链的连续性。

## 5. 接口设计 (API Design)

| 接口 | 方法 | 说明 |
| :--- | :--- | :--- |
| `/api/v1/events` | `POST` | 上传事件数据，触发区块打包 |
| `/api/v1/trace/event/{eventId}` | `GET` | 根据事件 ID 溯源，返回所在区块及验证路径 |
| `/api/v1/blocks/latest` | `GET` | 获取最新的区块信息 |
| `/api/v1/blocks/{hash}` | `GET` | 根据哈希获取特定区块 |

## 6. CouchDB 存储策略
*   **Block Document**: 存储完整的区块数据。
*   **Meta Document**: 存储系统元数据，如 `latest_block_hash`，用于快速定位链尾。
*   **Index**: 为 `eventId` 建立索引，方便快速定位事件所在的区块。

## 7. 后续扩展思考
*   **批量打包**: 并非每个事件生成一个区块，而是定时或达到一定数量后打包。
*   **轻客户端验证**: 提供 Merkle Proof，允许客户端在不下载整个区块的情况下验证事件。
*   **CouchDB 视图**: 利用 CouchDB 的 MapReduce 视图实现复杂的溯源统计。
![alt text](image.png)