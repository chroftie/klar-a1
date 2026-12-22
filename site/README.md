# Klar · Oturum açarak kullanılan sürüm

Klar’ın bu sürümünde kitap sayfaları ve alıştırmalar **Üniteler → Kitapta bu ünite** bölümünde açılır. Hazır boşluklara yazabilir, eşleştirmeleri tıklayarak çözebilirsin. Yanıt anahtarı bulunan soruları uygulama kontrol eder.

## Derleme

Depo kökünde `cd site` ve ardından `npm run build` komutlarını çalıştır. Derleme, web arayüzünü `dist/client/`, Worker kodunu `dist/server/` altında hazırlar. GitHub Pages depo kökündeki statik sürümü sunar.

## Veri ve erişim

- `web/data/library.json` çalışma paketini, `web/assets/workbooks/` sayfa görsellerini, `web/assets/audio/` sesleri içerir.
- İlerleme, oturum açan kullanıcının kimliğine göre D1 veritabanında saklanır. Veritabanı şeması `drizzle/` klasöründedir. Worker, kullanıcı kimliğini güvenilir barındırma katmanının sağladığı `oai-authenticated-user-id` başlığından alır. Bu başlığı istemcinin belirleyememesi gerekir.
- Tam PDF dosyaları R2 kitaplığından gelir. PDF arşivi, kullanıcıların ilerleme verileri ve konuşma kayıtları depoya dahil değildir.
- `.openai/hosting.json` dosyasında D1 ve R2 bağlantı adları bulunur. Canlı projenin kimliği burada tutulmaz.

GitHub Pages sürümündeki ilerlemeni o tarayıcıdan kopyaladığın ilerleme koduyla **Ayarlar** bölümünden taşıyabilirsin. Konuşma kayıtları kaydedildikleri tarayıcıda kalır.
