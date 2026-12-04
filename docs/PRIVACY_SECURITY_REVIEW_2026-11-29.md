# Neo Glide — gizlilik, KVKK ve video kontrolü

29 Kasım 2026. Bu belge kaynak kodu ve yerel doğrulama kaydıdır; hukuka uygunluk,
sıfır açık veya canlıya dağıtım belgesi değildir. Değişiklikler Dev üzerinde
hazırlanır. Mevcut incelemeler iptal edilmez ve gizli sözleşmeler depoya konmaz.

## Apple'ın yaptığı ve geliştiricinin yapması gereken

App Store Connect API'de uygulamanın `endUserLicenseAgreement` ilişkisi boş
doğrulandı. iOS lisansında [Apple Standart EULA](https://www.apple.com/legal/internet-services/itunes/dev/stdeula/)
uygulanır; aynı lisans için ikinci bir genel kabul ekranı oluşturulmadı. Apple
ödeme/lisans süreci geliştiricinin kendi hesap, reklam ve gizlilik açıklamasını
yerine getirmez; [App Review 5.1](https://developer.apple.com/app-store/review/guidelines/)
uygulama içinden erişilebilir gizlilik bilgisi ve ilgili kontrolleri ister.

Kaynakta ayrı Türkçe KVKK aydınlatması, İngilizce gizlilik, EN/TR çevrimiçi hizmet
koşulları ve ayrı reklam bilgilendirmesi hazırlanmıştır. Bunların paketlenmiş
çevrimdışı, aile ve geliştirici sitesi kopyaları aynı kaynaklardan üretilir.
Apple EULA değiştirilmedi; kendi hizmet metnimiz zorunlu tüketici haklarını veya
mağazanın iade kararını kaldırdığını iddia etmez.

[KVKK'nın aydınlatma/rıza ayrımı](https://www.kvkk.gov.tr/Icerik/8710/veri-sorumlulari-tarafindan-acik-riza-ve-aydinlatma-metinlerinin-ayri-ayri-duzenlenmesi-gerektigi-hakkinda-kisisel-verileri-koruma-kurulunun-18-02-2026-tarihli-ve-2026-347-sayili-ilke-kararina-iliskin-kamuoyu-duyurusu)
esas alınarak girişte oyun ve hizmet koşulları kabul edilir, gizlilik metinleri
ayrı olarak sunulur. Gerekli bölgesel reklam rızası ve iOS takip izni kendi izin
ekranlarında yönetilir.

## Tamamlanmış teknik değişiklikler

- İlk açılış yereldir. Yaş sorusu yalnız çevrimiçi hizmet isteğinde görünür; doğum
  tarihi toplanmaz. Önceden kaydedilmiş yetişkin seçimi yeni metinlerin kabulü
  sayılmaz. Türkçe/İngilizce bilgilendirme adımı seçilebilir.
- Girişte oyun ve çevrimiçi hizmet koşulları kabul edilir. Kabul edilen koşulların
  ve sunulan metinlerin sürümleri cihazda saklanır. İlk doğrulanmış çevrimiçi
  senkronizasyon hizmet koşulu ve aydınlatma sürümlerini ilgili hesaba kaydeder.
- Açılışta uygun yetişkinler Google’ın gerekli reklam seçimi formunu ve iOS’un
  kendi takip izni ekranını görür. Tercihler reklam isteklerine uygulanır.
  Mobile Ads ve reklam isteği “Reklam izle” eylemiyle başlar.
- Hesap/veri başvurusu yeni hizmet koşullarını kabul etmeye bağlı değildir.
  Mevcut oturum üzerinden silme yolu sıradan cloud play, yeni misafir hesabı veya
  reklam başlatmaz. İşlem yapılamıyorsa çevrimdışı başvuru yönergeleri erişilebilirdir.
- Çevrimiçi erişim beklerken doğrulanmış canlı/test kayıtları ayrı yerel kopyalarda
  korunur; çevrimdışı oyun çevrimiçi banka veya test/canlı bakiyeye yazmaz.
- Geçici web girişleri bellekte tutulur ve commit/iptal/değiştirmede temizlenir.
  iOS/Android ikincil Firebase oturumu commit/çıkış/silmede temizlenir; ana oturum
  yanlışlıkla kapatılmaz. iOS'ta zaten silinmiş/olmayan kullanıcı için silme
  çağrısının yanıtsız kalması da düzeltildi.
- Android yedekleri ve cihaz aktarımı kuralları oturum/yaş/gizlilik verilerini
  dışlar. Derlenmiş release manifestinde `allowBackup=false` ve iki XML kaynak
  doğrulandı. Bu, eski sağlayıcı yedeklerini otomatik silmez.
- CI npm kurulumları varsayılan script çalıştırmaz. Yalnız hash/sürümü sabit RE2
  yerel derlemesi açıkça izinlidir. Yayın anahtarları kurulum işine verilmez;
  değişen/yeni lifecycle paketleri önce inceleme gerektirir.

## Aktarım güvenceleri: kapanmamış idari iş

Veri sorumlusu ve başvuru adresi sahibi tarafından değişmediği teyit edilen
Çağatay Gürses / cgty5960@gmail.com olarak korunmuştur. Düzenli yurt dışı aktarım
güvencesinin tamamlandığı henüz doğrulanmamıştır. Bunun için metne bir kutu eklemek
veya standart Google şartlarının varlığına dayanmak yeterli kabul edilmez.

Firestore/Functions yapılandırması Almanya'dadır; diğer sağlayıcı hizmetlerinin
yerleri ve sözleşme kapsamları ayrı incelenmelidir. [KVKK aktarım açıklaması](https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim)
düzenli aktarım ile arızi istisnaları ayırır. [Standart sözleşme duyurusu](https://www.kvkk.gov.tr/Icerik/8170/Yurt-Disina-Kisisel-Veri-Aktariminda-Kullanilacak-Standart-Sozlesmelerde-Dikkat-Edilmesi-Gereken-Hususlara-Iliskin-Kamuoyu-Duyurusu)
uygun modül, taraflar, imzalar ve gereken bildirimin ayrıca ele alınmasını gerektirir.

[Google Cloud veri işleme ekinin Türkiye bölümü](https://cloud.google.com/terms/data-processing-addendum)
isteğe bağlı Türkiye standart sözleşmelerini ve müşterinin bildirim sorumluluğunu
düzenler. Bu, bu hesabın sözleşme imzaladığı veya her Firebase/AdMob/Gmail hizmetinin
aynı mekanizma kapsamında olduğu anlamına gelmez. Sağlayıcı/ürün bazında teyit,
gerekli imza/bildirim ve bunların özel kanıtları sağlanmalıdır. Başvuru, VERBİS
durumu, saklama süresi ve ilgili ülkelerin tüketici/çocuk kuralları işletmenin gerçek
koşullarına göre uzmanla gözden geçirilmelidir; otomatik muafiyet varsayılmamıştır.

`backend/shared/privacy-release.json` bu nedenle `pending` kalır. Yeni istemci
çevrimiçi servis açmaz; release kimliği ve Firebase deploy betiği public **ve**
internal/device-test dağıtımını engeller. İmzalı dry run serbesttir. Reklamın ayrı
güvence/rıza yapılandırması kontrolü vardır. Sözleşme/kimlik/adres/imza kanıtlarını
git'e koymadan, yalnız geçerli tarih ve özel dosyaya ait hassas olmayan referansla
Dev → main üzerinden durum değiştirilebilir. Geliştirme/test fixture'ı hukuki kanıt
değildir. Bu değişiklik mevcut canlı sürümü veya geçmiş işleme faaliyetini kendiliğinden
düzeltmez; bu turda canlı veri/sunucu/mağaza yapılandırması değiştirilmemiştir.

## Videonun 26 maddesi ve bu projedeki karşılığı

[Gönderinin](https://www.instagram.com/p/DcTpXdRtaWX/) oynatılan ekran metinleri ve
açıklaması incelendi. DM ile sunulan ek prompt listesi alınmadı; yorum/mesaj
gönderilmedi. Listede her projeye aynı şekilde uygulanamayacak öneriler bulunuyor.
Tablo kaynak kontrolünü gösterir; canlı etkinliği ayrıca doğrulamak gerekir.

| # | Konu | Neo Glide için sonuç |
|---|---|---|
| 1 | Nesne sahibi/yatay yetki | API UID'yi doğrulanmış tokenden alır; istemci UID/path iddiası reddedilir. Auth–Firestore testinde çapraz hesap işlemleri reddedildi. |
| 2 | Fazla alanları kırpma/mass assignment | `request-security.js` eylem bazlı allowlist, boyut/tip/kimlik sınırı uygular. Yeni aydınlatma nesnesi de yalnız bilinen alanları/sürümleri kabul eder. |
| 3 | Token ömrü | Firebase JWT süre ve sunucu revocation kontrolü; App Check ve sınırlı oyun lease'leri. Desteklenmeyen özel token ömrü ayarı uydurulmadı. |
| 4 | Çıkışta oturum | Geçici kimlik oturumları temizlendi. Hesap silmede sunucu Auth kullanıcısını da kaldırır. Normal cihazlar arası hesap geçişinde tüm cihazları keyfî çıkartan global revoke eklenmedi. |
| 5 | Yönetici 2FA | Google/Apple/GitHub hesaplarının MFA durumu bu turda doğrulanmadı. Sahibi gerçek güvenlik ekranlarından teyit etmeli; kaynak kodu MFA kanıtı değildir. |
| 6 | OTP/SMS limiti | Oyun SMS/telefon/parola-reset özelliği sunmuyor. Console'da istenmeyen sağlayıcı olup olmadığı ayrıca kontrol edilmeli; proje-wide SMS/hesap bütçesi sadece UID limitinden farklıdır. |
| 7 | Ülke filtresi | Ülke filtresi aktarım güvencesi yerine geçmez. Yeni çevrimiçi aktivasyon güvence beklerken tüm bölgeler için kapalıdır. Gerçek mağaza ülke uygunluğu ayrıca değerlendirilir. |
| 8 | E-posta ifşası | İstemciye özel kullanıcı arama/kayıtlı e-posta sorgusu yok; genel sağlayıcı hataları API'de maskelenir. Firebase Console email-enumeration koruması ayrı ayardır, doğrulandı denmez. |
| 9 | Şifre sıfırlama linki | Uygulamanın kendi parola/reset uç noktası yok; sağlayıcının hesabı kapsamındadır. Yeni ve doğrulanmamış reset sistemi eklenmedi. |
| 10 | Pahalı uca kota | Yeni API'de kalıcı UID/dakika/gün ve eylem kotaları, timeout/instance sınırları vardır. Emulator testleri limiti doğrular. Global bot/maliyet tavanı veya bütçe alarmı garantisi değildir. |
| 11 | SSRF | İstemci tarafından seçilen URL'ye genel fetch özelliği yok; mağaza/SSV doğrulama sabit sağlayıcılara gider. Bunu değiştiren yeni URL özelliği ayrıca inceleme gerektirir. |
| 12 | Depolamayı kapat | Firestore doğrudan istemci erişimi kapalı; gerçek Auth–Firestore emülatör kural testi geçti. Bir Storage/upload özelliği eklenmedi. |
| 13 | App Check | İmzalı native App Attest/Play Integrity yolu ve backend doğrulama mevcut. Üretim aktivasyonu önceki gerçek cihaz/güvenlik koşullarıyla birlikte bekler; yeni hukuki kontrol bunların yerine geçmez. |
| 14 | APK'deki anahtar | Firebase istemci API anahtarı ve Play doğrulama açık anahtarı sunucu sırrı değildir. ASC/.p8/upload sırları istemciye konmaz. Bulut API kısıtları ayrıca yönetilir. |
| 15 | Kodu karartma | Android R8 kapalı olması tek başına bir yetkilendirme açığı değildir. İncelemesiz küçültme açılıp reflection/SDK bozma riski yaratılmadı; sunucu doğrulaması yerine obfuscation'a güvenilmez. |
| 16 | Token saklama | Native Firebase SDK depolaması; JS özel token kaydı yok. Web aday oturumlar artık yalnız bellekte. Bu, root edilmiş cihazdan tüm sırların gizleneceği iddiası değildir. |
| 17 | Yedek | Android eski/yeni OS kurallarıyla backup ve D2D aktarımı dışlandı; eski yedekler veya bağımsız platform kayıtları silindi denmez. |
| 18 | Deep link | Ürün keyfî deep-link/haricî URL'den hesap veya ödeme kabul etmez; Capacitor proxy ve OAuth sağlayıcı akışları korunur. Yeni URL tüketimi ayrıca doğrulanmalı. |
| 19 | Sertifika sabitleme | HTTPS ve platform doğrulaması korunur. Apple/Google/Firebase sertifika döngüsünü bozacak genel TLS pinning eklenmedi; bu her SDK'ya uygulanacak tek reçete değildir. |
| 20 | İzinleri azalt | Telefon/rehber/hassas konum/kamera/mikrofon istenmiyor. Aile oynanışı reklam/kimlik başlatmıyor; reklam ve platform izinleri ayrıca kalıyor. |
| 21 | .env kapat | Ortama özel backend/signing dosyaları ignore edilir; bu değişiklikte sır dosyası eklenmedi. Mevcut tracked dosyalarda özel anahtar PEM içeriği bulunmadı; bu tüm tarihçeye ilişkin kapsamlı secret-scan iddiası değildir. |
| 22 | Paketleri dondur | Npm/Gem kilitleri ve SHA'ya sabit Actions korunur; picomatch geri taşıma kaynağı/upstream kontrolü geçti. Kök/backend audit temiz; CI aracında 14 moderate, 0 high/critical bulgu kaldı, gizlenmedi. |
| 23 | Kurulum script'i | Varsayılan lifecycle kapalı; yeni/değişen script paketi sürüm/hash incelemesi ister. Yalnız sabit RE2 yeniden derlenir. Temiz, script-kapalı kurulumda esbuild/Firebase/Apple ve RE2 yüklendi. |
| 24 | Fork'a secret | Main-only store-release ve dar iş/step izinleri korunur. Apple anahtarı ve write token job-genelinden ilgili yayın step'lerine taşındı; fork'a yeni erişim verilmedi. |
| 25 | Prompt enjeksiyonu | Oyuncu girdisini LLM/ajan komutuna dönüştüren özellik yok. Videodaki yorum/install/DM talimatları yürütülmedi. |
| 26 | Ajana silme yetkisi | Yeni ajan/admin hesabı, kalıcı erişim veya IAM genişletmesi yok. Gerçek kullanıcı verisi silinmedi; silme testleri demo emülatörde ve oyuncunun açık onay ekranında kalır. |

## İşletim kontrolü ve kalan işler

1. Google'dan doğru sözleşme tarafı/ürün kapsamını yazılı teyit et; ilgili KVKK
   aktarım yolunu, gerekiyorsa standart sözleşme imzaları ve bildirimini tamamla.
   Destek e-postası ve AdMob kapsamını ayrıca incele. Genel AB SCC veya sadece
   “EU region” varlığı Türkiye güvencesi olarak otomatik işaretlenmez.
2. Veri envanteri ve saklama takvimiyle hak başvurularını izle. KVKK başvurusu için
   30 günlük son tarih belirle; GDPR uzatma kuralını otomatik KVKK'ya uygulama.
   Kimlik kontrolünde en az bilgiyle çalış, parola/kod/kart/çocuk belgesi isteme.
3. İhlal müdahale sorumlusu, olay kaydı, sağlayıcı bildirimi ve uygulanabilir
   Kurum/ilgili kişi bildirim sürelerini işletme prosedüründe belirle. Sahibi adına
   tamamlanmamış eğitim, VERBİS muafiyeti veya resmi bildirim varmış gibi kaydetme.
4. Yönetici MFA, istenmeyen Auth sağlayıcıları, API kısıtları ve proje-wide
   abuse/billing önlemlerini gerçek Console ayarlarından teyit et. API'nin UID
   bütçesi yeni hesap açan botlar için küresel maliyet tavanı değildir.
5. Metinleri, aktarımı ve gerçek saklamayı uygun uzmanla doğrula; imzaları/kanıtları
   korumalı olarak git dışında sakla. Ardından readiness kaydı ve mağaza privacy/
   Data Safety cevaplarını gerçek davranışla eşleştir; daha önceki gerçek cihaz,
   restore/iade ve mağaza inceleme engellerini atlama.

Yerel test/derleme/ekran çıktıları ve özel sağlayıcı talep taslağı `ci-output/`
altındadır; bunlar otomatik olarak yayımlanmaz veya resmi başvuru sayılmaz.

## Son yerel doğrulama — 30 Kasım 2026

- CI ile aynı Node 22.23.4 üzerinde oyun testleri **409/409**, pipeline testleri
  **28/28**, backend birim testleri **43/43** geçti. Birim komutundaki emülatöre
  bağlı tek test ayrı gerçek Auth–Firestore demo emülatörü komutunda **1/1** geçti;
  atlanmış entegrasyon testi başarılı sayılmadı.
- ESLint, üretim web derlemesi, workflow YAML ayrıştırması ve Fastlane'in
  test/public dağıtım sınırı kontrolü geçti. Yeni dağıtım ve device-test modu
  pending aktarım incelemesiyle reddedildi; dry run kabul edildi.
- Android JDK 21 / API 36 native birim testleri, lint ve Release derlemesi geçti.
  Birleştirilmiş release manifestindeki backup/D2D kaynakları kontrol edildi.
- İmzalanmamış iOS Release simülatör derlemesi geçti. Paket içindeki **bütün** web
  varlıkları son `dist` ile aynı doğrulandı; web önizlemesi de açıldı.
- Son iOS UI testi (`smoke-20261130093910.xcresult`) **1/1** geçti: ilk açılışta yaş
  sorulmaması, yalnız Account girişinde yaş seçimi, çocuk/aile modunda ödeme
  olmaması, garaj, uçuş, duraklatma, arka plandan dönüş ve dönüşte duraklatmanın
  korunması. Yeni Türkçe ekranın testte İngilizce düğmeyle aranması düzeltildi;
  denetim kaldırılmadan iki dilin gerçek düğmesi tanınır.
- Önceki bir native denemede Play/AX görünümü alınamadı; diğer denemede Türkçe
  düğme eşleşmesi başarısızdı. İlk açılış hatasının kesin nedeni belirlenmedi ve
  platform/uygulama ayrımı kanıtlanmadı. Son geçiş bu kaydı silmez; mağaza öncesi
  gerçek cihaz soğuk açılışı ve mevcut restore/iade kontrolleri yine gereklidir.
  Paralel native işler sırasında bir picomatch deadline denemesi de süre aşımına
  uğradı; işler bittikten sonra aynı değişmemiş deadline ile 28/28 tekrar geçti.
- Değişen kaynak/metinlerde özel anahtar PEM taraması temizdi; bu bir tüm-geçmiş
  taraması değildir. Anahtar, sözleşme ve teşhis ekranları commit edilmedi.

Bu kayıt yerel çalışma ağacına aittir; hosted GitHub Actions çalıştırması,
App Store/Play incelemesi veya fiziksel cihaz satın alma doğrulaması değildir.
Google'a talep, sözleşme kabulü, KVKK bildirimi ve canlı dağıtım yapılmadı.
