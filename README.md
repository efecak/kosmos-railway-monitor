# Kosmos Vize Randevu Monitor

24/7 çalışan Yunanistan vize randevu takip sistemi.

## Features
- 2 dakikada bir API kontrolü
- Smart false positive önleme
- **Telegram bot bildirimleri** 📱
- Discord/Slack webhook desteği
- Token expiry uyarıları
- Railway.app üzerinde çalışır

## Setup
1. [RAILWAY-SETUP.md](RAILWAY-SETUP.md) - Railway deployment
2. [TELEGRAM-SETUP.md](TELEGRAM-SETUP.md) - Telegram bot kurulumu

## Environment Variables
- `KOSMOS_TOKEN`: Bearer token (zorunlu)
- `TELEGRAM_BOT_TOKEN`: Telegram bot token (önerilen)
- `TELEGRAM_CHAT_ID`: Telegram chat ID (önerilen)
- `WEBHOOK_URL`: Discord/Slack webhook (opsiyonel)

## Deploy to Railway
[![Deploy on Railway](https://railway.app/button.svg)](https://railway.app)

1. Fork this repo veya public yap
2. Railway'de "Connect Repo" seç
3. Environment variables ayarla
4. Deploy!

## Bildirimleri Test Et
Deploy ettikten sonra Railway Logs'da şunu görmelisin:
```
✅ Test mesajı - Kosmos Railway Monitor aktif!
```

## Nasıl Çalışır
1. **Baseline belirleme**: İlk 3 kontrolde normal yanıt boyutunu öğrenir
2. **Smart detection**: 100+ byte fark olduğunda alarm verir
3. **False positive önleme**: Küçük varyasyonları yoksayar
4. **Anında bildirim**: Telegram + Railway logs