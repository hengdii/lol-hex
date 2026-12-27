#!/bin/zsh
cd -- "${0:A:h}" || exit 1
if [[ -f phone-qr.png ]] && ./停止手机预览.command --check; then
  echo '如已切换 Wi-Fi，请先双击「停止手机预览.command」，再重新启动。'
  /usr/bin/open phone-qr.png
  exit 0
fi
node_path="$(command -v node)"
if [[ ! -x "$node_path" ]]; then
  node_path="$HOME/.local/share/mise/installs/node/lts/bin/node"
fi
if [[ ! -x "$node_path" ]]; then
  echo '找不到 Node.js，请安装 Node.js 后重试。' >&2
  exit 1
fi
exec "$node_path" scripts/serve.mjs --open-qr
