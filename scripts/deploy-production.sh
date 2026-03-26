#!/bin/bash

# Vibe SCRM 生产环境部署脚本
# 使用方法: ./scripts/deploy-production.sh [环境]

set -e  # 遇到错误时退出脚本

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 参数
ENVIRONMENT=${1:-"production"}
DEPLOY_VERSION=${2:-"latest"}

log_info "开始部署 Vibe SCRM 到 ${ENVIRONMENT} 环境"
log_info "部署版本: ${DEPLOY_VERSION}"
log_info "时间: $(date)"

# 1. 检查环境
log_info "步骤 1/7: 检查部署环境..."

# 检查必要的工具
check_command() {
    if ! command -v $1 &> /dev/null; then
        log_error "未找到命令: $1"
        exit 1
    fi
}

check_command "docker"
check_command "docker-compose"
check_command "git"

# 检查环境文件
ENV_FILE=".env.${ENVIRONMENT}"
if [ ! -f "$ENV_FILE" ]; then
    log_error "未找到环境配置文件: $ENV_FILE"
    log_info "请创建 $ENV_FILE 文件或使用现有的环境文件"
    exit 1
fi
log_success "找到环境配置文件: $ENV_FILE"

# 2. 构建应用
log_info "步骤 2/7: 构建应用..."

# 构建后端
log_info "构建后端应用..."
cd backend
npm ci --only=production  # 安装生产依赖
npm run build
cd ..

# 构建前端
log_info "构建前端应用..."
cd frontend
npm ci --only=production  # 安装生产依赖
npm run build
cd ..

log_success "应用构建完成"

# 3. 构建Docker镜像
log_info "步骤 3/7: 构建Docker镜像..."

# 检查是否有生产环境的Dockerfile
if [ ! -f "backend/Dockerfile.prod" ]; then
    log_warning "未找到后端生产Dockerfile，使用默认Dockerfile"
    cp backend/Dockerfile.dev backend/Dockerfile.prod.tmp
fi

if [ ! -f "frontend/Dockerfile.prod" ]; then
    log_warning "未找到前端生产Dockerfile，使用默认Dockerfile"
    cp frontend/Dockerfile.dev frontend/Dockerfile.prod.tmp
fi

# 构建镜像
log_info "构建后端Docker镜像..."
docker build -t vibe-scrm-backend:${DEPLOY_VERSION} -f backend/Dockerfile.prod backend/

log_info "构建前端Docker镜像..."
docker build -t vibe-scrm-frontend:${DEPLOY_VERSION} -f frontend/Dockerfile.prod frontend/

log_success "Docker镜像构建完成"

# 4. 数据库迁移
log_info "步骤 4/7: 运行数据库迁移..."

# 复制环境文件供迁移使用
cp $ENV_FILE .env.migration

# 运行数据库迁移
cd backend
export $(cat ../.env.migration | grep -v '^#' | xargs)
npm run migration:run || {
    log_error "数据库迁移失败"
    exit 1
}
cd ..

log_success "数据库迁移完成"

# 5. 部署应用
log_info "步骤 5/7: 部署应用..."

# 停止现有容器
log_info "停止现有容器..."
docker-compose -f docker-compose.yml down || true

# 使用生产环境变量启动
log_info "启动新版本容器..."
export $(cat $ENV_FILE | grep -v '^#' | xargs)
docker-compose -f docker-compose.yml up -d || {
    log_error "容器启动失败"
    exit 1
}

log_success "应用部署完成"

# 6. 健康检查
log_info "步骤 6/7: 执行健康检查..."

# 等待服务启动
log_info "等待服务启动 (10秒)..."
sleep 10

# 检查健康端点
HEALTH_URL="http://localhost:3001/api/v1/health"
MAX_RETRIES=10
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" $HEALTH_URL || true)

    if [ "$RESPONSE" = "200" ]; then
        HEALTH_DATA=$(curl -s $HEALTH_URL)
        DB_STATUS=$(echo $HEALTH_DATA | grep -o '"status":"[^"]*"' | head -1 | cut -d'"' -f4)

        if [ "$DB_STATUS" = "connected" ]; then
            log_success "健康检查通过: 服务运行正常，数据库连接成功"
            break
        else
            log_warning "数据库连接状态: $DB_STATUS"
        fi
    fi

    RETRY_COUNT=$((RETRY_COUNT + 1))
    log_info "健康检查重试 ($RETRY_COUNT/$MAX_RETRIES)..."
    sleep 5
done

if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
    log_error "健康检查失败: 服务未在预期时间内启动"
    exit 1
fi

# 7. 冒烟测试
log_info "步骤 7/7: 执行冒烟测试..."

# 创建测试订单
log_info "创建测试订单..."
SMOKE_TEST_SCRIPT="scripts/smoke-test.js"
if [ -f "$SMOKE_TEST_SCRIPT" ]; then
    node $SMOKE_TEST_SCRIPT --environment $ENVIRONMENT
    if [ $? -eq 0 ]; then
        log_success "冒烟测试通过"
    else
        log_error "冒烟测试失败"
        exit 1
    fi
else
    log_warning "未找到冒烟测试脚本，跳过冒烟测试"
    log_info "手动测试端点:"
    log_info "  健康检查: curl $HEALTH_URL"
    log_info "  应用信息: curl http://localhost:3001/api/v1/"
fi

# 部署完成
log_success "=========================================="
log_success "Vibe SCRM 部署完成!"
log_success "环境: $ENVIRONMENT"
log_success "版本: $DEPLOY_VERSION"
log_success "时间: $(date)"
log_success "=========================================="

# 显示部署状态
log_info "运行中的容器:"
docker-compose -f docker-compose.yml ps

log_info "应用访问地址:"
log_info "  前端: http://localhost:3000 (或配置的域名)"
log_info "  后端API: http://localhost:3001/api/v1"
log_info "  API文档: http://localhost:3001/api/docs (开发环境)"
log_info "  健康检查: $HEALTH_URL"

log_info "查看日志:"
log_info "  docker-compose logs -f backend"
log_info "  docker-compose logs -f frontend"

exit 0