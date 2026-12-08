# Chương 8: Chiến lược Ma trận Thiết bị (Device Matrix), Real Device vs Cloud Farm & Release Triage

> [!IMPORTANT]
> **Sai lầm tốn kém nhất của các team QA:** Đổ hàng trăm triệu đồng mua 40–50 chiếc điện thoại ngẫu nhiên chất đầy tủ kính rồi vẫn để lọt lỗi chết người trên Production! Nguyên nhân là vì kiểm thử đa nền tảng không phải trò chơi "số lượng thiết bị", mà là bài toán **phủ rủi ro theo dữ liệu thực (Risk-Based & Analytics-Driven Coverage)** kết hợp chiến lược phân tầng **Real Device + Emulator + Cloud Farm**.

Chương này hướng dẫn cách xây dựng **Ma trận Thiết bị thông minh tiết kiệm ngân sách**, lựa chọn đúng môi trường kiểm thử cho từng loại bài test, và quy trình **Triage cô lập lỗi đa nền tảng** cho hệ sinh thái **`MiniShop ↔ Wallet ABC`**.

---

## 1. Xây dựng Ma trận Thiết bị Tier 1 / Tier 2 / Tier 3 Từ Dữ Liệu Thực

Thay vì đoán mò khách hàng dùng máy gì, QA Lead cần trích xuất báo cáo thực tế hàng quý từ **Google Analytics 4 (GA4)**, **Firebase Crashlytics**, **App Store Connect**, và **Google Play Console** theo 4 trục dữ liệu:

1. **Top OS Versions:** Phiên bản iOS/Android nào chiếm `>= 80%` người dùng hoạt động (MAU) và phiên bản cũ nhất mà app vẫn hỗ trợ (`minSdk` / `iOS Deployment Target`).
2. **Top Screen Viewports & Form Factors:** Tỷ lệ màn hình nhỏ (`320px–375px`), màn hình lớn (`414px–430px`), Tablet/iPad, Foldable, Desktop, và Smart TV.
3. **Top OEM Manufacturers (Android):** Phân bổ theo hãng (Samsung, Xiaomi/Redmi, Oppo/Vivo, Google Pixel) — vì mỗi hãng có lớp tùy biến ROM (One UI, HyperOS/MIUI, ColorOS) với hành vi quản lý pin & WebView rất khác nhau!
4. **Top Revenue & Top Crash Devices:** Thiết bị mang lại nhiều doanh thu thanh toán `Wallet ABC` nhất (thường là iPhone Pro/Pro Max & Samsung S-series) và thiết bị có tỷ lệ crash cao nhất (thường là Android RAM 3GB–4GB tầm trung).

### 1.1. Mô hình Phân tầng 3 Cấp (Tier 1 / Tier 2 / Tier 3)

| Tầng ưu tiên | Tiêu chí lựa chọn | Phạm vi & Tần suất chạy test | Chính sách Release Gate |
| :--- | :--- | :--- | :--- |
| **Tier 1 — Must-Pass (Core Matrix)** | Chiếm **70–80% tổng traffic & doanh thu** + thiết bị đại diện cho từng Browser/OS Engine quan trọng nhất (iOS mới nhất, Android phổ biến nhất, iPad chính, Chrome + Safari + TV chính). | Chạy **Full Regression** (E2E luồng mua hàng, thanh toán `Wallet ABC`, Store compliance) trước **MỌI** bản phát hành (sprint/release). | **Release Blocker:** Bất kỳ lỗi P0/P1 nào trên Tier 1 đều chặn phát hành (`No-Go`). |
| **Tier 2 — High-Risk / Edge Hardware** | Thiết bị ở **biên kỹ thuật** dễ vỡ nhất: iPhone màn hình nhỏ (`375px`), Android RAM yếu (3–4GB), Android OEM hay giết app ngầm (Xiaomi/Oppo), màn hình gập (Foldable), Android `minSdk` cũ nhất, Smart TV RAM 1.5GB. | Chạy **Targeted Risk Suite** (UI/Responsive, Memory Soak, Permissions, Upgrade Migration) trước các bản release lớn (Major/Minor). | Bắt buộc sửa P0; lỗi P1 cần quyết định chấp nhận rủi ro bằng văn bản từ PM/Tech Lead. |
| **Tier 3 — Long-Tail / On-Demand** | Các thiết bị cũ chiếm `< 2%` traffic, trình duyệt ít phổ biến (Firefox Android, Samsung Internet cũ), đời Smart TV 4–5 năm tuổi. | **KHÔNG mua máy thật** — chỉ thuê theo phút trên **Cloud Device Farm** khi tái hiện bug report từ khách hàng hoặc kiểm tra định kỳ hàng quý. | Best-effort fix; không chặn hotfix khẩn cấp trừ khi ảnh hưởng bảo mật/thanh toán. |

### 1.2. Ví dụ Ma trận Thiết bị Tối Ưu Ngân Sách Cho `MiniShop ↔ Wallet ABC`

Chỉ với **7–8 thiết bị vật lý chọn lọc** kết hợp **Cloud Device Farm**, một team QA cỡ vừa đã có thể phủ >90% rủi ro thực tế:

| Nhóm nền tảng | Tier 1 (Sở hữu máy thật tại văn phòng) | Tier 2 (Máy thật chọn lọc hoặc Cloud Farm) | Mục tiêu rủi ro được phủ |
| :--- | :--- | :--- | :--- |
| **iOS Mobile** | 1× iPhone đời mới (Dynamic Island, iOS mới nhất) | 1× iPhone SE / màn hình nhỏ (`375px`, iOS cũ hơn 2 đời) | WebKit Safari (`100dvh`, auto-zoom), Face ID, Keychain, ATT, Safe Area nhỏ vs lớn. |
| **Android Mobile** | 1× Google Pixel (Stock Android, `targetSdk 36`, 16KB page) + 1× Samsung Galaxy tầm trung (One UI — thị phần lớn nhất) | 1× Xiaomi/Oppo RAM 4GB (HyperOS/ColorOS — OEM battery killer) + Foldable trên Cloud Farm | Edge-to-Edge, OEM ROM quirks, Android WebView, OOM trên RAM thấp, Biometric/NFC. |
| **iPad / Tablet** | 1× iPad (iPadOS mới nhất + bàn phím rời/trackpad) | Android Tablet (Cloud Farm / Emulator) | Split View, Slide Over, Stage Manager, Popover Anchor crash, Apple Pencil. |
| **Web & mWeb** | Chrome + Safari + Firefox trên laptop & chính 2 máy iPhone/Android Tier 1 | Zalo / Facebook / TikTok In-App Browser trên máy thật; Ultrawide `2560px` | 3 Browser Engines (Blink/WebKit/Gecko), Safari ITP, Payment Redirect, PWA Offline. |
| **Smart TV** | 1× Android TV / Google TV Box hoặc TV tầm trung (2GB RAM + Remote thật) | Samsung Tizen / LG webOS (hoặc Apple TV 4K nếu có app tvOS) | 5% Overscan, D-Pad Focus, Second-Screen QR Login, Widevine L1/L3 DRM, Soak 2h. |

---

## 2. So sánh Thực tế: Real Physical Devices vs Local Emulator/Simulator vs Cloud Device Farms

Các dịch vụ **Cloud Device Farms** phổ biến như **BrowserStack**, **Sauce Labs**, **AWS Device Farm**, và **Firebase Test Lab** cung cấp quyền truy cập hàng trăm mẫu máy thật trên mây — nhưng chúng là **mảnh ghép bổ trợ**, không thay thế hoàn toàn máy thật cầm tay hay giả lập nội bộ.

| Tiêu chí so sánh | Real Physical Devices (Máy thật cầm tay) | Local Emulator / Simulator (Android Studio / Xcode) | Cloud Device Farms (BrowserStack / Sauce Labs / AWS / Firebase Test Lab) |
| :--- | :--- | :--- | :--- |
| **Độ trung thực phần cứng & OS** | **100% thật** (cảm ứng, pin, nhiệt, sóng 4G/5G, camera, DRM, cảm biến) | **Trung bình–Thấp** (không có OEM ROM, không mô phỏng iOS Safari WebKit thật trên Windows/Linux, không có Widevine L1) | **Cao (~90–95%)** — chạy trên máy thật đặt ở data center, nhưng bị hạn chế phần cứng vật lý tại chỗ (cắm cáp HDMI, quét QR thực tế, in hóa đơn POS) |
| **Tốc độ phản hồi & Debug** | **Rất nhanh** (cắm cáp USB đọc Logcat/Xcode Console trực tiếp, quay màn hình tức thì) | **Cực nhanh** (khởi động tại chỗ, dễ reset snapshot, mock GPS/Network/Locale bằng 1 dòng lệnh) | **Trung bình** (có độ trễ stream hình ảnh qua mạng; tự động ghi video, har log, crash log) |
| **Chi phí đầu tư** | Mua 1 lần (~$3K–$5K cho bộ 6–8 máy cốt lõi), khấu hao 2–3 năm | **Miễn phí** (tận dụng máy tính của Dev/QA & runner CI) | Trả phí theo tháng/phút chạy song song (tối ưu cho thiết bị Tier 2/Tier 3 ít dùng) |
| **Khả năng chạy Automation CI/CD** | Khó bảo trì farm vật lý riêng (phồng pin, đứt cáp USB, cập nhật OS thủ công) | **Rất tốt** cho PR Gate smoke test nhanh trên GitHub Actions | **Xuất sắc** — chạy song song 10–50 thiết bị mỗi đêm (Nightly Cross-Device Regression) |

### 2.1. Phân định Rạch Ròi: Bài Test Nào BẮT BUỘC Máy Thật vs Emulator Làm Tốt?

| **BẮT BUỘC Test trên Thiết bị Thật (Real Device Mandatory)** | **Emulator / Simulator Xử Lý Rất Tốt (Fast Feedback)** |
| :--- | :--- |
| **Camera, Quét mã QR & AR:** Quét mã QR thanh toán `Wallet ABC`, chụp CCCD eKYC trong điều kiện thiếu sáng. | **Responsive Layout & Breakpoints:** Kiểm tra cắt chữ, tràn ngang ở `320px`, `768px`, `1440px`, Split View cơ bản. |
| **Biometrics & Secure Enclave:** Face ID, Touch ID, cảm biến vân tay dưới màn hình, hành vi iOS Keychain khi gỡ/cài lại. | **Dark Mode, Dynamic Type & RTL:** Bật/tắt chế độ tối, phóng chữ 200%, đảo ngược giao diện Pseudo-RTL `ar-SA`. |
| **Thermal Throttling & Battery Drain:** App có làm nóng máy hay tụt 20% pin sau 30 phút xem `MiniShop Live` không? | **Locale, Currency & DST Timezone:** Đổi vùng miền `vi-VN` / `en-US`, chỉnh giờ hệ thống qua mốc DST. |
| **Cellular ↔ Wi-Fi Handoff & Mạng yếu thật:** Đi vào thang máy, chuyển vùng Wi-Fi sang 4G/5G giữa bước thanh toán. | **Deep Link & Universal Link Routing:** Bắn lệnh `adb shell am start` / `xcrun simctl openurl` kiểm tra luồng điều hướng. |
| **iOS Safari WebKit Quirks & In-App Browsers:** `100dvh`, auto-zoom `<16px`, bàn phím ảo thật, Zalo/FB WebView. | **API Mocking & Error States:** Giả lập HTTP `500`, `429`, `timeout`, giỏ hàng rỗng, dữ liệu biên cực dài. |
| **Smart TV Physical Remote, DRM & HDMI-CEC:** Cảm giác bấm D-Pad/Magic Remote, Widevine L1, HDCP, Screen Saver thật. | **CI/CD Automated Regression:** Chạy bộ unit/component/UI smoke test nhanh trên mỗi Pull Request. |
| **OEM Aggressive Battery Killer & Ngoại vi POS:** Xiaomi/Oppo giết tiến trình nền, máy in hóa đơn nhiệt, NFC/Bluetooth. | **Database Migration Logic:** Test nâng cấp cài đè APK/IPA từ v1.x lên v2.x với dữ liệu mẫu đã seed sẵn. |

> [!TIP]
> **Quy tắc 70/20/10 cho Ngân sách Kiểm thử Đa Nền Tảng:**
> - **70%** số lần chạy tự động nhanh hàng ngày (PR checks) đặt trên **Emulator / Headless Browser**.
> - **20%** kiểm thử sâu luồng tiền, cảm giác chạm, Safari WebKit, TV Remote, và thiết bị Tier 1 thực hiện trên **Real Physical Devices**.
> - **10%** kiểm tra phủ rộng OEM Android lạ, các đời iOS/Android cũ (Tier 2/3), và Nightly Cross-Device chạy trên **Cloud Device Farm**.

---

## 3. Quy trình Phân loại & Cô lập Lỗi Đa Nền Tảng (Cross-Platform Defect Triage Workflow)

Khi một khách hàng báo cáo *"Không thanh toán được `Wallet ABC` trên `MiniShop`"*, kỹ năng phân biệt nhanh đây là **lỗi Backend**, **lỗi WebView**, **lỗi phiên bản OS**, hay **lỗi đặc thù hãng sản xuất (OEM Vendor)** sẽ tiết kiệm hàng giờ điều tra sai hướng cho cả team!

```mermaid
flowchart LR
    A["Bug Report da nen tang"] --> B{"Kiem tra Network / API Payload"}
    B -->|"API 4xx/5xx hoac sai JSON tren moi may"| C["BACKEND / API BUG (Chuyen Backend Team)"]
    B -->|"API dung, chi hong o Client"| D{"Tai hien tren Browser / WebView?"}
    D -->|"Chi hong trong Zalo/FB IAB hoac WebView cu"| E["WEBVIEW / BROWSER ENGINE BUG (Web / Hybrid Team)"]
    D -->|"Hong tren Native App"| F{"Tai hien tren OS khac (iOS vs Android)?"}
    F -->|"Chi hong tren 1 phien ban OS cu the"| G["OS-SPECIFIC BUG (VD: iOS 18 WebKit / Android 16 Edge-to-Edge)"]
    F -->|"Chi hong tren 1 hang may (VD: Xiaomi/Samsung)"| H["OEM VENDOR BUG (VD: HyperOS Battery Killer / One UI Keyboard)"]
    F -->|"Hong tren ca iOS va Android"| I["SHARED CLIENT LOGIC BUG (Flutter / RN / Business Logic)"]
```

### 3.1. Các "Đặc Sản" Lỗi Theo Hãng Sản Xuất (OEM Vendor Quirks) QA Phải Thuộc Lòng

| Hãng / Hệ sinh thái | Đặc thù kỹ thuật hay gây bug nhất | Cách QA kiểm chứng nhanh |
| :--- | :--- | :--- |
| **Xiaomi / Redmi / POCO** *(MIUI / HyperOS)* | **Aggressive Battery Killer** (giết sạch background service & chặn Push Notification nếu user không tự bật *Autostart*); chế độ Dark Mode cưỡng bức đảo màu ảnh/icon. | Đưa app xuống nền 15 phút trên máy Xiaomi thật, khóa màn hình → gửi Push Notification đơn hàng `MiniShop` xem có tới không. |
| **Oppo / Realme / OnePlus** *(ColorOS)* | Chặn khởi chạy ngầm, tự thu hồi quyền sau vài ngày không mở app, một số dòng tầm trung cài sẵn phiên bản Android System WebView cũ. | Kiểm tra phiên bản `Android System WebView` trong Settings và hành vi nhận thông báo/đồng bộ nền. |
| **Samsung** *(One UI)* | **Samsung Keyboard** hay can thiệp dấu cách/auto-correct trên ô nhập OTP và Email; **Samsung Internet** tự bật Force Dark Mode; chế độ **DeX / Multi-Window** hoạt động như máy tính bàn. | Test nhập OTP/Email bằng Samsung Keyboard mặc định; mở `MiniShop` ở chế độ Split Screen trên Galaxy. |
| **Apple** *(iOS / iPadOS)* | Giữ dữ liệu **Keychain** sau khi gỡ cài đặt app; Safari **ITP** xóa `localStorage` sau 7 ngày; iPad crash nếu Popover thiếu `sourceRect`; chặn mọi engine khác ngoài WebKit trên đa số thiết bị toàn cầu. | Test gỡ app cài lại kiểm tra phiên đăng nhập cũ; test Popover trên iPad thật; test Payment redirect trên iOS Safari thật. |

### 3.2. Checklist Thông Tin Bắt Buộc Trong Mọi Cross-Platform Bug Report

Để Developer tái hiện được lỗi ngay ở lần thử đầu tiên (không phải hỏi lại *"Bạn test trên máy gì?"*), mọi ticket lỗi đa nền tảng phải đính kèm đủ **6 thông số định danh môi trường**:

1. **Device Model & Hardware Spec:** Tên mã chính xác (ví dụ `Samsung Galaxy A54 5G — 8GB RAM`, không ghi chung chung *"máy Samsung"*).
2. **OS Version & Build / OEM ROM:** Ví dụ `Android 15 (One UI 7.0)` hoặc `iOS 18.3.1`.
3. **App Version / Build Number** *(hoặc Browser + WebView Engine version)*: Ví dụ `MiniShop v2.4.1 (build 418)` hoặc `Zalo In-App WebView (WebKit iOS 18.3)`.
4. **Network & Environment Condition:** Wi-Fi / 4G / IPv6 NAT64 / Proxy throttled; Môi trường Staging hay Production.
5. **Repro Scope (Triage Signal):** Đã thử trên máy khác chưa? *(VD: "Xảy ra trên iPhone 15 Safari iOS 18, KHÔNG xảy ra trên Pixel 8 Chrome Android 15")*.
6. **Evidence Pack:** Video quay màn hình có bật hiển thị chạm (Show Taps), Screenshot, kèm `Logcat` / `Xcode Console` / `HAR network file` / Request ID (`X-Request-Id`).

---

## 4. Tài Nguyên Thực Hành & Ngân Hàng 60 Test Cases

Sau khi thiết lập xong Ma trận Thiết bị và Quy trình Triage, hãy áp dụng ngay hai tài nguyên thực chiến sau của repository:

> [!TIP]
> - **Ngân hàng 60 Test Cases Đa Nền Tảng Sẵn Dùng (Copy-Paste Ready):** Mở [`./master-test-case-bank.md`](./master-test-case-bank.md) — trọn bộ 60 kịch bản chi tiết (`TC-OS`, `TC-MOB`, `TC-TAB`, `TC-WEB`, `TC-TV`, `TC-STORE`) cho hệ sinh thái **`MiniShop ↔ Wallet ABC`**, sẵn sàng import vào TestRail / Jira / Zephyr.
> - **Phòng Lab Thực Hành & Bộ Kiểm Định Tự Động:** Mở [`../lab/README.md`](../lab/README.md) — tự tay chạy bộ kiểm thử tự động kiểm tra tương thích đa nền tảng, manifest tuân thủ Store và mô phỏng lỗi thiết bị.

---

## 5. Tổng kết & Release Go/No-Go Matrix

| Hạng mục kiểm duyệt trước Release | Điều kiện **GO (Cho phép phát hành)** | Điều kiện **NO-GO (Chặn phát hành)** |
| :--- | :--- | :--- |
| **Tier 1 Device Matrix** | 100% Pass luồng tiền (`MiniShop ↔ Wallet ABC`), 0 lỗi P0/P1. | Có bất kỳ lỗi P0/P1 nào chưa khắc phục trên thiết bị Tier 1. |
| **Store Compliance Gate** | Vượt qua toàn bộ checklist Apple App Store (Ch.6) & Google Play (Ch.7), không crash khi cài đè nâng cấp. | Thiếu Account Deletion, sai `PrivacyInfo.xcprivacy`, thiếu 16KB page alignment, hoặc Crash/ANR vượt ngưỡng Android Vitals. |
| **Web / mWeb / In-App Browser** | Thanh toán thành công trên iOS Safari thật, Android Chrome thật, và tối thiểu 2 In-App Browsers chính. | Bị che nút CTA (`100vh`), chặn popup thanh toán trong IAB, hoặc mất session sau callback `Wallet ABC`. |
| **Smart TV / Special Devices** | Zero Focus Trap, đạt chuẩn 5% Overscan, vượt qua bài Soak Test trên phần cứng RAM thấp. | Kẹt Focus ở luồng chính, màn hình đen DRM, hoặc OOM crash trên TV 1.5GB–2GB RAM. |

---

**Điều hướng:** [← Chương 7: Google Play Store Compliance & Policy](../07-google-play-compliance/README.md) | [Phòng Lab Thực Hành →](../lab/README.md)
