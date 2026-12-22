# Alışveriş listesi

iPhone için, internetsiz de çalışan alışveriş listesi. App Store gerekmez, Safari'den ana ekrana eklenir.

- Ürün ekleme, işaretleme, silme ve silineni geri alma
- Veriler yalnızca cihazda, tarayıcının IndexedDB veritabanında tutulur
- İlk açılıştan sonra internet olmadan da açılır (service worker)
- Çentik, klavye, koyu tema ve yan ekran için iPhone'a göre ayarlandı

## iPhone'a kurma

1. Yayındaki adresi Safari'de aç.
2. Paylaş menüsünden "Ana Ekrana Ekle"yi seç.
3. Simgeye ilk kez internet açıkken dokun. Sonrasında internetsiz de açılır.

Safari sekmesiyle ana ekrandaki simge ayrı kayıt tutar, listeyi simgeden kullan.

## Bilgisayarda çalıştırma

```
npm install
npm run build
npm run preview
```

Ardından http://localhost:4173 adresini aç. `npm run dev` geliştirme içindir; internetsiz açılış yalnızca derlenmiş sürümde çalışır.

## Test

Testler, Safari'nin motoru WebKit'te en küçük ve en büyük iPhone boyutlarında çalışır.

```
npx playwright install webkit
npm test
```

## Kullanılanlar

React, TypeScript, Vite, idb (IndexedDB), vite-plugin-pwa (Workbox), Playwright
