// Texts shown in-app; the privacy policy is also published as docs/privacy-policy.{md,html} (npx tsx scripts/store/privacy.ts).

import { APP_NAME } from '@/lib/brand';

export const PRIVACY_UPDATED = '26 Ekim 2026';

export const PRIVACY_TR = `${APP_NAME}, kişisel verilerinizi toplamaz, satmaz ya da paylaşmaz.

## Cihazda saklanan veriler
Öğrenme ilerlemeniz (tamamlanan günler, kelime tekrar programı, çalışma süreleri, yazılarınız, notlarınız, sınav sonuçlarınız ve ayarlarınız) yalnızca telefonunuzdaki uygulama veritabanında saklanır. Uygulama çalışmak için internete ihtiyaç duymaz; herhangi bir sunucuya, analitik ya da reklam hizmetine veri göndermez. Hesap oluşturma yoktur.

## Mikrofon ve konuşma tanıma
Konuşma pratiğinde, yalnızca siz mikrofon düğmesine bastığınızda sesiniz cihazın konuşma tanıma hizmetine (Android'de Google, iOS'ta Apple) iletilir ve metne çevrilir. Bu işlem cihazın işletim sistemi tarafından yapılır; ses kayıtları uygulama tarafından saklanmaz. Tanınan metin yalnızca puanlama için cihazda kullanılır.

## Bildirimler
Hatırlatma bildirimleri cihazda yerel olarak planlanır; bildirim için herhangi bir sunucu kullanılmaz.

## İsteğe bağlı yapay zekâ geri bildirimi
Ayarlar'dan kendi Claude API anahtarınızı girerseniz, yalnızca bir yazınız için yapay zekâ geri bildirimi ya da puanı istediğinizde ("Geri bildirim al", "Yapay zekâ ile puanla") o yazı ve görev metni doğrudan Anthropic'in API'sine gönderilir. Bu durumda verileriniz Anthropic'in gizlilik koşullarına tabidir. API anahtarınız yalnızca cihazınızın güvenli deposunda (Android Keystore / iOS Keychain) saklanır; yedek dosyalarına yazılmaz ve geliştiriciye iletilmez. Bu özelliği kullanmazsanız hiçbir veri cihazınızdan çıkmaz.

## Geri bildirim notları
Ayarlar > "Geri bildirim gönder" bölümünde aldığınız notlar yalnızca cihazınızda saklanır. Notlar ancak siz "Metin olarak paylaş" ya da "Dosya olarak dışa aktar" seçtiğinizde, sizin seçtiğiniz uygulamayla (ör. e-posta) paylaşılır.

## Yedekleme
"Dışa aktar" ile oluşturulan yedek dosyası, sizin seçtiğiniz yere (ör. Google Drive, iCloud, e-posta) kaydedilir. Dosyanın nereye gönderileceğine siz karar verirsiniz.

## Çocuklar
Uygulama 13 yaş ve üzeri kullanıcılar için tasarlanmıştır ve çocuklardan bilerek veri toplamaz.

## Verilerin silinmesi
Ayarlar > "Tüm ilerlemeyi sıfırla" ile ya da uygulamayı silerek cihazdaki tüm verileri silebilirsiniz.

## İletişim
Sorularınız için uygulamanın mağaza sayfasındaki geliştirici iletişim adresini kullanabilirsiniz.`;

export const ABOUT_TR = `${APP_NAME}, İngilizceyi A2 seviyesinden B2 seviyesine taşımak için hazırlanmış 26 haftalık bir programdır.

## Müfredatın dayanakları
- CEFR (Ortak Avrupa Dil Çerçevesi) seviye tanımları
- Cambridge English Grammar Profile ve English Vocabulary Profile seviyelendirmeleri
- Oxford 3000/5000 seviye bilgisi
- Cambridge B1 Preliminary ve B2 First sınavlarının soru tipleri

Tüm metinler, örnek cümleler ve sorular bu uygulama için özgün olarak yazılmıştır.

## Kelime seviyesi doğrulaması
Kelimelerin seviyeleri kalite kontrolde bağımsız bir listeyle karşılaştırılmıştır:
- The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies.
- Octanove Vocabulary Profile C1/C2 (CC BY-SA 4.0), Octanove Labs.

## Kullanılan açık kaynak yazılımlar
React Native, Expo, Inter yazı tipi (SIL Open Font License) ve diğer açık kaynak kütüphaneler.`;
