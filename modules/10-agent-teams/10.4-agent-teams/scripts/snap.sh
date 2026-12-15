#!/bin/bash
# snap.sh — знімок списку задач команди: копія каталогу ~/.claude/tasks/<команда>/
# з усім, що в ньому є (N.json, .lock, .highwatermark) у snapshots/<час>/ поруч із Makefile, плюс друк
# `ls -a` і `cat` кожного N.json. Знімки лежать поза sandbox/, тож `make reset` їх не стирає.
#
#   TEAM=session-XXXXXXXX   взяти конкретний каталог (інакше найсвіжіший, де є задачі)
#   TASKS_ROOT=/шлях        інший корінь замість ~/.claude/tasks (для перевірки скрипта)
#   SNAP_DIR=/шлях          куди класти знімки (за замовчуванням snapshots/ поруч із Makefile)
set -euo pipefail

ROOT="${TASKS_ROOT:-$HOME/.claude/tasks}"
OUT_BASE="${SNAP_DIR:-$(cd "$(dirname "$0")/.." && pwd)/snapshots}"

if [ ! -d "$ROOT" ]; then
  echo "Каталогу $ROOT немає: список задач ще не створено." >&2
  echo "Запусти claude у sandbox/, дочекайся, поки лід складе список задач, і повтори make snap." >&2
  exit 1
fi

if [ -n "${TEAM:-}" ]; then
  SRC="$ROOT/$TEAM"
  [ -d "$SRC" ] || { echo "Каталогу $SRC немає. Доступні: $(ls "$ROOT" | tr '\n' ' ')" >&2; exit 1; }
else
  # Найсвіжіший каталог, у якому є задачі (N.json) або лічильник .highwatermark.
  # Порожні каталоги інших сесій Claude Code пропускаємо.
  SRC=""
  while IFS= read -r d; do
    [ -d "$ROOT/$d" ] || continue
    if [ -e "$ROOT/$d/.highwatermark" ] || ls "$ROOT/$d"/*.json >/dev/null 2>&1; then
      SRC="$ROOT/$d"; break
    fi
  done < <(ls -t "$ROOT")
  if [ -z "$SRC" ]; then
    echo "У $ROOT немає жодного каталогу із задачами." >&2
    echo "Дочекайся, поки лід складе список задач, і повтори make snap (або вкажи TEAM=session-XXXXXXXX)." >&2
    exit 1
  fi
fi

STAMP="$(date +%Y%m%d-%H%M%S)"
DEST="$OUT_BASE/$STAMP-$(basename "$SRC")"
mkdir -p "$DEST"
cp -Rp "$SRC/." "$DEST/"

echo "Каталог задач: $SRC"
echo "Знімок:        $DEST"
echo
echo "\$ ls -a $SRC"
ls -a "$DEST"
shopt -s nullglob
files=("$DEST"/*.json)
if [ ${#files[@]} -eq 0 ]; then
  echo
  echo "Файлів N.json у каталозі немає: завершені задачі вже прибрано з диска."
  echo "Знімай раніше, одразу після того, як лід склав список."
fi
# ${files[@]+...}: на bash 3.2 (macOS) з set -u порожній масив інакше дає «unbound variable».
for f in ${files[@]+"${files[@]}"}; do
  echo
  echo "\$ cat $(basename "$f")"
  cat "$f"
  echo
done
