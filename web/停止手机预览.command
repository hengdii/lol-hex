#!/bin/zsh
cd -- "${0:A:h}" || exit 1
for pid in $(/usr/sbin/lsof -nP -a -u "$USER" -c node -iTCP:4173 -sTCP:LISTEN -t); do
  current_dir="$(/usr/sbin/lsof -a -p "$pid" -d cwd -Fn | /usr/bin/sed -n 's/^n//p')"
  [[ "$current_dir" == "$PWD" ]] || continue
  invocation="$(/bin/ps -p "$pid" -o command=)"
  case "$invocation" in
    (node\ scripts/serve.mjs|*/node\ scripts/serve.mjs|node\ scripts/serve.mjs\ --open-qr|*/node\ scripts/serve.mjs\ --open-qr)
      if [[ "$1" == "--check" ]]; then echo '海克斯工坊预览正在运行。'; exit 0; fi
      /bin/kill -TERM "$pid" || exit 1
      echo '已停止海克斯工坊的手机预览。'
      exit 0
      ;;
  esac
done
echo '没有发现本项目正在运行的预览。'
exit 1
