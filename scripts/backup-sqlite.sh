#!/bin/sh
# SQLite 元数据在线备份：使用 sqlite3 .backup（联机备份 API，WAL 安全）+ gzip + 按数量轮转。
# 既可作为 docker-compose 的 backup 服务常驻循环，也可手动一次性执行：
#   单次：  sh scripts/backup-sqlite.sh once
#   循环：  BACKUP_INTERVAL_SECONDS=3600 sh scripts/backup-sqlite.sh
set -eu

DB_PATH="${DB_PATH:-/data/app.db}"
BACKUP_DIR="${BACKUP_DIR:-/backups}"
INTERVAL="${BACKUP_INTERVAL_SECONDS:-86400}"
KEEP="${BACKUP_KEEP:-7}"
ONCE="${1:-}"

# Alpine 容器内按需安装 sqlite3。
if ! command -v sqlite3 >/dev/null 2>&1; then
  if command -v apk >/dev/null 2>&1; then
    apk add --no-cache sqlite >/dev/null
  else
    echo "[backup] 未找到 sqlite3，且无法自动安装" >&2
    exit 1
  fi
fi

mkdir -p "$BACKUP_DIR"

run_backup() {
  if [ ! -f "$DB_PATH" ]; then
    echo "[backup] 未找到数据库 $DB_PATH，跳过" >&2
    return 0
  fi
  ts=$(date +%Y%m%d-%H%M%S)
  target="$BACKUP_DIR/app-$ts.db"
  if sqlite3 "$DB_PATH" ".backup '$target'"; then
    gzip -f "$target"
    echo "[backup] 已生成 $target.gz"
    # 仅保留最近 KEEP 份。
    ls -1t "$BACKUP_DIR"/app-*.db.gz 2>/dev/null | tail -n +"$((KEEP + 1))" | while read -r old; do
      rm -f "$old"
      echo "[backup] 清理旧备份 $old"
    done
  else
    echo "[backup] 备份失败" >&2
    return 1
  fi
}

if [ "$ONCE" = "once" ]; then
  run_backup
  exit 0
fi

echo "[backup] 启动定时备份：每 ${INTERVAL}s 一次，保留 ${KEEP} 份，目标目录 $BACKUP_DIR"
while true; do
  run_backup || true
  sleep "$INTERVAL"
done
