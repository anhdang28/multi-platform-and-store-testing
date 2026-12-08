# Chương 07: Đạt chuẩn Google Play Store Review (2025–2026 Policy Requirements — Hướng dẫn thực chiến cho QA)

> **Mục tiêu chương:** Giúp QA Engineer làm chủ toàn bộ yêu cầu kỹ thuật và chính sách mới nhất của **Google Play Console (2025–2026)** — từ **`targetSdk >= 36`**, **16 KB Memory Page Size**, **Mandatory Edge-to-Edge**, **Data Safety & Dual Account Deletion**, **Closed Testing (12 Testers × 14 ngày)** cho tới **Pre-Launch Report** và **Android Vitals Staged Rollout Gate**.
>
> **Miền ứng dụng minh họa xuyên suốt:** **`MiniShop ↔ Wallet ABC`** (ứng dụng TMĐT Android `com.minishop.app` phát hành dưới dạng **Android App Bundle — `.aab`**).

---

## 1. Toàn cảnh Google Play Release Pipeline

Khác với Apple thiên về kiểm duyệt thủ công ngay ở cửa ngõ phát hành, **Google Play** kết hợp chặt chẽ giữa **quét tự động quy mô lớn (Firebase Robo Crawl + Static Policy Scanner)**, **cổng kiểm thử cộng đồng (Closed Testing với tài khoản cá nhân)** và **giám sát chất lượng hậu phát hành theo thời gian thực (Android Vitals)**.

```mermaid
flowchart LR
    A["1. Signed AAB Build\n(Play App Signing, targetSdk 36, 16KB Align)"] --> B["2. Internal Testing Track\n(QA Smoke & Fast Distribution)"]
    B --> C["3. Closed Testing Track\n(12 Testers x 14 Continuous Days - Personal Accounts)"]
    C --> D["4. Pre-Launch Report\n(Firebase Test Lab Robo Crawl: Crash / A11y / Security)"]
    D -->|"Critical Crash or Security Alert"| A
    D -->|"Clean Report"| E["5. Google Play Policy Review\n(Data Safety, Permissions, Target SDK, FGS)"]
    E -->|"Rejected / Policy Warning"| A
    E -->|"Approved"| F["6. Staged Rollout & Android Vitals Gate\n(5% -> 20% -> 50% -> 100% | Halt if Crash >= 1.09% / ANR >= 0.47%)"]
```

> [!CAUTION]
> **Rủi ro tài khoản trên Google Play cao hơn Apple:** Trên Apple App Store, một bản build vi phạm thường chỉ bị *Reject* bản dựng đó để sửa và nộp lại. Ngược lại, trên Google Play, việc vi phạm lặp lại về **Malicious Behavior / Deceptive Data Safety / Permissions Abuse / Account Association** có thể dẫn tới **App Suspension** (gỡ vĩnh viễn gói `com.minishop.app`, không thể nộp lại cùng Package Name) hoặc thậm chí **Developer Account Termination**! Do đó, QA phải kiểm định cực kỳ kỷ luật trước khi bấm *Send changes for review*.

---

## 2. 7 Trụ cột Bắt buộc Kiểm định trước khi Submit (2025–2026)

### Trụ cột 1: Target API Level (`targetSdk`)

Google Play áp dụng chính sách nâng cấp **Target API Level** định kỳ hằng năm nhằm bảo đảm người dùng Android luôn được bảo vệ bởi các cơ chế bảo mật và tối ưu hệ điều hành mới nhất:

| Hạng mục phát hành | Yêu cầu tối thiểu (2025–2026) | Hệ quả nếu không đáp ứng | Trọng tâm QA phải kiểm thử khi nâng `targetSdk` |
| :--- | :--- | :--- | :--- |
| **App mới & Bản cập nhật mới** | **`targetSdk >= 36` (Android 16)** *(theo mốc cập nhật thường niên 2026; giai đoạn chuyển tiếp trước đó tối thiểu API 35 — Android 15)* | Play Console **chặn không cho upload/phát hành** bản `.aab` mới (trừ khi xin gia hạn ngắn hạn có lý do hợp lệ) | Regression toàn diện các **Behavior Changes** của Android 15 & 16: Edge-to-Edge bắt buộc, Adaptive Layouts trên màn hình lớn (`sw >= 600dp`), Foreground Service timeouts, Predictive Back Gesture |
| **App hiện hữu đã phát hành (không cập nhật)** | Tối thiểu **`targetSdk >= 35` (Android 15)** *(giữ cách phiên bản Android mới nhất tối đa 2 đời)* | Ứng dụng **bị ẩn khỏi tìm kiếm và không cho phép cài đặt mới** đối với người dùng chạy thiết bị Android phiên bản cao hơn ngưỡng cho phép | Kiểm tra cảnh báo **App Content / Policy Status** trong Play Console trước mốc 31/08 hằng năm tối thiểu 60 ngày |

> [!TIP]
> **Sai lầm kinh điển cần tránh:** Đừng bao giờ để đội Dev chỉ nâng con số `targetSdk = 36` vào phút chót ngay trước ngày nộp Store mà không chạy lại Regression! Việc tăng `targetSdk` sẽ **tự động bật toàn bộ Behavioral Changes** của OS mới mà trước đó hệ thống còn đang áp dụng chế độ tương thích ngược (`Compatibility Mode`).

---

### Trụ cột 2: 16 KB Memory Page Size Alignment (Android 15+ / API 35+)

Từ **01/11/2025**, mọi ứng dụng mới và bản cập nhật nhắm Android 15+ (API 35+) có chứa thư viện mã gốc (**native `.so` libraries** cho kiến trúc 64-bit `arm64-v8a` / `x86_64` — rất hay gặp trong React Native, Flutter, Unity, SQLCipher, FFmpeg, ML Kit, SDK eKYC, hoặc SDK chữ ký số ví điện tử `Wallet ABC`) **bắt buộc phải hỗ trợ kích thước trang bộ nhớ 16 KB** thay vì chỉ 4 KB như trước đây.

#### Yêu cầu kỹ thuật cốt lõi

1. Biên dịch bằng **Android Gradle Plugin (AGP) >= 8.5.1** và **Android NDK >= r26** (khuyên dùng **NDK r27/r28+** mặc định căn chỉnh 16 KB).
2. Toàn bộ phân đoạn `LOAD` trong tệp ELF `.so` phải căn chỉnh theo bội số **16 KB (`2**14` = `16384` bytes = `0x4000`)**.
3. Trong APK/AAB, các tệp `.so` không nén phải căn lề 16 KB (không được dùng cờ `useLegacyPackaging = true` làm phá vỡ căn lề trừ khi hiểu rõ đánh đổi dung lượng).
4. Không viết cứng `PAGE_SIZE` hoặc `4096` trong mã C/C++ (phải gọi động `getpagesize()` / `sysconf(_SC_PAGESIZE)`).

#### 3 Cách QA tự kiểm chứng độc lập (Không chờ Play Console báo lỗi)

```bash
# Cách 1: Kiểm tra căn lề 16 KB cho APK xuất từ bundletool bằng zipalign (Android SDK Build-Tools 35+)
zipalign -c -P 16 -v 4 minishop-universal.apk

# Cách 2: Kiểm tra trực tiếp ELF LOAD alignment của từng thư viện .so (phải thấy align 2**14)
llvm-objdump -p lib/arm64-v8a/libwallet_crypto.so | grep LOAD
# Kỳ vọng: ... align 2**14   (nếu thấy align 2**12 tức là 4 KB -> FAIL!)

# Hoặc dùng readelf trên Linux/CI:
readelf -l lib/arm64-v8a/libwallet_crypto.so | grep -A 1 LOAD

# Cách 3: Chạy thật trên Emulator Android 15/16 ảnh hệ thống "16 KB Page Size"
adb shell getconf PAGE_SIZE
# Kỳ vọng đầu ra chính xác: 16384
```

- **Cách trực quan trong Android Studio:** Mở **Build → Analyze APK...** chọn file `.aab` / `.apk` của `MiniShop` → mở thư mục `lib/arm64-v8a/`. Android Studio bản mới hiển thị thẳng cột **Alignment** và tô cảnh báo đỏ cho bất kỳ file `.so` nào (kể cả của third-party SDK!) chưa đạt chuẩn 16 KB.

---

### Trụ cột 3: Mandatory Edge-to-Edge UI (API 35 & API 36)

Khi ứng dụng nhắm **`targetSdk >= 35`** chạy trên Android 15+, hệ điều hành **mặc định ép buộc chế độ Edge-to-Edge**: giao diện ứng dụng sẽ vẽ tràn toàn màn hình từ mép trên cùng (sau Status Bar và Camera Cutout) xuống tận mép dưới cùng (sau Gesture Navigation Pill hoặc thanh 3 nút điều hướng). Đến **Android 16 (`targetSdk 36`)**, cờ thoát tạm thời `windowOptOutEdgeToEdgeEnforcement` không còn tác dụng.

#### Các điểm "chết người" QA bắt buộc soi trên mọi màn hình `MiniShop`

| Vùng giao diện có rủi ro | Triệu chứng lỗi khi thiếu `WindowInsets` | Tổ hợp thiết bị/chế độ QA phải kiểm tra |
| :--- | :--- | :--- |
| **Top App Bar / Nút Back / Search Bar** | Nút quay lại (`←`) hoặc biểu tượng Giỏ hàng bị **Status Bar (giờ, pin, Wi-Fi)** hoặc **Camera Punch-Hole / Notch** đè lên, bấm không ăn | Máy có lỗ đục camera giữa (Pixel/Samsung), máy màn hình gập, và cả xoay ngang (**Landscape**) |
| **Bottom Navigation & Primary CTA** | Nút **`"Thanh toán qua Wallet ABC"`** hoặc thanh Tab Bar bị **thanh 3 nút Back/Home/Recents** che mất một nửa hoặc bị che hoàn toàn | **Bắt buộc test cả 2 chế độ điều hướng:** *Gesture Navigation* **VÀ** *3-Button Navigation* (rất nhiều QA chỉ test Gesture nên lọt lỗi 3-Button trên máy Samsung!) |
| **Modal Bottom Sheet & Keyboard (IME)** | Khi bấm ô nhập mã giảm giá (`WELCOME50`) hoặc OTP `Wallet ABC`, bàn phím ảo bật lên che kín nút `"Áp dụng"` / `"Xác nhận"` và không cuộn xuống được | Test với bàn phím Gboard bật/tắt liên tục, kiểm tra xử lý `WindowInsets.Type.ime()` |
| **Màu chữ Status Bar / Contrast** | Nền màn hình `MiniShop` màu trắng nhưng icon đồng hồ/pin trên Status Bar vẫn để màu trắng → mất hút không đọc được | Kiểm tra cả **Light Mode** và **Dark Mode** trên mọi màn hình (Home, Product Detail, Checkout, WebView) |

---

### Trụ cột 4: Data Safety Form, SDK Parity & Dual-Channel Account Deletion

#### 1. Data Safety Form & SDK Parity (100% Khớp Runtime)

Google Play yêu cầu nhà phát triển chịu trách nhiệm cho **mọi dữ liệu bị thu thập bởi cả mã nguồn của bạn lẫn toàn bộ third-party SDK nhúng trong `.aab`**.

- **Quy trình đối chiếu của QA:**
  1. Lấy danh sách toàn bộ SDK trong bản dựng release (`./gradlew app:dependencies --configuration releaseRuntimeClasspath`).
  2. Kiểm tra từng SDK nổi tiếng (Firebase Analytics, Crashlytics, Cloud Messaging, Google Ads/AdMob, AppsFlyer, SDK thanh toán `Wallet ABC`, SDK AI chat `MiniShop SupportBot`) xem nó thu thập gì: *Device or other IDs (Advertising ID, Android ID, Firebase Installation ID)*, *Crash logs*, *Diagnostics*, *App interactions*, *Purchase history*, *Personal info*.
  3. Bắt traffic mạng thực tế bằng Proxyman/Charles trên bản cài sạch (chú ý cấu hình cert debug hoặc test trên bản Staging tương đương) để xác nhận không có trường dữ liệu ẩn nào bị đẩy ra ngoài mà chưa khai báo.
  4. Đối chiếu từng ô trong **Play Console → App Content → Data Safety**:
     - Dữ liệu có được mã hóa khi truyền tải (**Encrypted in transit — HTTPS/TLS**) không? (Cấm gọi bất kỳ endpoint `http://` thô nào trong production!).
     - Khai báo đúng **Advertising ID (`com.google.android.gms.permission.AD_ID`)**: Nếu app/SDK có sử dụng Advertising ID cho quảng cáo/đo lường, phải khai báo trong Play Console; nếu không dùng (hoặc app có nhóm đối tượng trẻ em), phải gỡ bỏ quyền này bằng `tools:node="remove"` trong `AndroidManifest.xml`.

#### 2. Chính sách Xóa tài khoản Kép (Dual-Channel Account Deletion)

Khác với Apple chủ yếu kiểm tra bên trong app, **Google Play bắt buộc ứng dụng có tính năng tạo tài khoản phải hỗ trợ ĐỒNG THỜI 2 KÊNH**:

| Kênh xóa tài khoản | Yêu cầu bắt buộc của Google Play | Kiểm chứng độc lập bởi QA |
| :--- | :--- | :--- |
| **1. In-App Deletion** | Có đường dẫn rõ ràng ngay bên trong ứng dụng `MiniShop` (ví dụ: *Tài khoản → Cài đặt → Xóa tài khoản*), cho phép hoàn tất xóa mà không đẩy đi gọi hotline/gửi email thủ công | Thực hiện xóa thật một tài khoản test, xác minh đăng nhập lại báo không tồn tại, token & dữ liệu cá nhân bị xóa/ẩn danh |
| **2. Web Deletion URL (Công khai)** | Khai báo đường dẫn HTTPS công khai trên Play Console (ví dụ: `https://shop.minishop.test/account-deletion`) để người dùng **đã gỡ app khỏi máy** vẫn có thể gửi yêu cầu xóa tài khoản hoặc xóa một phần dữ liệu | Mở URL ở trình duyệt ẩn danh (không cần đăng nhập sẵn): trang trả về `200 OK`, hiển thị **tên app `MiniShop` & tên Developer khớp 100% Store Listing**, nêu rõ các bước xóa, loại dữ liệu nào bị xóa ngay và dữ liệu nào giữ lại theo luật (hóa đơn) kèm thời hạn lưu giữ |

---

### Trụ cột 5: Sensitive Permissions & Foreground Services

Google Play kiểm tra cực kỳ gắt gao các quyền nhạy cảm trong `AndroidManifest.xml` (kể cả quyền bị **merged âm thầm** từ thư viện bên thứ 3!).

#### Bảng rà soát quyền & thành phần Manifest dễ bị Reject nhất

| Quyền / Thuộc tính Manifest | Rủi ro chính sách (2025–2026) | Giải pháp chuẩn QA phải xác minh |
| :--- | :--- | :--- |
| **`android:exported`** | Thiếu khai báo rõ `true`/`false` trên Activity/Service/BroadcastReceiver có `<intent-filter>` → build fail hoặc cảnh báo bảo mật nghiêm trọng trên Pre-Launch Report | Mọi component nội bộ bắt buộc đặt `android:exported="false"`. Chỉ Launcher Activity và Deep Link Activity được `true` kèm kiểm tra chặt dữ liệu đầu vào (`Intent` validation). |
| **`READ_MEDIA_IMAGES` & `READ_MEDIA_VIDEO`** | **Chính sách Photo and Video Permissions siết chặt:** App không có mục đích cốt lõi là quản lý/chỉnh sửa thư viện ảnh (như `MiniShop` chỉ chọn ảnh đánh giá sản phẩm hoặc đổi avatar) **sẽ bị từ chối** nếu xin quyền đọc toàn bộ thư viện! | Yêu cầu Dev chuyển hoàn toàn sang **Android System Photo Picker** (`ActivityResultContracts.PickVisualMedia`), không cần xin quyền storage/media! Kiểm tra trong Merged Manifest không còn `READ_MEDIA_IMAGES` lọt vào từ SDK chọn ảnh cũ. |
| **`ACCESS_BACKGROUND_LOCATION`** | Quyền bị kiểm duyệt khắt khe nhất của Google Play; tỉ lệ reject > 80% nếu không chứng minh được tính năng cốt lõi bắt buộc theo dõi ngầm | `MiniShop` tìm cửa hàng gần nhất chỉ dùng **Foreground Location** (`ACCESS_COARSE_LOCATION` / `ACCESS_FINE_LOCATION`). Nếu có app tài xế giao hàng thực sự cần chạy ngầm, phải chuẩn bị **Prominent Disclosure** (hộp thoại giải thích riêng trước system prompt) + **Video Demo** nộp Play Console. |
| **`SCHEDULE_EXACT_ALARM` / `USE_EXACT_ALARM`** | Chỉ cho phép ứng dụng đồng hồ báo thức hoặc lịch; app TMĐT dùng để nhắc Flash Sale sẽ bị từ chối | Chuyển sang **Firebase Cloud Messaging (FCM)** hoặc `WorkManager` / inexact alarms; kiểm tra không còn quyền này trong Merged Manifest. |
| **Foreground Services (`foregroundServiceType`)** | Từ Android 14/15/16, mọi Foreground Service bắt buộc khai báo đúng loại (`dataSync`, `mediaPlayback`, `location`, `connectedDevice`, `shortService`...) và nộp **Foreground Service Declaration** kèm video chứng minh trên Play Console | Cấm lạm dụng FGS chỉ để giữ socket/push sống ngầm! Kiểm tra đặc biệt giới hạn **6 giờ trong 24 giờ** đối với loại `dataSync` trên Android 15+ (hết giờ hệ thống gọi `onTimeout()` → nếu app không tự `stopSelf()` sẽ **crash `RemoteServiceException`**!). |
| **`QUERY_ALL_PACKAGES`** | Bị cấm tuyệt đối cho app thông thường (kể cả để kiểm tra máy đã cài app ví `Wallet ABC` hay chưa!) | Thay thế bằng thẻ `<queries>` khai báo đúng `<package android:name="com.walletabc.app" />` hoặc `<intent>` scheme cụ thể. |

> [!IMPORTANT]
> **Kỹ thuật QA bắt "quyền ma" (Phantom Permissions):** Rất nhiều lần Dev khẳng định *"Mình không hề xin `READ_MEDIA_IMAGES` hay `ACCESS_FINE_LOCATION`!"*, nhưng thực tế một SDK bên thứ 3 lại tự chèn vào lúc đóng gói `.aab`. QA hãy mở **APK Analyzer → `AndroidManifest.xml` (Merged)** trên chính bản release `.aab` cuối cùng để kiểm tra **danh sách `<uses-permission>` thật sự** sẽ gửi lên Google!

---

### Trụ cột 6: Closed Testing (12 Testers × 14 Ngày Liên tục) cho Tài khoản Cá nhân

Với các **tài khoản Google Play Developer cá nhân (Personal Accounts)** tạo mới (từ 13/11/2023 trở đi), Google Play **khóa chức năng phát hành Production** cho đến khi ứng dụng hoàn tất bài kiểm tra **Closed Testing**:

- **Điều kiện tối thiểu:** Ít nhất **12 testers đã opt-in liên tục trong 14 ngày không gián đoạn** trên **Closed Testing Track**.

#### 5 Sai lầm khiến bộ đếm bị reset hoặc bị từ chối ở bước *Apply for Production*

1. **Dùng nhầm Internal Testing Track:** Internal Testing rất tiện cho QA nội bộ, nhưng **tuyệt đối KHÔNG tính ngày** cho yêu cầu 12 testers × 14 ngày! Phải phát hành lên **Closed Testing Track** (tạo danh sách email testers và chia sẻ link opt-in chính thức).
2. **Tuyển vừa khít đúng 12 người:** Chỉ cần ngày thứ 11 có 1 người lỡ bấm *Leave the program* (opt-out) hoặc gỡ tài khoản Google → số tester tụt xuống 11 → rủi ro mất toàn bộ chuỗi ngày! **Quy tắc thực chiến:** Luôn tuyển **15–18 testers dự phòng**.
3. **Tester chỉ bấm link Opt-in nhưng không cài và không mở app:** Hệ thống của Google đánh giá mức độ **tương tác thật (Real Engagement)**. Hãy hướng dẫn nhóm tester cài đặt từ link Play Store, mở ứng dụng `MiniShop` trải nghiệm thực tế nhiều ngày trong suốt 2 tuần và gửi phản hồi (email/form/Play Console private feedback).
4. **Không đẩy bất kỳ bản cập nhật nào trong 14 ngày:** Nếu trong 14 ngày không có vòng lặp cải thiện nào, bộ phận xét duyệt Production dễ nghi ngờ đó là thử nghiệm hình thức. Hãy ghi nhận góp ý thật từ tester (dù nhỏ về UI/performance), phát hành thêm **1–2 bản cập nhật mới** trên Closed Track và ghi log rõ những gì đã cải thiện.
5. **Trả lời qua loa bảng câu hỏi *Apply for Production*:** Sau đủ 14 ngày, Google sẽ hỏi về cách bạn tuyển tester, loại phản hồi nhận được, lỗi đã khắc phục và tiêu chí sẵn sàng Production. QA nên chuẩn bị sẵn **Closed Testing Summary Report** súc tích, số liệu trung thực để đội Release điền vào đơn.

---

### Trụ cột 7: Android Vitals Bad Behavior Thresholds, Pre-Launch Report & Staged Rollout

Phát hành được lên Google Play mới chỉ là một nửa chặng đường. Google Play sử dụng **Android Vitals** để quyết định thứ hạng tìm kiếm, đề xuất ứng dụng và thậm chí hiển thị **biểu ngữ cảnh báo đỏ công khai** ngay dưới nút Cài đặt (*"Dữ liệu gần đây từ các thiết bị tương tự cho thấy ứng dụng này có thể ngừng hoạt động trên thiết bị của bạn"*) nếu ứng dụng vượt ngưỡng xấu!

#### Bảng Ngưỡng Android Vitals Bad Behavior Thresholds

| Chỉ số Android Vitals | Ngưỡng Tổng thể (Overall Threshold) | Ngưỡng Theo từng dòng máy (Per-Device Threshold) | Mục tiêu Nội bộ QA nên đặt (Internal SLO) | Hậu quả nếu vượt ngưỡng trên Google Play |
| :--- | :---: | :---: | :---: | :--- |
| **User-perceived Crash Rate** | **`< 1.09%`** phiên hằng ngày | **`< 8.00%`** trên từng dòng máy | **`< 0.50%`** Overall / `< 2.00%` Per-device | Giảm hiển thị tìm kiếm & cảnh báo đỏ trên Store Listing của dòng máy đó |
| **User-perceived ANR Rate** *(treo UI > 5 giây)* | **`< 0.47%`** phiên hằng ngày | **`< 8.00%`** trên từng dòng máy | **`< 0.20%`** Overall / `< 1.50%` Per-device | Phạt xếp hạng nặng nhất trên Play Store (ANR gây ức chế cực cao) |
| **Excessive Wakeups** | `< 10` non-wakeup alarms/giờ | — | `< 3` wakeups/giờ | Hệ thống bóp nền (App Standby Buckets), người dùng gỡ app vì hao pin |
| **Stuck Partial Wake Locks** | `< 0.10%` phiên giữ wake lock nền > 1 giờ | — | `0.00%` | Cảnh báo tiêu thụ pin bất thường trong Play Console |
| **Slow Cold Start (> 5s) & Frozen Frames (> 700ms)** | Theo dõi liên tục theo nhóm thiết bị RAM thấp/cao | — | Cold Start `< 2.0s` trên máy tầm trung | Tỉ lệ bỏ ứng dụng (uninstall rate) tăng vọt ngay lần mở đầu |

#### Đọc kỹ Pre-Launch Report (Firebase Test Lab Robo Crawl) trước khi Promote

Mỗi khi bạn tải `.aab` lên Internal hoặc Closed Testing Track, Google tự động chạy **Robo Crawler** trên cụm điện thoại Android thật (Samsung Galaxy, Google Pixel, Xiaomi, thiết bị Android 13–16). QA **bắt buộc** đọc hết 4 mục trong **Pre-Launch Report** trước khi bấm Promote lên Production:

1. **Stability (Crash & ANR):** Xem stack trace và video quay lại đúng màn hình Robo bị crash (đặc biệt nhớ cung cấp **Test Account credentials** trong mục *Pre-Launch Report Settings* để Robo đăng nhập được sâu vào các màn hình bên trong `MiniShop`, thay vì chỉ quanh quẩn ở trang Login!).
2. **Performance:** Soi biểu đồ thời gian khởi động, sử dụng CPU/Memory/Network trên từng thiết bị tầm trung.
3. **Accessibility:** Bắt ngay các nút bấm quá nhỏ (`< 48dp × 48dp`), độ tương phản chữ/nền thấp (`< 4.5:1`), thiếu `contentDescription` cho icon nút Giỏ hàng / Xóa sản phẩm.
4. **Security & Trust:** Kiểm tra cảnh báo lộ API Key hardcoded, lỗi `WebView` bỏ qua SSL (`onReceivedSslError` gọi `handler.proceed()`), component `exported="true"` không bảo vệ, hay thuật toán mã hóa yếu (`ECB` mode / `MD5`).

#### Quy trình Staged Rollout Gate (`5% → 20% → 50% → 100%`)

```mermaid
flowchart LR
    R5["Rollout 5%\n(Theo doi 24h)"] -->|"Crash < 0.8% & ANR < 0.35%\n0 Lỗi Thanh toan Wallet ABC"| R20["Rollout 20%\n(Theo doi 24-48h)"]
    R20 -->|"Vitals Xanh & Feedback On"| R50["Rollout 50%\n(Theo doi 24h)"]
    R50 -->|"Vitals Xanh"| R100["Full Rollout 100%\n(Hoan tat Release)"]
    R5 -->|"Vuot nguong / Bug P0"| HALT["HALT ROLLOUT NGAY\n(Sua Hotfix -> Tang versionCode -> Release lai)"]
    R20 -->|"Vuot nguong / Bug P0"| HALT
    R50 -->|"Vuot nguong / Bug P0"| HALT
```

> [!NOTE]
> **Không thể Rollback bản cài trên Google Play:** Khi bấm **Halt Rollout**, Google Play chỉ ngừng phân phối bản mới tới phần trăm người dùng còn lại — **không thể tự động hạ cấp** cho những người đã lỡ cập nhật. Để cứu người dùng bị ảnh hưởng, đội ngũ bắt buộc phải phát hành một bản **Hotfix mới có `versionCode` cao hơn**. Đây là lý do bước `5%` đầu tiên cực kỳ sống còn!

---

## 3. So sánh nhanh: Apple App Store vs Google Play Store (12 Tiêu chí cốt lõi cho QA)

| # | Tiêu chí kiểm định | Apple App Store (iOS / iPadOS) | Google Play Store (Android) |
| :-: | :--- | :--- | :--- |
| 1 | **Định dạng đóng gói** | `.ipa` (Archive từ Xcode) | **`.aab`** (Android App Bundle + Play App Signing) |
| 2 | **Trọng tâm kiểm duyệt** | Human Review thủ công sâu (iPad + NAT64 + Sandbox) + Automated Manifest Check | Automated Policy/Static Scan + Firebase Robo Pre-Launch Report + Human Review khi có cờ nhạy cảm |
| 3 | **Thời gian duyệt trung bình** | Thường 12–48 giờ (nhanh và đều sau lần đầu) | Vài giờ đến 3–7 ngày (app mới hoặc đụng quyền nhạy cảm có thể lâu hơn) |
| 4 | **Mức độ rủi ro khi vi phạm** | Thường Reject bản build để sửa và trao đổi qua Resolution Center | Có thể **Suspend App** vĩnh viễn hoặc **Terminate Developer Account** nếu vi phạm nặng/lặp lại |
| 5 | **Yêu cầu Phiên bản OS/SDK** | Build bằng Xcode & iOS SDK mới nhất theo thông báo hằng năm của Apple | **`targetSdk >= 36`** (app mới/update) và tối thiểu `>= 35` cho app hiện hữu; cộng thêm **16 KB Page Size** & **Edge-to-Edge** |
| 6 | **Khai báo Quyền riêng tư** | `PrivacyInfo.xcprivacy` (Required Reason APIs) + SDK Signatures + App Privacy Nutrition Labels | **Data Safety Form** (phải bao gồm toàn bộ SDK) + khai báo `AD_ID` + Privacy Policy URL |
| 7 | **Tracking quảng cáo** | Bắt buộc **ATT Prompt** (`NSUserTrackingUsageDescription`), cấm Dark Patterns | Tuân thủ Google Play Families/Ads Policy, tôn trọng **Delete Advertising ID** (`0000...`) ở mức OS |
| 8 | **Xóa tài khoản (Account Deletion)** | Bắt buộc **In-App Account Deletion** + cảnh báo hủy Apple Subscription + revoke SIWA (5.1.1(v)) | Bắt buộc **CẢ HAI**: **In-App Account Deletion** + **Web Deletion URL công khai** |
| 9 | **Đăng nhập bên thứ 3** | Bắt buộc **Sign in with Apple** ngang hàng nếu có Google/Facebook Login (4.8) | Không ép buộc một nhà cung cấp cụ thể (khuyên hỗ trợ Credential Manager / Passkeys) |
| 10 | **Thanh toán Hàng số vs Hàng vật lý** | Hàng số bắt buộc **StoreKit 2 IAP**; hàng vật lý (`MiniShop` + `Wallet ABC`) dùng external payment | Hàng số bắt buộc **Google Play Billing** (trừ User Choice Billing tại thị trường đủ điều kiện); hàng vật lý dùng external payment |
| 11 | **Yêu cầu Pre-Release Testing** | TestFlight Internal/External (không ép số người tối thiểu để lên Store) | Tài khoản cá nhân bắt buộc **Closed Testing: 12 Testers × 14 ngày liên tục** |
| 12 | **Giám sát & Phát hành từng phần** | **Phased Release** (7 ngày cố định: `1%→2%→5%→10%→20%→50%→100%`, Pause được 30 ngày) | **Staged Rollout** tùy chỉnh linh hoạt (`5%→20%→50%→100%`, Halt bất cứ lúc nào) + cổng phạt **Android Vitals** (`Crash < 1.09%`, `ANR < 0.47%`) |

---

## 4. Top 10 Lý do Reject / Suspend Phổ biến Nhất trên Google Play

| # | Nhóm vi phạm Google Play Policy | Triệu chứng / Nguyên nhân thực tế | Cách QA phòng chặn triệt để |
| :-: | :--- | :--- | :--- |
| 1 | **Data Safety Discrepancy** | Ứng dụng hoặc SDK (Analytics/Ads/Crashlytics) gửi Device ID, Location, Email ra ngoài nhưng Data Safety Form khai không thu thập hoặc không khai báo chia sẻ cho bên thứ 3 | Kiểm tra danh sách dependency + bắt packet runtime, rà lại Data Safety trước mọi đợt nâng cấp SDK |
| 2 | **Photo & Video Permissions Abuse (`READ_MEDIA_IMAGES`)** | Giữ quyền đọc toàn bộ ảnh chỉ để chọn 1 ảnh avatar/review sản phẩm `MiniShop` thay vì dùng Photo Picker | Soi Merged `AndroidManifest.xml`, ép chuyển sang `PickVisualMedia` và dùng `tools:node="remove"` nếu SDK cũ kéo quyền vào |
| 3 | **Missing Web Deletion URL / Broken Account Deletion** | Có nút xóa trong app nhưng thiếu Web Deletion URL, hoặc link web lỗi `404` / bắt phải mở app mới xóa được / thiếu tên app khớp Store Listing | Test mở Web Deletion URL bằng trình duyệt ẩn danh (không đăng nhập), đối chiếu đủ nội dung bắt buộc |
| 4 | **Target API Level / 16 KB Page Size Non-Compliance** | Build `.aab` còn dùng `targetSdk` cũ hoặc nhúng thư viện `.so` biên dịch bằng NDK cũ chỉ căn lề 4 KB | Chạy `zipalign -c -P 16` & `llvm-objdump` ngay trong CI; test trên Emulator 16 KB Page Size |
| 5 | **Foreground Service & Background Location Violation** | Khai báo sai `foregroundServiceType` (hoặc thiếu Declaration trên Play Console), xin vị trí nền mà không có Prominent Disclosure & Video Demo | Rà mọi `<service>` trong Merged Manifest; kiểm tra thật xem tính năng có thể dùng `WorkManager` / Foreground Location thay thế không |
| 6 | **Deceptive Metadata / Impersonation / Keyword Stuffing** | Icon hoặc tên app nhái thương hiệu khác, nhồi nhét từ khóa lặp trong mô tả ngắn, dùng screenshot sai sự thật hoặc chứa từ ngữ cam kết không kiểm chứng | Rà soát Store Listing (Title, Short/Full Description, Feature Graphic, Screenshots) sạch, trung thực, không nhắc `"iOS"` / `"App Store"` |
| 7 | **Broken Functionality / Crash on Launch** | Robo Crawl hoặc Reviewer mở app bị crash ngay, màn hình trắng, hoặc tài khoản test cung cấp trong *App Access* không đăng nhập được | Đọc **Pre-Launch Report** 100% trước khi Promote; luôn cấu hình **App Access credentials** cập nhật trong Play Console |
| 8 | **Google Play Billing Violation (Digital Goods)** | Bán gói hội viên số `MiniShop Plus` trong app Android bằng ví `Wallet ABC` mà không tích hợp **Google Play Billing** (khi không thuộc diện ngoại lệ hợp lệ) | Tách bạch hoàn toàn SKU hàng vật lý (`Wallet ABC`) vs SKU hàng số (Play Billing) giống kỷ luật phía iOS |
| 9 | **Security Vulnerabilities in Pre-Launch Report** | Lộ Secret/API Key trong file `strings.xml`/DEX, `WebView` chấp nhận mọi SSL certificate lỗi, `exported="true"` không bảo vệ Deep Link/Provider | Quét secret bằng Gitleaks, rà tab **Security & Trust** của Pre-Launch Report tới khi về `0` cảnh báo High/Critical |
| 10 | **Incomplete Closed Testing (Personal Accounts)** | Bấm *Apply for Production* khi 12 testers chỉ opt-in lấy lệ không tương tác, hoặc không có bản cập nhật cải thiện nào sau 14 ngày | Tuyển 15–18 testers thật, duy trì tương tác đều đặn suốt 14 ngày và đẩy tối thiểu 1–2 bản build cải tiến có ghi nhận feedback |

---

## 5. Pre-Submission QA Sign-Off Checklist (25 mục Copy-Paste)

QA Engineer copy nguyên khối checklist dưới đây vào ticket Release Android trước khi gửi lên Google Play Console:

```markdown
### Google Play Pre-Submission QA Sign-Off — MiniShop Android (vX.Y.Z / versionCode NNN)

#### A. Target SDK, Native 16 KB & Edge-to-Edge (6 mục)
- [ ] 01. Signed AAB & Versioning: Đóng gói dạng `.aab` ký bằng Upload Key (Play App Signing), `versionCode` tăng mới, ProGuard/R8 mapping file đã đính kèm để giải mã crash.
- [ ] 02. Target API Level: `targetSdk >= 36` (Android 16) cho bản cập nhật mới; đã chạy Regression đầy đủ Behavior Changes của Android 15/16.
- [ ] 03. 16 KB Page Size Alignment: Toàn bộ file `.so` (app + SDKs) đạt căn chỉnh `align 2**14` (xác minh bằng APK Analyzer / `zipalign -c -P 16` / `llvm-objdump`).
- [ ] 04. 16 KB Emulator Smoke Test: Chạy thực tế trên Emulator 16 KB (`adb shell getconf PAGE_SIZE` = `16384`), 0 crash ở native modules & SDK `Wallet ABC`.
- [ ] 05. Mandatory Edge-to-Edge UI: Đã kiểm tra toàn bộ màn hình chính trên cả **Gesture Navigation** & **3-Button Navigation** + **Landscape** + **Dark/Light Mode** (không bị Status Bar/Cutout/Nav Bar đè nút).
- [ ] 06. Keyboard (IME) & Large Screen Insets: Bàn phím bật lên không che ô nhập/CTA; bố cục trên máy tính bảng/màn hình gập (`sw >= 600dp`) hiển thị hợp lý.

#### B. Privacy, Data Safety & Account Deletion (6 mục)
- [ ] 07. Data Safety Form vs Runtime Parity: Đối chiếu danh sách dependencies & traffic mạng khớp 100% mục Data Safety (bao gồm toàn bộ SDK Analytics, Crashlytics, Ads, Chat).
- [ ] 08. Encryption in Transit: 100% API/WebView/CDN chạy `HTTPS/TLS`, không dùng `android:usesCleartextTraffic="true"` trên bản Production.
- [ ] 09. Advertising ID (`AD_ID`): Khai báo chính xác việc dùng hoặc không dùng `AD_ID` trên Play Console; tôn trọng trạng thái xóa Advertising ID của người dùng.
- [ ] 10. In-App Account Deletion: Khởi tạo & hoàn tất xóa thật tài khoản ngay trong `MiniShop`, thu hồi JWT/FCM token, đăng nhập lại báo không tồn tại.
- [ ] 11. Web Account Deletion URL: Mở ở trình duyệt ẩn danh trả `HTTPS 200 OK`, có tên app `MiniShop` & Developer khớp Store Listing, nêu rõ chính sách lưu giữ hóa đơn.
- [ ] 12. Privacy Policy URL: URL công khai HTTPS `200 OK`, nội dung nhất quán hoàn toàn với Data Safety Form.

#### C. Permissions, Manifest & Billing (6 mục)
- [ ] 13. Merged Manifest Audit: Đã mở APK Analyzer kiểm tra Merged `AndroidManifest.xml`, không có "quyền ma" rò rỉ từ SDK bên thứ 3.
- [ ] 14. `android:exported` Hygiene: Mọi component nội bộ đặt `android:exported="false"`; Deep Link Activity có kiểm soát dữ liệu Intent an toàn.
- [ ] 15. Photo Picker (Zero `READ_MEDIA_IMAGES`): Chọn ảnh đánh giá/avatar sử dụng System Photo Picker (`PickVisualMedia`), không xin quyền đọc toàn bộ thư viện media.
- [ ] 16. Sensitive Permissions & FGS Declaration: Không xin thừa `ACCESS_BACKGROUND_LOCATION` / `SCHEDULE_EXACT_ALARM` / `QUERY_ALL_PACKAGES`; mọi Foreground Service có đúng `foregroundServiceType` và đã khai báo Play Console.
- [ ] 17. Billing vs External Payment Separation: Hàng vật lý thanh toán qua `Wallet ABC` tách bạch; mọi gói số (`MiniShop Plus`) đi qua Google Play Billing và đã test License Testers (Purchase, Cancel, Restore, Refund).
- [ ] 18. App Access (Demo Credentials): Đã cấu hình tài khoản review `reviewer.demo@minishop.test` không chặn Geo-IP/OTP cứng trong Play Console -> App Content -> App Access.

#### D. Testing Tracks, Pre-Launch Report & Rollout Gate (7 mục)
- [ ] 19. Closed Testing Gate (Personal Account): Đủ tối thiểu 12 testers (khuyên 15–18 dự phòng) opt-in & tương tác liên tục 14 ngày trên Closed Testing Track kèm bằng chứng cải tiến.
- [ ] 20. Pre-Launch Report — Stability: 0 Crash, 0 ANR trên toàn bộ thiết bị Robo Crawl (đã cấu hình login credentials cho Robo).
- [ ] 21. Pre-Launch Report — Security & Trust: 0 cảnh báo mức High/Critical (không lộ key, không SSL WebView bypass, không lỗi crypto).
- [ ] 22. Pre-Launch Report — Accessibility: Đã xử lý các lỗi chạm mục tiêu `< 48dp`, độ tương phản thấp và thiếu `contentDescription` ở màn hình trọng yếu.
- [ ] 23. Store Listing & Metadata Hygiene: Ảnh chụp màn hình, Feature Graphic, mô tả, What's New khớp 100% UI thật, không nhắc `"iOS"` / `"App Store"`, đúng Content Rating (IARC).
- [ ] 24. Staged Rollout Plan: Bắt đầu ở mức **`5%`** (theo dõi 24h) → `20%` → `50%` → `100%`, không nhảy thẳng `100%` cho bản nâng cấp lớn.
- [ ] 25. Android Vitals & Halt Criteria: Đã thống nhất ngưỡng dừng khẩn cấp (Halt Rollout ngay nếu Crash Rate >= `0.8%`, ANR Rate >= `0.35%` hoặc lỗi thanh toán `Wallet ABC`).
```

---

## 6. Tóm tắt & Bài học Thực chiến (Summary)

1. **Bốn chữ ký kỹ thuật của Google Play 2025–2026:** **`targetSdk 36`**, **16 KB Page Size**, **Mandatory Edge-to-Edge**, và **System Photo Picker** là 4 hạng mục kỹ thuật gây gãy build và hỏng UI nhiều nhất — QA cần kiểm chứng tự động ở CI và test thật trên cả *3-Button Navigation* lẫn *16 KB Emulator*.
2. **Bảo vệ sinh mạng tài khoản Developer:** Soi kỹ **Merged `AndroidManifest.xml`** để chặn quyền ma từ SDK, đối chiếu **Data Safety Form** khớp 100% runtime và duy trì đủ **Dual-Channel Account Deletion** (In-App + Web URL) giúp tránh xa nguy cơ bị Suspend app vĩnh viễn.
3. **Không bao giờ bỏ qua Pre-Launch Report & Staged Rollout:** Hãy xem **Pre-Launch Report** là đội quân test miễn phí trên máy thật nhiều hãng trước khi ra Production, và giữ kỷ luật **Staged Rollout `5% → 20% → 50% → 100%`** dưới ngưỡng bảo vệ **Android Vitals (`Crash < 1.09%`, `ANR < 0.47%`)**.
4. **Liên kết tự động hóa:** Các quy tắc kiểm tra `PrivacyInfo.xcprivacy`, `targetSdk`, `16 KB alignment`, `Edge-to-Edge`, `Data Safety` và `Android Vitals` đều đã được mô hình hóa thành bộ kiểm định tự động chạy thật trong [`lab/compliance-checker.mjs`](../lab/compliance-checker.mjs) — giúp đội ngũ QA biến lý thuyết Store Compliance thành Quality Gate chạy trong vài giây trên CI.

---

**Điều hướng tài liệu:**
[← Chương 06: Đạt chuẩn Apple App Store Review](../06-apple-app-store-compliance/README.md) | [Trang chủ Repository](../README.md) | [Chương 08: Ma trận Thiết bị & Ngân hàng Test Case Tổng hợp →](../08-device-matrix-and-test-case-bank/README.md)
