lpine Linux 基础镜像
FROM alpine:latest

# 安装必要依赖（curl、unzip 用于下载解压，libc6-compat 解决兼容性问题）
RUN apk add --no-cache curl unzip libc6-compat

# 设置工作目录
WORKDIR /app

# 下载 CoughDB 二进制包（以 Linux AMD64 架构为例，若为其他架构需替换下载链接）
# 注意：请确认最新版本的下载链接，可从 CoughDB 官方仓库获取
RUN curl -L https://github.com/coughdb/coughdb/releases/latest/download/coughdb-linux-amd64.zip -o coughdb.zip \
    && unzip coughdb.zip \
    && rm coughdb.zip \
    && chmod +x coughdb

# 暴露 CoughDB 默认端口（若有，通常为 4000，可根据实际情况调整）
EXPOSE 4000

# 设置数据目录（持久化用）
VOLUME ["/app/data"]

# 启动 CoughDB，指定数据目录和监听地址
CMD ["./coughdb", "--data-dir", "/app/data", "--addr", "0.0.0.0:4000"]
