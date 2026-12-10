# EduCoach — Öğrenci, Veli ve Koç Takip & Özel Ders Platformu

EduCoach; öğrencilerin ders çalışma planlarını, Pomodoro odaklanma sürelerini ve deneme sınavı netlerini (LGS 3Y=1D / TYT 4Y=1D) takip edebildiği; öğretmen ve eğitim koçlarının öğrenci gelişimini izleyip özel ders ilanı oluşturabildiği, web ve Android (Capacitor 6) uyumlu hibrit bir eğitim yönetim uygulamasıdır.

## Öne Çıkan Özellikler
- **Rol Bazlı Deneyim:** Öğrenci, Veli, Öğretmen ve Koç rolleri için özelleştirilmiş paneller ve yetkilendirme (`author_id` bazlı not izolasyonu).
- **Gerçek Zamanlı Pomodoro Sayacı:** Manipülasyona kapalı gerçek geçen süre hesaplaması ile odaklanma takibi.
- **Sınav Net Hesaplama Motoru:** LGS (3 yanlış 1 doğru) ve TYT (4 yanlış 1 doğru) kurallarına uygun otomatik net hesaplama ve gelişim analizi.
- **Özel Ders İlan ve Eşleşme Sistemi:** Branş, saatlik ücret doğrulaması ve mesajlaşma desteğiyle birebir ders planlaması.
- **Güvenlik ve Veri Kalıcılığı:** Tüm kullanıcı girdilerinde `escapeHtml()` ile Stored XSS koruması, güvenli oturum/önbellek sıfırlama (`localStorage.clear()`) ve tarayıcı/mobil yerel depolama desteği.
- **Android Mobil Uyumluluk:** Capacitor 6 altyapısı ve `@capacitor/app` ile yerel fiziksel geri tuşu navigasyonu.

## Kurulum ve Çalıştırma
- **Web:** `index.html` dosyasını doğrudan tarayıcıda açabilir veya yerel bir HTTP sunucusuyla çalıştırabilirsiniz.
- **Android APK:** Depo kök dizinindeki hazır `educoach-app.apk` dosyasını Android cihazınıza kurarak doğrudan test edebilirsiniz.
