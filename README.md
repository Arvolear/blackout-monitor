# Blackout monitor

Home power status page. An ESP32 on an ISP (copper) line that goes down during outages. ESP32 sends heartbeats to a Cloudflare Worker when the internet is up. Outages are posted to a Telegram channel.

Live at [<website>](https://<website>), alerts at [t.me/<channel>](https://t.me/<channel>).

## Local

```sh
cd worker
npm install
echo BEAT_TOKEN=dev > .dev.vars
npm run db:migrate
npm run db:seed  # optional fake history
npm run dev
BEAT_TOKEN=dev ./scripts/fake-sensor.sh
```

## Deploy

```sh
npx wrangler d1 create blackout-monitor  # copy database_id into wrangler.toml
npx wrangler d1 migrations apply DB --remote
npx wrangler secret put BEAT_TOKEN
npx wrangler secret put TELEGRAM_TOKEN  # bot token from @BotFather
npx wrangler secret put TELEGRAM_CHAT   # @channel, bot is an admin
npm run deploy
```

## Maintenance

```sh
curl -X POST -H "Authorization: Bearer $BEAT_TOKEN" -d on https://<website>/api/maintenance
curl -X POST -H "Authorization: Bearer $BEAT_TOKEN" -d off https://<website>/api/maintenance
```

## Firmware

```sh
brew install platformio
cd firmware
cp src/config.example.h src/config.h  # fill in Wi-Fi, URL and token
pio run -t upload
pio device monitor
```

## License

Available under [MIT License](LICENSE).
