# Railway'de Kosmos Monitor Kurulumu

## 1. Railway'e Upload
1. Railway.app'e git, yeni proje oluştur
2. GitHub repo'su oluştur veya direkt dosya upload et:
   - `railway-monitor.mjs`
   - `package.json`

## 2. Environment Variables Ayarla
Railway dashboard'da Variables sekmesine git:

### Zorunlu:
- `KOSMOS_TOKEN`: Bearer token (SMS doğrulamasıyla alınacak)

### Opsiyonel:
- `WEBHOOK_URL`: Discord/Slack webhook URL'i (bildirimler için)
- `NOTIFICATION_EMAIL`: Email adresi (ileride SMTP için)

## 3. Token Alma (Her ~3 günde bir gerekli)
1. `basvuru.kosmosvize.com.tr/appointmentForm` aç
2. SMS doğrulamasını geç (Aile, 4 kişi, TC'leri gir)
3. Takvim sayfasına gel
4. DevTools → Network tab aç
5. Önceki→Sonraki yaparak API çağrısını tetikle
6. `GetClosedDate` isteğine tıkla
7. Headers'da `Authorization: Bearer eyJ...` satırını kopyala
8. Railway'de KOSMOS_TOKEN'a yapıştır (Bearer dahil)
9. Deploy'u restart et

## 4. Webhook Kurulumu (Discord)
1. Discord server'da Settings → Integrations → Webhooks
2. Create Webhook
3. URL'i kopyala, Railway'de WEBHOOK_URL'e yapıştır

## 5. İzleme
Railway Logs sekmesinden logları takip et:
```
[03/03/2026 22:15:30] ✅ API yanıt: 1068 byte
[03/03/2026 22:15:30] 🔒 Tüm tarihler kapalı
```

## 6. Kontrol Sıklığı
Varsayılan: 2 dakika. Kod içinde `CHECK_INTERVAL_MS` değiştirilebilir.

## 7. Token Dolduğunda
Logda `❌ TOKEN SÜRESI DOLMUŞ!` görürsen yeni token al (#3 adımları).

## 8. Railway Maliyet
- 5$/ay (Starter plan)
- 24/7 çalışır
- Cloudflare bypass için Railway IP'leri genelde sorunsuz