#!/bin/zsh
# Finder launches with a shorter PATH than an interactive terminal.
path+=("/opt/homebrew/bin" "/usr/local/bin" "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin")
suite=regression.cjs
if [[ "$1" == --dimensions ]]; then
  suite=rotated-dimensions.cjs
  shift
fi
if command -v node >/dev/null; then
  node "${0:A:h}/$suite" "$@"
  result=$?
else
  echo "Node.js が見つかりません。テストを実行できませんでした。" >&2
  result=127
fi
if [[ -t 0 && -t 1 ]]; then
  read -r "?Enter キーで終了します。"
fi
exit "$result"
