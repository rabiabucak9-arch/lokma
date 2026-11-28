# Lokma

Gram üzerinden yaklaşık kalori hesaplayan Türkçe öğün günlüğü. Kayıtlar tarayıcıda tutulur ve gün değişince yeni günlük açılır. Hazır listedeki değerler USDA FoodData Central referanslarına dayanan yaklaşık değerlerdir. Tarife veya etikete göre kendi 100 g değerini girebilirsin.

## Çalıştırma

`index.html` dosyasını tarayıcıda aç. Uygulama kurulum gerektirmeyen HTML, CSS ve JavaScript kullanır.

## Vercel

GitHub deposunu Vercel'de içe aktar. Projenin Framework Preset ayarı Other olabilir. Kök dizindeki `vercel.json` statik yayın ayarlarını içerir. Canlı uygulamadaki QR düğmesi açık sayfanın adresini kullanır ve QR görseli için QRServer'a yalnızca site adresini gönderir.

## Yönetici paneli

`/admin.html` panel adresidir. Vercel Production ortam değişkenlerine `LOKMA_ADMIN_USER` ve en az 20 karakterlik rastgele `LOKMA_ADMIN_PASSWORD` ekle. Redis bağlantısı için `KV_REST_API_URL` ve `KV_REST_API_TOKEN` kullanılır. Şifreyi ve Redis anahtarını kaynak koduna ekleme. Panel görünürken gönderimleri 2 saniyede bir kontrol eder. Son 30 gün içinde gelen en fazla 500 gönderim gösterilir. Boy, kilo ve kişisel kalori hedefi cihazda kalır.
