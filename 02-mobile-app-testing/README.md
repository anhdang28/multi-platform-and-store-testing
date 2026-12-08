# Chương 2: Kiểm thử Ứng dụng Mobile (Native & Hybrid: iOS & Android)

> [!IMPORTANT]
> Người dùng không sử dụng **MiniShop** trong phòng lab có Wi-Fi cáp quang ổn định. Họ mua hàng khi đang bước vào thang máy mất sóng, vừa nghe cuộc gọi đến, vừa đổi từ Wi-Fi sang 5G, vừa mở mã OTP từ SMS để xác nhận thanh toán **Wallet ABC**. Kiểm thử ứng dụng Mobile thực chiến đòi hỏi QA phải mô phỏng trọn vẹn sự hỗn loạn của thế giới thực: kiến trúc đa tầng, gián đoạn liên tục, mạng chập chờn, cạm bẫy màn hình/bàn phím và vòng đời cài đặt–nâng cấp dữ liệu.

---

## 1. Kiến trúc Ứng dụng Mobile & Các "Điểm Gãy" Đặc Thù

Không phải mọi ứng dụng cài từ App Store hay Google Play đều được xây dựng giống nhau. Hiểu kiến trúc giúp QA chĩa mũi nhọn kiểm thử đúng vào nơi dễ phát sinh lỗi nhất trên **MiniShop iOS** và **MiniShop Android**.

```mermaid
flowchart LR
    subgraph Native["Native (Swift / Kotlin)"]
        N1["UIKit / SwiftUI / Compose"] --> N2["OS Native APIs"]
    end

    subgraph Cross["Cross-Platform (Flutter / React Native)"]
        C1["Dart Impeller / JS Bundle"] --> C2["Platform Channel / JSI Bridge"]
        C2 --> C3["Native SDKs (Camera, Biometrics)"]
    end

    subgraph Hybrid["Hybrid / Embedded WebView"]
        H1["HTML / CSS / JS (VD: Cong thanh toan Wallet ABC)"] --> H2["WKWebView / Android WebView"]
        H2 --> H3["JS-Native Bridge & Cookie Store"]
    end
```

### Bảng so sánh: Mỗi kiến trúc hay vỡ ở đâu? (Where Each Breaks!)

| Kiến trúc | Công nghệ tiêu biểu | Ưu điểm vận hành | Những "điểm gãy" QA phải săn lỗi |
| :--- | :--- | :--- | :--- |
| **Native** | Swift / SwiftUI (iOS), Kotlin / Jetpack Compose (Android) | Hiệu năng mượt, bám sát chuẩn OS mới nhất (Dynamic Island, Edge-to-Edge) | Hành vi **lệch nhau giữa 2 nền tảng** (parity bug): iOS có validation mã voucher nhưng Android quên; logic làm tròn tiền tệ khác nhau giữa Swift `Decimal` và Kotlin `BigDecimal` |
| **Cross-Platform** | Flutter (Skia/Impeller), React Native (Hermes/JSI) | Chung phần lớn codebase, ra mắt tính năng nhanh | **Bridge/Plugin mismatch** khi nâng cấp OS mới (camera/biometric plugin crash); lỗi font chữ tiếng Việt/emoji trên engine vẽ riêng; giật khung hình (shader compilation jank) khi cuộn danh sách dài; lỗi bàn phím & Autofill OTP hoạt động không chuẩn như Native |
| **Hybrid & Embedded WebView** | Capacitor, Cordova, hoặc màn hình `WKWebView` / `Android WebView` nhúng cổng **Wallet ABC** | Cập nhật nội dung web nhanh mà không cần duyệt Store | **Cookie/Session không đồng bộ** giữa Native và WebView; bấm nút Back cứng trên Android thoát thẳng khỏi màn hình thanh toán thay vì lùi trang web; bàn phím ảo che ô nhập OTP bên trong WebView; tải trắng trang khi thiết bị chạy Android System WebView bản quá cũ; mất hỗ trợ `window.open` / Deep Link chuyển sang app ngân hàng |

> [!TIP]
> Ngay cả các ứng dụng Native hoàn toàn như **MiniShop** vẫn thường nhúng **WebView** cho trang Chính sách bảo mật, Chương trình Flash Sale, hoặc cổng thanh toán 3D-Secure của **Wallet ABC**. Hãy luôn hỏi lập trình viên: *"Màn hình nào là Native, màn hình nào là WebView?"* để thiết kế kịch bản test cookie, session timeout và nút Back phù hợp.

---

## 2. Ma trận Kiểm thử Gián đoạn (Interruption Testing Matrix)

Ứng dụng Mobile liên tục bị các sự kiện ở tầng hệ thống cắt ngang. Kịch bản vàng của QA là kích hoạt sự kiện gián đoạn **đúng thời điểm giao dịch đang xử lý (in-flight)** — ví dụ ngay khi người dùng bấm nút **"Xác nhận thanh toán"** trên MiniShop.

| Tác nhân gián đoạn | Kịch bản kiểm thử thực chiến (MiniShop ↔ Wallet ABC) | Điểm kiểm chứng (Oracle) |
| :--- | :--- | :--- |
| **Cuộc gọi thoại / VoIP (CallKit / ConnectionService)** | Đang ở bước xác nhận đơn hàng hoặc đang xem livestream sản phẩm thì có cuộc gọi GSM/VoIP đến; thử cả 2 nhánh: **Từ chối (Decline)** và **Nghe máy 30 giây rồi cúp** | Audio livestream tự động tạm dừng (pause) khi nghe máy và không tự hét toáng lên khi kết thúc; trạng thái giỏ hàng/checkout không bị mất; giao dịch thanh toán không bị gửi lặp 2 lần |
| **SMS OTP & AutoFill** | Chờ mã OTP xác thực giao dịch **Wallet ABC** gửi qua SMS; chạm vào gợi ý OTP trên thanh bàn phím (`textContentType = .oneTimeCode` / Android SMS Retriever) | Tự điền chính xác đủ 6 chữ số (không cắt thiếu số, không điền đúp 2 lần khi người dùng bấm nhanh); đồng hồ đếm ngược 60s vẫn chạy chuẩn theo thời gian thực |
| **Push Notification Tap (Cold / Warm / Foreground)** | Chạm vào thông báo "Đơn hàng MS-2048 đang giao" ở 3 trạng thái: **Cold Start** (app đã tắt hẳn), **Warm Start** (app đang nền), **Foreground** (đang mở app); và khi người dùng đã **Logout / Đổi tài khoản B** | Điều hướng đúng tới chi tiết đơn `MS-2048` ở cả Cold và Warm Start; nếu đã đổi sang tài khoản B thì **tuyệt đối không mở được đơn của tài khoản A** (chặn lỗ hổng rò rỉ dữ liệu!) |
| **Báo thức (Alarm) / Đồng hồ đếm ngược** | Chuông báo thức hệ thống reo khi người dùng đang quay video đánh giá sản phẩm hoặc đang quét mã QR | Phiên ghi hình/camera tạm dừng hoặc kết thúc an toàn không làm hỏng file video; quay lại màn hình không bị đen khung camera |
| **Cảnh báo Pin yếu (Low-Battery 20% / 10% Popup)** | Hộp thoại hệ thống pin yếu 20% / 10% bật lên đè giữa màn hình (đặc biệt trên iOS) khi đang điền form địa chỉ hoặc thanh toán | Sau khi bấm "Đóng" / "Bật chế độ nguồn điện thấp", bàn phím và con trỏ nhập liệu hoạt động bình thường; các popup modal đang mở không bị đóng oan |
| **Sinh trắc học Cancel / Lockout** | Bấm thanh toán qua **Wallet ABC** bằng Face ID/Vân tay → bấm **Cancel**; hoặc cố tình nhập sai vân tay 5 lần dẫn tới khóa sinh trắc tạm thời (Biometric Lockout) | Không kẹt màn hình loading vô tận; hiển thị mượt mà phương án dự phòng (**Fallback về mã PIN Wallet ABC hoặc mật khẩu đăng nhập**) |

---

## 3. Kiểm thử Mạng Hỗn loạn & Khả năng Chịu lỗi Offline (Network Chaos & Offline Resilience)

Mạng di động không chỉ có hai trạng thái "Có mạng" và "Mất mạng". Các lỗi chết người nhất trên thực tế xảy ra ở vùng xám: mạng chậm cực độ, rớt gói tin, chuyển mạng giữa chừng và Captive Portal.

### 3.1. Sơ đồ chống Trừ tiền hai lần khi Mạng rớt giữa chừng (`POST /orders`)

Đây là kịch bản kinh điển nhất của thương mại điện tử và ví điện tử: yêu cầu tạo đơn hàng & trừ tiền đã tới được máy chủ, nhưng phản hồi HTTP 200 bị rơi mất khi người dùng bước vào thang máy.

```mermaid
sequenceDiagram
    participant App as MiniShop App
    participant API as MiniShop API
    participant Wallet as Wallet ABC

    Note over App: Sinh UUID duy nhat cho lan thanh toan
    App->>API: POST /api/v1/orders (Header: Idempotency-Key = key-8821)
    API->>Wallet: Tru tien 500.000 VND (ref: key-8821)
    Wallet-->>API: 200 OK (Giao dich thanh cong)
    API--xApp: Mat ket noi (Timeout / Airplane Mode)

    Note over App: User bam "Thu lai" sau khi co song 5G
    App->>API: POST /api/v1/orders (Cung Idempotency-Key = key-8821)
    Note over API: Phat hien key-8821 da xu ly thanh cong
    API-->>App: 200 OK (Tra ve don hang cu, KHONG tru tien lan 2)
```

### 3.2. Các kịch bản Mạng Hỗn loạn bắt buộc phải kiểm thử

1. **Chuyển đổi mạng nóng (Network Handoff — Wi-Fi ↔ 5G ↔ 3G ↔ Offline):**
   - Đang tải danh sách sản phẩm hoặc đang tải ảnh lên thì tắt Wi-Fi để máy nhảy sang 5G/4G. Kiểm tra kết nối socket/HTTP có tự tái thiết lập mượt mà không, hay kẹt spinner xoay mãi mãi (vì thiếu timeout cấu hình hợp lý trên HTTP client).
2. **Captive Portal Wi-Fi (Quán cà phê / Sân bay / Khách sạn):**
   - Thiết bị đã báo biểu tượng sóng Wi-Fi đầy vạch, nhưng mọi yêu cầu HTTP gửi ra ngoài đều bị router chặn và trả về **HTTP 200 OK kèm một trang HTML đăng nhập Wi-Fi** thay vì JSON!
   - **Lỗi thực tế:** App MiniShop chỉ kiểm tra `statusCode == 200` rồi đem HTML đi parse JSON → **Crash ứng dụng** hoặc hiện chuỗi lỗi kỹ thuật `SyntaxError: Unexpected token <`.
   - **Hành vi đúng:** Kiểm tra `Content-Type: application/json` và bắt lỗi parse an toàn, hiển thị thông báo rõ ràng *"Kết nối Wi-Fi cần đăng nhập hoặc không ổn định"*.
3. **Mạng IPv6-only NAT64 (Yêu cầu bắt buộc của Apple App Store Review):**
   - Apple duyệt toàn bộ ứng dụng iOS trên hạ tầng **IPv6-only DNS64/NAT64**.
   - **Bẫy thường gặp:** Ứng dụng hardcode địa chỉ IPv4 dạng số (`http://192.0.2.10/api`), dùng thư viện networking bậc thấp chỉ mở socket `AF_INET`, hoặc SDK bên thứ ba không tương thích IPv6 khiến app **treo cứng không load được dữ liệu khi Apple review → Reject ngay lập tức!**
   - **Cách kiểm thử:** Dùng tính năng **Create NAT64 Network** trong Internet Sharing trên macOS để phát Wi-Fi IPv6-only cho iPhone/iPad test trực tiếp.
4. **Offline Queue & Xử lý Xung đột Đồng bộ (Conflict Sync):**
   - Khi bật Airplane Mode: Người dùng vẫn xem được thông tin cơ bản (cache đơn hàng đã mua, danh sách yêu thích) và thấy thanh banner thông báo rõ trạng thái Offline.
   - Nếu app hỗ trợ thêm sản phẩm vào giỏ hàng offline → khi có mạng trở lại, quá trình đồng bộ phải xử lý được các xung đột thực tế: sản phẩm đã hết hàng, giá đã thay đổi, hoặc mã voucher đã hết lượt sử dụng.

---

## 4. Cạm bẫy Màn hình, Notch & Nhập liệu (Display Cutouts, Edge-to-Edge & Input Traps)

Phần cứng màn hình hiện đại tràn viền mang lại trải nghiệm đẹp nhưng đồng thời tạo ra hàng loạt lỗi che khuất giao diện và xung đột cử chỉ.

| Hạng mục | Nguy cơ thực tế trên MiniShop | Cách kiểm thử & Oracle |
| :--- | :--- | :--- |
| **Notch, Dynamic Island & Punch-hole** | Nút **Back** / **Đóng (X)** ở góc trên trái/phải hoặc thanh toast báo "Đã thêm vào giỏ" bị **Dynamic Island** (khi đang hiển thị Live Activity giao hàng/nghe nhạc) che khuất, bấm không ăn | Kiểm tra trên iPhone có Dynamic Island đang bật 1 Live Activity (như Timer) và các máy Android có camera đục lỗ ở giữa hoặc góc trái; mọi phần tử tương tác phải nằm trong `SafeArea` |
| **Android 15+ (API 35) Mandatory Edge-to-Edge** | Từ Android 15, hệ thống **bắt buộc** hiển thị nội dung tràn ra phía sau Status Bar và thanh Navigation Bar. Nếu Dev nâng `targetSdk = 35` mà không xử lý `WindowInsets`, nút **"Thanh toán"** ở đáy màn hình hoặc thanh Bottom Tab sẽ **bị đè dưới thanh cử chỉ hệ thống (Gesture Bar / 3-button Bar)**! | Test bắt buộc trên thiết bị/Emulator **Android 15+** ở cả 2 chế độ điều hướng: **Gesture Navigation** và **3-Button Navigation**; xác nhận không nút nào bị thanh hệ thống che lấp |
| **Home Indicator (iOS)** | Thanh trượt ngang ở đáy màn hình iPhone nằm đè lên nút CTA chính ở đáy giỏ hàng; người dùng định bấm nút lại vô tình vuốt thoát app | Chừa khoảng đệm dưới (Bottom Safe Area Inset) đầy đủ cho mọi Sticky Footer CTA |
| **Bàn phím ảo che CTA (Soft Keyboard Overlap)** | Khi người dùng chạm vào ô nhập mã voucher hoặc địa chỉ giao hàng, bàn phím ảo bật lên **che khuất hoàn toàn nút "Áp dụng" / "Thanh toán"** và màn hình không cuộn lên được | Kiểm tra trên màn hình nhỏ (iPhone SE / Android 5.5"–6.1"); đảm bảo `ScrollView` tự đẩy ô nhập liệu và CTA lên trên bàn phím; có nút **Done** trên bàn phím số iOS; chạm ra ngoài vùng nhập liệu đóng được bàn phím |
| **Xung đột Cử chỉ Vuốt mép (Gesture Navigation Conflict)** | Vuốt sang trái/phải trên Carousel ảnh sản phẩm, thanh kéo chọn khoảng giá (Price Range Slider) hoặc Swipe-to-Delete trong giỏ hàng lại **kích hoạt nhầm cử chỉ Back của hệ thống** (iOS Swipe-Back / Android Predictive Back) | Vuốt từ sát cạnh trái/phải của thanh trượt giá và carousel ảnh ở cả 2 chiều; đảm bảo vùng nhận cử chỉ của component cách mép màn hình hợp lý hoặc khai báo exclusion rects chuẩn |

> [!WARNING]
> **Cạm bẫy Android 15 Edge-to-Edge** là một trong những nguồn phát sinh bug UI lớn nhất khi các đội ngũ nâng cấp `targetSdkVersion` lên API 35 theo hạn chót bắt buộc của Google Play. Đừng chỉ kiểm tra màn hình Home — lỗi này hay ẩn kỹ nhất ở các màn hình phụ như **Bottom Sheet chọn phương thức thanh toán Wallet ABC**, **WebView**, và **màn hình chi tiết hóa đơn**.

---

## 5. Kiểm thử Cài đặt, Nâng cấp, Di trú Dữ liệu & Cài lại (Install / Upgrade / Migration / Reinstall)

Nhiều lỗi nghiêm trọng nhất trên production không bao giờ xuất hiện nếu QA chỉ gỡ bản cũ rồi cài bản mới tinh (Fresh Install). Người dùng thật hầu như luôn **cập nhật đè (In-place Upgrade)** từ phiên bản cũ hơn 1–3 bản!

| Kịch bản | Thao tác thực hiện | Điểm cần xác minh đặc biệt (MiniShop ↔ Wallet ABC) |
| :--- | :--- | :--- |
| **Fresh Install (Cài mới hoàn toàn)** | Cài bản mới nhất lên máy sạch chưa từng cài MiniShop | Hiển thị đúng luồng Onboarding, khởi tạo schema DB local (SQLite/Realm/CoreData) không lỗi, không xin quyền dồn dập ngay màn hình Splash |
| **In-place Upgrade (`v1.8 → v2.0`)** | Cài bản production cũ (`v1.8`), đăng nhập, thêm 3 sản phẩm vào giỏ, lưu địa chỉ nháp, tải cache → cài đè bản mới (`v2.0`) bằng `adb install -r` hoặc TestFlight | **Không bị đăng xuất đột ngột**, giữ nguyên giỏ hàng, chạy **DB Schema Migration** thành công không crash `SQLiteException` (thêm cột mới, đổi kiểu dữ liệu); kiểm tra cả nhảy cóc nhiều phiên bản (`v1.6 → v2.0`) |
| **Clear Cache vs Clear Data (Android)** | Vào Android App Info → bấm **Clear Cache** (test 1), sau đó bấm **Clear Storage / Clear Data** (test 2) | **Clear Cache:** chỉ xóa ảnh tạm/HTTP cache, phiên đăng nhập và giỏ hàng vẫn nguyên vẹn. **Clear Data:** đưa app về sạch như cài mới, không crash do thiếu file cấu hình |
| **Uninstall → Reinstall (Bẫy iOS Keychain!)** | Đăng nhập MiniShop & liên kết **Wallet ABC** trên iOS → **Gỡ cài đặt hoàn toàn app** → Cài lại từ đầu | **CẢNH BÁO BẢO MẬT:** Trên iOS, dữ liệu lưu trong **Keychain KHÔNG tự xóa khi gỡ app**! Nếu Dev không kết hợp cờ đánh dấu lần chạy đầu trong `UserDefaults` để chủ động dọn Keychain khi cài lại, MiniShop sẽ **tự đăng nhập lại vào tài khoản chủ cũ** ngay cả sau khi đã gỡ app! |

> [!CAUTION]
> **Bẫy iOS Keychain Persistence** không chỉ là lỗi trải nghiệm mà là **lỗ hổng quyền riêng tư (Privacy Bug)** và còn gây crash âm thầm: Token phiên cũ vẫn sống trong Keychain khiến app bỏ qua bước Login và nhảy thẳng vào màn hình Home, nhưng toàn bộ dữ liệu SQLite/CoreData local đã bị xóa khi gỡ app dẫn tới trạng thái "nửa sống nửa chết" (half-logged-in state)!

---

## 6. Công cụ Chẩn đoán Thực chiến cho Mobile QA (Practical QA Diagnostics)

QA giỏi không chỉ báo bug *"App bị văng khi thanh toán"* mà đính kèm sẵn **log crash, trace mạng, trạng thái bộ nhớ và bước tái hiện chính xác** giúp lập trình viên sửa lỗi trong vài phút.

### 6.1. Bộ lệnh `adb` thiết yếu cho Android QA

```bash
# 1. Xem log crash va loi rieng cua MiniShop (loc muc Error va Crash runtime)
adb logcat -c
adb logcat *:E AndroidRuntime:E | grep -i "minishop"

# 2. Cai dat nang cap de len phien ban cu (giu nguyen du lieu de test Migration)
adb install -r MiniShop-v2.0-release.apk

# 3. Kiem tra RAM va phat hien Memory Leak (PSS / Native Heap / Graphics)
adb shell dumpsys meminfo com.minishop.app

# 4. Do do muot khung hinh (Frame Drop / Jank > 16ms) khi cuon danh sach san pham
adb shell dumpsys gfxinfo com.minishop.app framestats

# 5. Mo truc tiep Deep Link / App Link de kiem thu dieu huong
adb shell am start -W -a android.intent.action.VIEW -d "https://minishop.test/orders/MS-2048" com.minishop.app

# 6. Thu thap file traces ANR (Application Not Responding) khi app bi treo > 5 giay
adb bugreport ./minishop-bugreport.zip
```

### 6.2. Network Proxy (Proxyman / Charles Proxy) & Lưu ý về SSL Pinning

- **Ứng dụng thực chiến:**
  - Chặn bắt (inspect) yêu cầu HTTPS gửi từ MiniShop tới `api.minishop.test` và cổng **Wallet ABC**.
  - **Throttling:** Giả lập mạng 3G yếu, độ trễ cao (latency 800ms), rớt gói tin 10% (packet loss).
  - **Breakpoint / Map Local:** Cố ý sửa phản hồi API từ `200 OK` thành `500 Internal Server Error`, `504 Gateway Timeout`, `429 Too Many Requests`, hoặc trả về trang HTML Captive Portal để kiểm thử khả năng xử lý lỗi của giao diện.
- **Lưu ý quan trọng về SSL Pinning:**
  - Trên bản **Production / Release**, các ứng dụng tài chính & thương mại điện tử (như **Wallet ABC**) luôn bật **SSL Certificate Pinning** để chống tấn công Man-in-the-Middle (MITM). Khi đó, Proxyman/Charles sẽ bị từ chối kết nối (SSL Handshake Failed).
  - **Quy trình chuẩn của QA:** Luôn thực hiện inspect mạng trên bản **Debug / QA Staging** đã được cấu hình cho phép tin cậy User CA (ví dụ qua `network_security_config.xml` trên Android debug build). **Tuyệt đối không yêu cầu tắt SSL Pinning trên bản Release Production**, và luôn thực hiện một bài test ngược (negative test) trên bản Release để xác nhận proxy bị chặn đúng như thiết kế bảo mật!

### 6.3. Đọc Crash Log, Xcode Console & ANR (Application Not Responding)

- **iOS (Xcode Console & Devices and Simulators):**
  - Cắm thiết bị thật → mở `Xcode → Window → Devices and Simulators → Open Console` để xem log realtime hoặc bấm **View Device Logs** để lấy file `.ips` crash report.
  - Quan tâm đến `Exception Type` (ví dụ `EXC_BAD_ACCESS`, `EXC_CRASH (SIGABRT)`), `Termination Reason` (như `Namespace JETSAM` — bị kill do tràn RAM) và tên hàm trên cùng của `Crashed Thread` sau khi đã symbolicate bằng file `.dSYM`.
  - Dùng **Network Link Conditioner** (cài qua Xcode Developer Tools hoặc bật trong Settings → Developer trên iPhone) để test các cấu hình mạng xấu như *Very Bad Network*, *100% Loss*, và *Edge*.
- **Firebase Crashlytics / Sentry & Android ANR:**
  - **ANR xảy ra trên Android** khi Main Thread (UI Thread) bị chặn quá **5 giây** (ví dụ: đọc/ghi SQLite lượng lớn, giải mã JSON nặng, hoặc giải nén ảnh ngay trên UI thread thay vì coroutine/background thread).
  - Khi đọc báo cáo ANR trong Crashlytics hoặc Google Play Console Android Vitals, hãy nhìn vào stack trace của **`main` thread** (tìm xem nó đang bị kẹt ở lời gọi khóa đồng bộ `LOCKED`, I/O đĩa, hay vòng lặp nặng nào) để báo chính xác cho đội ngũ kỹ thuật.

---

## 7. Ma trận Thiết kế Test Case (Mobile App Test Case Design Matrix)

| ID | Nhóm kiểm thử | Kịch bản cụ thể (MiniShop ↔ Wallet ABC) | Điều kiện / Bước thao tác | Kết quả kỳ vọng (Oracle) |
| :--- | :--- | :--- | :--- | :--- |
| `MOB-01` | Kiến trúc WebView | Thanh toán đơn hàng qua WebView cổng 3D-Secure của **Wallet ABC** và bấm nút Back hệ thống | Mở màn hình WebView thanh toán → bấm nút Back cứng (Android) hoặc vuốt Back (iOS) khi đang ở trang nhập OTP | Hỏi xác nhận hủy giao dịch an toàn (không thoát đột ngột để lại đơn treo), đồng bộ đúng trạng thái đơn khi quay về màn hình Native |
| `MOB-02` | Interruption — Call | Có cuộc gọi thoại đến ngay khi vừa bấm "Xác nhận thanh toán" | Bấm thanh toán → nhận cuộc gọi đến → nghe máy 20 giây rồi kết thúc cuộc gọi, quay lại MiniShop | App không crash, không gửi lặp yêu cầu thanh toán; tự truy vấn lại trạng thái đơn hàng cuối cùng và hiển thị đúng kết quả |
| `MOB-03` | Interruption — SMS OTP | Xác thực thanh toán **Wallet ABC** bằng mã OTP nhận qua SMS AutoFill | Yêu cầu gửi OTP → nhận SMS → chạm gợi ý OTP trên bàn phím hệ thống | Tự điền đủ 6 chữ số hợp lệ vào đúng các ô nhập liệu, kích hoạt nút xác nhận mượt mà, không bị lặp ký tự |
| `MOB-04` | Interruption — Push Account Switch | Tài khoản A nhận thông báo đơn hàng; người dùng Logout A, Login tài khoản B rồi mới bấm vào thông báo cũ trên Notification Center | Logout A → Login B → kéo Notification Center chạm vào thông báo đơn của A | **Tuyệt đối không hiển thị thông tin đơn hàng của A**; báo lỗi phân quyền hoặc đưa về màn hình danh sách đơn của B an toàn |
| `MOB-05` | Interruption — Biometric Lockout | Cố tình nhập sai vân tay/Face ID quá số lần cho phép khi thanh toán **Wallet ABC** | Nhập sai sinh trắc 5 lần liên tiếp trên hộp thoại OS | Hệ thống thông báo khóa sinh trắc tạm thời và chuyển mượt sang màn hình nhập mã PIN **Wallet ABC** mà không bị kẹt màn hình chờ |
| `MOB-06` | Network Chaos — Idempotency | Mất mạng ngay sau khi gửi `POST /api/v1/orders` sang **Wallet ABC**, sau đó bật mạng lại và bấm "Thử lại" | Dùng Proxyman drop response `POST /orders` sau khi server đã xử lý → bấm nút Thử lại trong MiniShop | Gửi kèm cùng `Idempotency-Key`; máy chủ trả về đơn hàng đã tạo, **chỉ trừ tiền đúng 1 lần duy nhất** trên Wallet ABC |
| `MOB-07` | Network Chaos — Captive Portal | Kết nối vào Wi-Fi giả lập Captive Portal trả về HTTP 200 chứa nội dung HTML thay vì JSON | Dùng Map Local trên Proxyman trả HTTP 200 + `text/html` cho API `/api/v1/products` | App không crash JSON parser; hiển thị trạng thái lỗi mạng thân thiện kèm nút "Thử lại" |
| `MOB-08` | Network Chaos — IPv6 NAT64 | Duyệt sản phẩm, đăng nhập và thanh toán MiniShop iOS trên mạng Wi-Fi **IPv6-only NAT64** | Kết nối iPhone vào Wi-Fi NAT64 phát từ macOS; thực hiện trọn vẹn luồng Mua hàng | Toàn bộ API, tải ảnh CDN và cổng thanh toán **Wallet ABC** hoạt động bình thường, không timeout hay lỗi kết nối |
| `MOB-09` | Network Chaos — Offline & Sync | Tắt mạng hoàn toàn (Airplane Mode), thêm sản phẩm vào Wishlist, mở xem lịch sử đơn cũ rồi bật mạng lại | Bật Airplane Mode → thao tác → tắt Airplane Mode | Hiển thị rõ banner "Không có kết nối mạng", vẫn xem được dữ liệu cache cơ bản; khi có mạng tự đồng bộ Wishlist thành công |
| `MOB-10` | Display — Android 15 Edge-to-Edge | Kiểm tra tất cả màn hình chính, Bottom Sheet chọn **Wallet ABC** và giỏ hàng trên Android 15 (API 35) | Test trên máy/Emulator Android 15 ở cả chế độ **Gesture Navigation** và **3-Button Navigation** | Không có nút CTA, thanh tab hay thanh tìm kiếm nào bị Status Bar hoặc Navigation Bar hệ thống đè lên |
| `MOB-11` | Display — Cutouts & Keyboard | Nhập mã voucher và địa chỉ giao hàng trên iPhone có Dynamic Island (đang chạy Live Activity) và màn hình nhỏ | Bật Timer trên Dynamic Island; mở bàn phím nhập liệu ở màn hình Checkout | Header/Toast không bị Dynamic Island che; bàn phím bật lên đẩy màn hình cuộn mượt, nút **"Áp dụng"** và **"Thanh toán"** luôn nhìn thấy và bấm được |
| `MOB-12` | Input — Gesture Conflict | Vuốt xem Carousel ảnh sản phẩm và kéo thanh lọc giá ở sát mép trái màn hình | Vuốt ngang từ sát mép trái trên iOS và Android (Predictive Back bật) | Có thể kéo thanh lọc giá và lướt ảnh trơn tru mà không vô tình thoát về màn hình trước |
| `MOB-13` | Lifecycle — Upgrade Migration | Cài đè bản `v2.0` lên bản `v1.8` đang đăng nhập sẵn và có 3 sản phẩm trong giỏ hàng | Cài `v1.8` → tạo dữ liệu giỏ hàng + địa chỉ → cài đè `v2.0` (`adb install -r` / TestFlight) | Không crash DB migration; giữ nguyên phiên đăng nhập, đủ 3 sản phẩm trong giỏ hàng và địa chỉ đã lưu |
| `MOB-14` | Security — iOS Reinstall Keychain | Đăng nhập MiniShop trên iOS → Gỡ cài đặt hoàn toàn app → Cài lại bản mới | Uninstall MiniShop trên iOS → cài lại và mở lần đầu | App khởi động ở trạng thái **chưa đăng nhập (Guest)**; token cũ trong Keychain được dọn sạch, không tự đăng nhập vào tài khoản cũ |

---

## 8. Top 12 Lỗi Thực Chiến hay gặp trên Mobile ("Những điểm hay gặp lỗi")

1. **Bấm đúp (Double Tap / Rage Tap) tạo 2 đơn hàng trùng lặp:** Người dùng bấm nhanh 2 lần vào nút "Đặt hàng" khi mạng chậm; UI quên disable/debounce nút bấm và Backend thiếu `Idempotency-Key` dẫn đến trừ tiền **Wallet ABC** 2 lần.
2. **Rò rỉ tài khoản sau khi gỡ app trên iOS (Keychain Persistence):** Gỡ MiniShop rồi cài lại nhưng app vẫn tự đăng nhập vào tài khoản chủ cũ do không xóa Keychain ở lần chạy đầu tiên sau cài đặt.
3. **Nút "Thanh toán" bị thanh điều hướng hệ thống che mất trên Android 15:** Quên xử lý `WindowInsets` khi nâng `targetSdkVersion = 35` theo cơ chế Mandatory Edge-to-Edge mới.
4. **Crash toàn bộ người dùng cập nhật bản mới do lỗi DB Migration:** QA chỉ test cài mới sạch mà bỏ qua kịch bản cài đè `v1.8 → v2.0`, dẫn đến crash hàng loạt ngay lúc mở app vì cột SQLite/Realm mới bị `NOT NULL` mà không có giá trị mặc định.
5. **Bàn phím ảo che khuất hoàn toàn nút CTA trên máy màn hình nhỏ:** Chạy ngon trên iPhone Pro Max của Dev nhưng trên iPhone SE hoặc Android màn hình nhỏ, người dùng không thể cuộn xuống để bấm nút "Xác nhận".
6. **App bị Apple từ chối vì không chạy được trên mạng IPv6-only NAT64:** Hardcode địa chỉ IPv4 cho một dịch vụ phụ (như chat hỗ trợ hoặc tracking) khiến màn hình treo mãi khi đội ngũ Apple Review kiểm tra.
7. **Crash JSON Parser khi kết nối Wi-Fi Captive Portal:** Mạng quán cà phê trả về HTTP 200 kèm trang HTML đăng nhập Wi-Fi nhưng client ép kiểu thẳng sang JSON object mà không kiểm tra `Content-Type`.
8. **ANR (Application Not Responding) trên Android máy tầm trung:** Thực hiện đọc/ghi dữ liệu lớn hoặc xử lý ảnh tải lên ngay trên Main Thread khiến giao diện đơ cứng quá 5 giây và bị Google Play phạt điểm Android Vitals.
9. **Đứng vòng lặp loading (Infinite Spinner) khi đổi từ Wi-Fi sang 5G:** Yêu cầu HTTP bị treo socket cũ nhưng không có cấu hình timeout hợp lý và không hủy/khởi tạo lại request khi nhận sự kiện thay đổi mạng.
10. **Lộ đơn hàng người dùng cũ qua Push Notification:** Chạm vào thông báo còn tồn trên thanh trạng thái sau khi đã đổi sang tài khoản khác mà app không đối chiếu `ownerUserId` trước khi mở màn hình chi tiết.
11. **Mất phiên thanh toán trong WebView khi chuyển app lấy OTP:** Mở cổng 3D-Secure của **Wallet ABC** trong WebView, chuyển sang app SMS đọc mã rồi quay lại thì WebView bị OS reload trắng trang và mất sạch dữ liệu đang nhập.
12. **Xung đột vuốt ngang Carousel / Slider với cử chỉ Back hệ thống:** Người dùng kéo thanh lọc khoảng giá về mức thấp nhất sát cạnh trái màn hình lại vô tình kích hoạt thao tác thoát trang.

---

## 9. Tóm tắt & Lưu ý thực chiến (Summary & Release Takeaways)

- **Kiểm thử theo đúng kiến trúc app:** Nếu có nhúng WebView (như cổng **Wallet ABC**), luôn dành test case riêng cho Cookie/Session sync, nút Back và hành vi khi chuyển đổi app.
- **Mọi luồng ghi dữ liệu tài chính phải vượt qua bài test Network Chaos:** Bắt buộc xác minh **Idempotency-Key** khi rớt mạng giữa chừng, chống double-tap, xử lý Captive Portal và chạy thử trên mạng **IPv6-only NAT64** trước khi nộp App Store.
- **Không bao giờ bỏ qua Upgrade Migration & iOS Reinstall:** Luôn kiểm thử nâng cấp đè từ ít nhất 2 phiên bản production liền trước và xác nhận iOS dọn sạch Keychain khi cài lại.
- **Trang bị tay nghề chẩn đoán kỹ thuật:** Thành thạo `adb logcat` / `dumpsys`, Proxyman/Charles (hiểu đúng giới hạn SSL Pinning), Xcode Console và đọc stack trace Crashlytics/ANR sẽ nâng chất lượng báo cáo lỗi của QA lên một tầm cao hoàn toàn khác.

---

[← Chương 1: Kiểm thử ở tầng Hệ điều hành](../01-os-fundamentals/README.md) | [Chương 3: Kiểm thử iPad, Tablet & Thiết bị Màn hình Gập →](../03-ipad-and-tablet-testing/README.md)
