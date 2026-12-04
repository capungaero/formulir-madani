#!/usr/bin/env bash
# Pemasang Formulir Madani Islamic School untuk VPS Ubuntu/Debian.
# Pemakaian:  sudo bash install.sh formulir.domainanda.sch.id
# Aman dijalankan ulang untuk memperbarui aplikasi: data dan kata sandi tidak dihapus.
set -euo pipefail

DOMAIN="${1:-}"
if [ -z "$DOMAIN" ]; then echo "Pemakaian: sudo bash install.sh nama-domain-anda"; exit 1; fi
if [ "$(id -u)" -ne 0 ]; then echo "Jalankan dengan sudo (atau sebagai root)."; exit 1; fi
if ! [[ "$DOMAIN" =~ ^[A-Za-z0-9.-]+$ ]]; then echo "Nama domain tidak valid: $DOMAIN"; exit 1; fi

HERE="$(cd "$(dirname "$0")" && pwd)"
APP=/opt/formulir
ENVF=/etc/formulir.env
# port bisa diganti:  sudo PORT=3070 bash install.sh domain  (saat pembaruan, port lama di $ENVF dipakai)
PORT="${PORT:-3000}"
if [ -f "$ENVF" ]; then PORT="$(sed -n 's/^PORT=//p' "$ENVF")"; fi
if ! [[ "$PORT" =~ ^[0-9]+$ ]]; then echo "PORT tidak valid: $PORT"; exit 1; fi

echo "== 1/6 Memasang Node.js, nginx dan certbot =="
export DEBIAN_FRONTEND=noninteractive
# hanya pasang yang belum ada, agar paket yang sudah terpasang (mis. nginx situs lain) tidak ikut diperbarui
NEED=""
for p in ca-certificates curl gnupg nginx certbot python3-certbot-nginx; do dpkg -s "$p" >/dev/null 2>&1 || NEED="$NEED $p"; done
if [ -n "$NEED" ]; then apt-get update -y; apt-get install -y $NEED; fi
NODE_MAJOR=0
if command -v node >/dev/null 2>&1; then NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"; fi
if [ "$NODE_MAJOR" -lt 18 ]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi
NODE_BIN="$(command -v node)"
echo "Node.js $("$NODE_BIN" -v)"

echo "== 2/6 Menyalin aplikasi ke $APP =="
id formulir >/dev/null 2>&1 || useradd --system --home-dir "$APP" --shell /usr/sbin/nologin formulir
mkdir -p "$APP/data" "$APP/backup"
cp "$HERE/app/server.js" "$APP/"
rm -rf "$APP/public"; cp -r "$HERE/app/public" "$APP/"
chown -R formulir:formulir "$APP"
chmod 700 "$APP/data" "$APP/backup"
# node yang terpasang di folder home (mis. /root/...) tidak bisa dijalankan user formulir: salin binarinya
case "$(readlink -f "$NODE_BIN")" in /root/*|/home/*)
  mkdir -p "$APP/bin"; install -m 755 "$(readlink -f "$NODE_BIN")" "$APP/bin/node"; NODE_BIN="$APP/bin/node"
  echo "Memakai salinan Node.js di $NODE_BIN";;
esac

echo "== 3/6 Kata sandi guru =="
if [ -f "$ENVF" ]; then
  echo "Kata sandi guru sudah ada (tidak diubah). Untuk menggantinya lihat PANDUAN.md."
else
  while true; do
    read -rsp "Buat kata sandi guru (min. 8 karakter, tanpa spasi/tanda kutip/garis miring terbalik): " P1; echo
    read -rsp "Ulangi kata sandi: " P2; echo
    if [ "$P1" != "$P2" ]; then echo "Kata sandi tidak sama, ulangi."; continue; fi
    if [ "${#P1}" -lt 8 ]; then echo "Terlalu pendek, minimal 8 karakter."; continue; fi
    if [[ "$P1" =~ [[:space:]\'\"\\] ]]; then echo "Jangan pakai spasi, tanda kutip atau garis miring terbalik."; continue; fi
    break
  done
  umask 077
  printf 'GURU_PASSWORD=%s\nPORT=%s\nHOST=127.0.0.1\nTRUST_PROXY=1\nDATA_DIR=%s/data\n' "$P1" "$PORT" "$APP" > "$ENVF"
  umask 022
  unset P1 P2
fi
chmod 600 "$ENVF"

echo "== 4/6 Layanan systemd =="
cat > /etc/systemd/system/formulir.service <<EOF
[Unit]
Description=Formulir Madani Islamic School
After=network.target

[Service]
User=formulir
Group=formulir
EnvironmentFile=$ENVF
WorkingDirectory=$APP
ExecStart=$NODE_BIN $APP/server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=$APP/data

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable formulir >/dev/null
systemctl restart formulir
sleep 2
if ! systemctl is-active --quiet formulir; then echo "Layanan gagal berjalan. Lihat: journalctl -u formulir -n 50"; exit 1; fi

# cadangan harian store.json, simpan 30 hari terakhir
cat > /etc/cron.daily/formulir-backup <<EOF
#!/bin/sh
[ -f $APP/data/store.json ] && cp $APP/data/store.json $APP/backup/store-\$(date +%F).json
find $APP/backup -name 'store-*.json' -mtime +30 -delete
# berkas unggahan (KK, akte, pas foto): salin yang baru, tanpa menimpa
[ -d $APP/data/berkas ] && mkdir -p $APP/backup/berkas && cp -un $APP/data/berkas/* $APP/backup/berkas/ 2>/dev/null
exit 0
EOF
chmod 755 /etc/cron.daily/formulir-backup

echo "== 5/6 nginx untuk $DOMAIN =="
cat > /etc/nginx/sites-available/formulir <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;
    client_max_body_size 12m;

    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-For \$remote_addr;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF
ln -sf /etc/nginx/sites-available/formulir /etc/nginx/sites-enabled/formulir
nginx -t
systemctl reload nginx
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then ufw allow 'Nginx Full' >/dev/null; fi

echo "== 6/6 HTTPS (sertifikat gratis Let's Encrypt) =="
if [ -d "/etc/letsencrypt/live/$DOMAIN" ]; then
  certbot --nginx -d "$DOMAIN" --non-interactive --redirect --reinstall || true
  echo "Sertifikat HTTPS sudah ada."
elif certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email --redirect; then
  echo "HTTPS aktif."
else
  echo
  echo "!! HTTPS belum berhasil. Biasanya karena domain belum diarahkan ke IP VPS ini."
  echo "   Setelah DNS benar, jalankan:  sudo certbot --nginx -d $DOMAIN --redirect"
fi

echo
echo "Selesai. Buka di browser:"
echo "  https://$DOMAIN/            (daftar formulir)"
echo "  https://$DOMAIN/tk-sd"
echo "  https://$DOMAIN/smp-sma"
echo "  https://$DOMAIN/wawancara"
echo "  https://$DOMAIN/guru        (perlu kata sandi guru)"
