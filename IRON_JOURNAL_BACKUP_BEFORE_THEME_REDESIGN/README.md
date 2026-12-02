# IRON JOURNAL — Kişisel Antrenman ve Performans Takip Uygulaması

Mobil öncelikli, Vercel üzerinde tek tıkla yayınlanabilen, Supabase PostgreSQL ve Auth tabanlı, deterministik performans ve toparlanma takip günlüğü.

---

## 🏋️ Temel Özellikler

1. **Sabit ve Bilimsel Upper/Lower Programı**:
   - **Upper A (Göğüs Öncelikli)**: Tam 7 egzersiz, 18 çalışma seti (Incline DB Press, Chest-Supported Row, Flat Machine Press, Lat Pulldown, DB Lateral Raise, Triceps Pushdown, DB Curl).
   - **Lower A (Bacak & Arka Zincir)**, **Upper B (Omuz Öncelikli)**, **Lower B (Bacak & Kalça)** günleri.
   - Çarşamba, Cuma ve Pazar dinlenme günleri.
2. **Set Bazında Titiz Takip**:
   - Ağırlık (kg), tekrar sayısı, hedef RIR ve gerçekleşen RIR (0, 1, 2, 3, 4+) değerlerinin ayrı ayrı saklanması.
   - Her set için anlık dinlenme kronometresi (Web Audio API bildirimli).
   - Önceki seansla otomatik kıyaslama (Δ kg, Δ tekrar).
   - Otomatik taslak kaydı: Tarayıcı yenilense dahi hiçbir set verisi kaybolmaz.
3. **Deterministik Analizler (Sıfır Yapay Zekâ Bağımlılığı)**:
   - Epley 1RM formülü: $\text{Weight} \times (1 + \text{Reps} / 30)$.
   - Seans ve kas grubu bazında toplam hacim (kg).
   - 7 günlük hareketli ağırlık ortalaması (su/tuz dalgalanmalarını filtreler).
4. **Çift Tema Desteği**:
   - **Iron Dark**: Koyu antrasit zemin, orman yeşili kartlar, kontrollü enerji turuncusu vurgu.
   - **Sage Light**: Taze ada çayı, ferah açık zemin ve nane yeşili tonları.
5. **Veri Güvenliği ve Dışa Aktarma**:
   - Tam **JSON Yedek** (ilişkisel tam veri, şema doğrulamalı geri yükleme ve önizleme).
   - **CSV Dışa Aktarım** (Excel ve Google Sheets için set başına tek satır).
   - **Markdown Raporu** (Kişisel arşiv ve ChatGPT'ye prompt olarak yapıştırmaya hazır).
   - Supabase Row Level Security (RLS) ile her kullanıcının verisi sadece kendisine aittir.

---

## 🛠️ Kurulum ve Supabase Yapılandırması

### 1. Yerel Çalıştırma
```bash
npm install
npm run dev
```
Uygulama `http://localhost:3000` adresinde açılır.

### 2. Supabase Projesi Açma ve SQL Şemasını Uygulama
1. [supabase.com](https://supabase.com) adresinde ücretsiz bir hesap açıp yeni proje oluşturun.
2. Sol menüden **SQL Editor** bölümüne gidin.
3. Uygulama arayüzündeki **Supabase Ayarları** penceresinden veya `src/lib/supabase.ts` içindeki `SUPABASE_SCHEMA_SQL` kodunu kopyalayın.
4. SQL editörüne yapıştırıp **Run** butonuna basın. (Tüm tablolar ve RLS güvenlik politikaları anında oluşturulur).
5. **Project Settings > API** bölümünden `Project URL` ve `anon public` anahtarınızı alın.

### 3. Çevre Değişkenleri (.env)
Kök dizinde `.env` dosyası oluşturup şu değerleri ekleyin:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```
*(Not: Çevre değişkeni girmeden de uygulama açılışındaki Supabase Ayarları ekranından doğrudan bu değerleri girebilir veya yerel çevrimdışı modda kullanabilirsiniz).*

---

## 🚀 Vercel Deployment

1. Projeyi GitHub reponuza push edin.
2. [vercel.com](https://vercel.com) adresine gidin ve **Add New > Project** seçeneğini seçin.
3. Projenizi seçip **Environment Variables** bölümüne:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   değerlerini ekleyin.
4. **Deploy** butonuna basın. Vercel build işlemini otomatik tamamlar (`npm run build`).

---

## 📱 PWA Olarak Telefona Kurulum

- **Android / Chrome / Desktop**: Üst bardaki **"Uygulamayı Yükle"** butonuna tıklayarak doğrudan cihazınıza kurabilirsiniz.
- **iPhone / iOS Safari**:
  1. Safari alt araç çubuğundaki **Paylaş (Share)** butonuna dokunun.
  2. Aşağı kaydırıp **Ana Ekrana Ekle (Add to Home Screen)** seçeneğini seçin.
  3. Uygulama telefonunuzda tam ekran ve çevrimdışı önbellekle çalışacaktır.
