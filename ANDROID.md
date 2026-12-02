# Android APK (Capacitor)

Uygulama, Capacitor ile Android'e sarılır. `android/` klasörü ve `assets/` içindeki
ikon/splash dosyaları üretilen dosyalardır, bu yüzden depoya eklenmez; aşağıdaki
komutlarla yeniden oluşturulur.

## Gereksinimler

- Node 20+ ve Bun (`bun install` — bağımlılık kilidi bu komutla güncellenir)
- JDK 21
- Android SDK: `platforms;android-37`, `build-tools;36.0.0`
  (`ANDROID_HOME` ortam değişkeni SDK dizinini göstermeli)

## APK üretimi

```bash
bun install
bun run android:init     # dist'i derler ve android/ klasörünü oluşturur (ilk sefer)
bun run android:assets   # logodan ikon ve açılış ekranını üretir
bun run android:apk      # web build + cap sync + assembleDebug
```

Çıktı: `android/app/build/outputs/apk/debug/app-debug.apk`

Sonraki derlemelerde `android:init` gerekmez; `bun run android:apk` yeterlidir.

## Notlar

- Paket adı: `com.ironjournal.app`, uygulama adı: `Iron Journal`.
- Debug APK, Android'in debug anahtarıyla imzalanır ve telefona doğrudan kurulabilir.
  Google Play için kendi keystore'unla `assembleRelease` imzalaman gerekir.
- Supabase anahtarları APK'ya gömülmez; uygulama ilk açılışta kendi Supabase
  ayarları ekranından URL ve anon anahtar girilerek ya da çevrimdışı modda kullanılır.
