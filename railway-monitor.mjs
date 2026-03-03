#!/usr/bin/env node
// Kosmos Vize Randevu Takip - Railway Version
// Direkt API çağrısı ile çalışır, tarayıcı gerektirmez

const CHECK_INTERVAL_MS = 2 * 60 * 1000; // 2 dakika
const ALL_CLOSED_RANGE = [1050, 1100]; // Tüm tarihler kapalıyken API yanıt boyutu aralığı
const SIGNIFICANT_CHANGE_THRESHOLD = 100; // Bu kadar fark varsa gerçek değişiklik

// Environment variables
const BEARER_TOKEN = process.env.KOSMOS_TOKEN;
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;
const WEBHOOK_URL = process.env.WEBHOOK_URL; // Discord/Slack için

if (!BEARER_TOKEN) {
  console.error('❌ KOSMOS_TOKEN environment variable gerekli!');
  console.error('Token almak için:');
  console.error('1. basvuru.kosmosvize.com.tr/appointmentForm aç');
  console.error('2. SMS doğrulamasını geç (Aile, 4 kişi)');
  console.error('3. DevTools Network → GetClosedDate → Authorization header kopyala');
  process.exit(1);
}

let checkCount = 0;
let lastAvailableAlert = 0;
let baselineResponseLength = null;
let responseLengthHistory = [];

function log(message) {
  const ts = new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
  console.log(`[${ts}] ${message}`);
}

function isClosedResponse(length) {
  return length >= ALL_CLOSED_RANGE[0] && length <= ALL_CLOSED_RANGE[1];
}

function isSignificantChange(newLength) {
  if (!baselineResponseLength) return false;
  return Math.abs(newLength - baselineResponseLength) >= SIGNIFICANT_CHANGE_THRESHOLD;
}

async function sendTelegramMessage(message) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    log('⚠️ Telegram bot token veya chat ID eksik');
    return false;
  }

  try {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: `🚨 *Kosmos Vize Alert*\n\n${message}\n\n🔗 [Randevu Sayfası](https://basvuru.kosmosvize.com.tr/appointmentForm)`,
        parse_mode: 'Markdown',
        disable_web_page_preview: true
      })
    });

    if (response.ok) {
      log('✅ Telegram bildirimi gönderildi');
      return true;
    } else {
      const error = await response.text();
      log(`❌ Telegram hatası: ${response.status} - ${error}`);
      return false;
    }
  } catch (error) {
    log(`❌ Telegram bağlantı hatası: ${error.message}`);
    return false;
  }
}

async function sendWebhookMessage(message) {
  if (!WEBHOOK_URL) return false;

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: `🚨 **Kosmos Vize Alert**\n${message}`,
        timestamp: new Date().toISOString(),
        username: 'Kosmos Monitor'
      })
    });

    if (response.ok) {
      log('✅ Webhook bildirimi gönderildi');
      return true;
    }
  } catch (error) {
    log(`❌ Webhook hatası: ${error.message}`);
  }
  return false;
}

async function sendNotification(message) {
  log(`🔔 ${message}`);
  
  // Telegram bildirimi (öncelik)
  const telegramSent = await sendTelegramMessage(message);
  
  // Webhook bildirimi (yedek)
  if (!telegramSent) {
    await sendWebhookMessage(message);
  }
}

async function checkAppointments() {
  checkCount++;
  const today = new Date().toISOString().split('T')[0];
  const apiUrl = `https://api.kosmosvize.com.tr/api/AppointmentClosedDates/GetClosedDate?dealerId=1&date=${today}&maxDate=2026-04-01&appointmentTypeId=16`;

  try {
    log(`Kontrol #${checkCount} - API çağrısı yapılıyor...`);

    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Authorization': BEARER_TOKEN,
        'Accept': 'application/json, text/plain, */*',
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36',
        'Referer': 'https://basvuru.kosmosvize.com.tr/',
        'Origin': 'https://basvuru.kosmosvize.com.tr'
      }
    });

    if (!response.ok) {
      if (response.status === 401) {
        log('❌ TOKEN SÜRESI DOLMUŞ! Yeni token gerekli.');
        await sendNotification('🔑 TOKEN SÜRESI DOLMUŞ!\nRailway dashboard\'dan yeni token ayarla.\n\nTOKEN ALMA:\n1. basvuru.kosmosvize.com.tr/appointmentForm\n2. SMS doğrulama + takvim sayfası\n3. DevTools Network → Authorization header');
        return false;
      }
      if (response.status === 429) {
        const retryAfter = response.headers.get('retry-after');
        log(`❌ Rate limit! ${retryAfter} saniye bekle.`);
        return false;
      }
      if (response.status === 403) {
        log('❌ Cloudflare bloğu! IP değişikliği veya token yenileme gerekli.');
        await sendNotification('🚫 Cloudflare bloğu!\nToken yenile veya IP değişikliği gerekli.');
        return false;
      }
      throw new Error(`HTTP ${response.status}`);
    }

    const responseText = await response.text();
    const responseLength = responseText.length;

    // Response length history'e ekle
    responseLengthHistory.push(responseLength);
    if (responseLengthHistory.length > 10) {
      responseLengthHistory.shift();
    }

    // İlk 3 ölçümden baseline belirle
    if (checkCount <= 3 && !baselineResponseLength) {
      const avgLength = responseLengthHistory.reduce((a, b) => a + b, 0) / responseLengthHistory.length;
      if (isClosedResponse(avgLength)) {
        baselineResponseLength = Math.round(avgLength);
        log(`📊 Baseline response length belirlendi: ${baselineResponseLength} byte`);
      }
    }

    log(`✅ API yanıt: ${responseLength} byte`);

    // Anlamlı değişiklik kontrolü
    if (baselineResponseLength && isSignificantChange(responseLength)) {
      // Gerçek bir değişiklik - potansiyel açık randevu
      const now = Date.now();
      if (now - lastAvailableAlert > 5 * 60 * 1000) { // 5 dk ara ile bildirim
        const changeDiff = Math.abs(responseLength - baselineResponseLength);
        await sendNotification(`🎯 *RANDEVU MÜSAİT OLABİLİR!*\n\n📊 API yanıt: ${responseLength} byte\n📏 Baseline: ${baselineResponseLength} byte\n🔥 Fark: ${changeDiff} byte\n\n⚡ HEMEN KONTROL ET!`);
        lastAvailableAlert = now;
      }
      return true;
    } else if (isClosedResponse(responseLength)) {
      log(`🔒 Tüm tarihler kapalı (${responseLength} byte - normal aralıkta)`);
      return false;
    } else {
      log(`❓ Beklenmeyen yanıt boyutu: ${responseLength} byte (baseline: ${baselineResponseLength || 'henüz belirlenmedi'})`);
      return false;
    }

  } catch (error) {
    log(`❌ Hata: ${error.message}`);
    return false;
  }
}

async function testNotifications() {
  log('📱 Bildirim testleri yapılıyor...');
  
  if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
    log('🤖 Telegram bot test ediliyor...');
    await sendTelegramMessage('✅ Test mesajı - Kosmos Railway Monitor aktif!');
  } else {
    log('⚠️ TELEGRAM_BOT_TOKEN veya TELEGRAM_CHAT_ID eksik');
  }
  
  if (WEBHOOK_URL) {
    log('🪝 Webhook test ediliyor...');
    await sendWebhookMessage('✅ Test mesajı - Kosmos Railway Monitor aktif!');
  }
}

async function main() {
  log('🔍 Kosmos Vize Railway Monitor v3 (Telegram) başlatılıyor...');
  log(`📊 Kontrol aralığı: ${CHECK_INTERVAL_MS / 1000} saniye`);
  log(`🎯 Kapalı yanıt aralığı: ${ALL_CLOSED_RANGE[0]}-${ALL_CLOSED_RANGE[1]} byte`);
  log(`🚨 Minimum değişiklik eşiği: ${SIGNIFICANT_CHANGE_THRESHOLD} byte`);
  log(`🔑 Token: ${BEARER_TOKEN.substring(0, 50)}...`);
  
  if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
    log('📱 Telegram bildirimleri: AKTIF');
  } else {
    log('⚠️ Telegram bildirimleri: KAPALI (token/chat_id eksik)');
  }
  
  if (WEBHOOK_URL) log(`🪝 Webhook: AKTIF`);
  
  log('');

  // Bildirim testi
  await testNotifications();
  
  log('');

  // İlk kontrol
  await checkAppointments();

  // Periyodik kontrol
  setInterval(async () => {
    try {
      const found = await checkAppointments();
      if (found) {
        log('🚨🚨🚨 POTANSİYEL RANDEVU BULUNDU! 🚨🚨🚨');
      }
    } catch (error) {
      log(`❌ Kontrol hatası: ${error.message}`);
    }
  }, CHECK_INTERVAL_MS);

  log(`⏰ ${CHECK_INTERVAL_MS / 1000} saniyede bir kontrol ediliyor...`);

  // Graceful shutdown
  process.on('SIGINT', () => {
    log('👋 Monitor durduruluyor...');
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    log('👋 Monitor sonlandırılıyor...');
    process.exit(0);
  });
}

// Token geçerlilik kontrolü
function checkTokenExpiry() {
  try {
    const tokenParts = BEARER_TOKEN.replace('Bearer ', '').split('.');
    const payload = JSON.parse(Buffer.from(tokenParts[1], 'base64').toString());
    const expiry = new Date(payload.exp * 1000);
    const now = new Date();
    const remaining = expiry.getTime() - now.getTime();
    
    log(`🔑 Token geçerlilik: ${expiry.toLocaleString('tr-TR')} (${Math.round(remaining / 1000 / 60 / 60)} saat kaldı)`);
    
    if (remaining < 24 * 60 * 60 * 1000) { // 24 saat kaldıysa uyar
      log('⚠️ Token 24 saat içinde dolacak!');
    }

    if (remaining < 12 * 60 * 60 * 1000) { // 12 saat kaldıysa bildirim gönder
      sendNotification('⏰ *Token Uyarısı*\n\nToken 12 saat içinde dolacak! Yenilemeyi unutma.');
    }
  } catch (e) {
    log('⚠️ Token format kontrol edilemedi');
  }
}

checkTokenExpiry();
main().catch(error => {
  log(`💀 Fatal: ${error.message}`);
  process.exit(1);
});