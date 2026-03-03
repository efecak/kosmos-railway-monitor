# Telegram Bot Kurulumu

## 1. Telegram Bot Oluştur
1. Telegram'da **@BotFather**'ı aç
2. `/newbot` komutunu gönder
3. Bot adını gir (örn: "Kosmos Vize Monitor")
4. Bot username'ini gir (örn: "kosmos_vize_bot")
5. **Bot token'ını kopyala** (örn: `123456789:AAEhB...`)

## 2. Chat ID'ni Öğren
1. Oluşturduğun bot'a git, `/start` gönder
2. Bot'la bir mesaj yaz (örn: "test")
3. Bu URL'yi aç (BOT_TOKEN yerine kendi token'ını yaz):
   ```
   https://api.telegram.org/bot<BOT_TOKEN>/getUpdates
   ```
4. Response'ta "chat":{"id":123456789} kısmını bul
5. **Chat ID'yi kopyala** (sadece sayıları)

## 3. Railway'de Environment Variables Ayarla
Railway dashboard → Variables sekmesi → Add:

```
TELEGRAM_BOT_TOKEN = 123456789:AAEhB...
TELEGRAM_CHAT_ID = 123456789
KOSMOS_TOKEN = Bearer eyJ...
```

## 4. Test Et
Deploy ettikten sonra Railway Logs'da şunu görmelisin:
```
📱 Telegram bildirimleri: AKTIF
✅ Telegram bildirimi gönderildi
```

## Örnek Bildirim
Randevu açıldığında bot şu mesajı gönderecek:
```
🚨 Kosmos Vize Alert

🎯 RANDEVU MÜSAİT OLABİLİR!

📊 API yanıt: 428 byte
📏 Baseline: 1068 byte  
🔥 Fark: 640 byte

⚡ HEMEN KONTROL ET!

🔗 Randevu Sayfası
```