# Chương 1: Kiểm thử ở tầng Hệ điều hành (OS-Level Testing)

> [!IMPORTANT]
> Một ứng dụng không bao giờ chạy trong môi trường chân không. Dù tính năng **MiniShop** hoạt động hoàn hảo ở điều kiện lý tưởng, nó vẫn chỉ là một "khách thuê" (guest process) chịu sự chi phối tuyệt đối từ **Hệ điều hành (OS)** — từ việc bị thu hồi bộ nhớ bất ngờ, bị tước quyền truy cập giữa chừng, đến việc thay đổi múi giờ, ngôn ngữ, cỡ chữ hay chứng chỉ sinh trắc học. Kiểm thử tầng OS là tuyến phòng thủ đầu tiên ngăn chặn các lỗi crash bí ẩn chỉ xảy ra trên máy người dùng thật.

---

## 1. Kiến trúc tầng Hệ điều hành & Tư duy QA cốt lõi

Trên mọi nền tảng — **iOS/iPadOS**, **Android**, **macOS**, **Windows**, hay **tvOS/Android TV** — hệ điều hành đóng vai trò người gác cổng giữa ứng dụng và phần cứng thông qua các thành phần cốt lõi: **Process & Memory Manager**, **Permission Broker**, **Power & Thermal Manager**, **System Services** (Keychain/Keystore, Notification Center, Deep Link Router) và **Accessibility/Locale Engine**.

| Khía cạnh OS | iOS / iPadOS | Android | macOS / Windows | tvOS / Android TV |
| :--- | :--- | :--- | :--- | :--- |
| **Mô hình Sandbox & Lưu trữ** | Sandbox chặt; **Keychain** tồn tại độc lập ngoài vòng đời cài đặt app | Sandbox theo UID Linux; **Keystore** gắn theo app, xóa khi gỡ cài đặt | Sandbox (Mac App Store/MSIX) hoặc truy cập rộng (DMG/EXE truyền thống) | Giới hạn dung lượng local cực chặt (tvOS chỉ cho phép cache tạm `NSCachesDirectory`, dễ bị OS dọn sạch) |
| **Quản trị Process nền** | Cực kỳ nghiêm ngặt (~30 giây background task); **Jetsam** kill không báo trước khi thiếu RAM | Linh hoạt hơn (Services, WorkManager), nhưng bị siết chặt bởi **Doze Mode**, **App Standby** và **LMKD** | Đa nhiệm cửa sổ tự do; rủi ro rò rỉ RAM/CPU chạy ngầm kéo dài hàng ngày | Tập trung 1 app Foreground; chuyển app khác là process cũ nhanh chóng bị suspend/kill |
| **Cơ chế Cấp quyền** | Runtime theo nhóm; hỗ trợ *Allow Once*, *Limited Photos*; từ chối 1 lần là khóa prompt | Runtime theo quyền; Android 13+ tách quyền Notification; Android 14+ siết Foreground Service | macOS yêu cầu TCC (Privacy & Security) rất gắt (Screen Recording, Full Disk Access); Windows có UAC | Ít quyền phần cứng (chủ yếu Mic cho tìm kiếm giọng nói, Network, Location hạn chế) |
| **Hệ sinh thái Phần cứng** | Đồng nhất cao, tỷ lệ nâng cấp OS nhanh | Phân mảnh mạnh theo OEM (Samsung One UI, Xiaomi HyperOS...) hay tự ý kill background app | Đa dạng độ phân giải, DPI scaling (100%–250%), đa màn hình | Điều khiển bằng D-Pad / Remote Focus Engine; không có màn hình cảm ứng |

> [!TIP]
> Khi kiểm thử **MiniShop** trên Android, đừng chỉ test trên Pixel/Emulator gốc (AOSP). Các hãng OEM (như giao diện tùy biến quản lý pin mạnh tay) thường áp dụng thêm cơ chế "tối ưu pin" riêng khiến thông báo giao hàng hoặc tiến trình đồng bộ nền bị chặn sớm hơn chuẩn AOSP.

---

## 2. Vòng đời Process của OS (OS Process Lifecycle & State Restoration)

Hệ điều hành liên tục chuyển đổi trạng thái tiến trình để nhường CPU và RAM cho ứng dụng đang được người dùng tương tác. Lỗi nghiêm trọng nhất ở tầng này là **App mất toàn bộ dữ liệu đang nhập hoặc crash khi OS âm thầm giết tiến trình nền (Background Termination / OOM Kill)**.

```mermaid
stateDiagram-v2
    [*] --> NotRunning
    state "Not Running (Chua khoi chay)" as NotRunning
    state "Foreground Active (Dang tuong tac)" as Active
    state "Foreground Inactive (Tam gian doan)" as Inactive
    state "Background (Chay nen ngan han)" as Background
    state "Suspended (Dong bang trong RAM)" as Suspended
    state "OOM Killed (OS thu hoi RAM)" as Killed

    NotRunning --> Active : Cold Start - Mo app
    Active --> Inactive : Cuoc goi den hoac Mo Control Center
    Inactive --> Active : Quay lai app
    Inactive --> Background : Bam Home hoac Chuyen sang Wallet ABC
    Background --> Active : Warm Start - Quay lai nhanh
    Background --> Suspended : Het han Background Task
    Suspended --> Active : Warm Resume khi con du RAM
    Suspended --> Killed : Jetsam iOS hoac LMKD Android
    Killed --> Active : State Restoration - Tai tao man hinh
```

### Khác biệt cốt lõi khi kiểm thử State Restoration

1. **Trên Android (`Activity` & `Process Death`):**
   - Người dùng đang ở màn hình thanh toán **MiniShop**, nhập mã giảm giá `MINISHOP20`, sau đó chuyển sang ứng dụng **Wallet ABC** để xem số dư và chụp ảnh màn hình biên lai (tốn nhiều RAM).
   - Android **Low Memory Killer Daemon (LMKD)** có thể kill tiến trình MiniShop khi đang nằm nền. Khi người dùng bấm nút Recent Apps quay lại MiniShop, Android **không đưa về màn hình Splash** mà cố gắng tái tạo đúng `Activity` checkout cũ!
   - **Điểm gãy kinh điển:** Các biến static/singleton trong bộ nhớ (ví dụ `CartManager.currentUser` hoặc `CheckoutSession.selectedItems`) đã bị reset về `null`, trong khi `Activity` vẫn mở lại màn hình thanh toán → **Crash `NullPointerException`** ngay lúc quay lại!
   - **Kỹ thuật QA bắt lỗi nhanh:** Bật tùy chọn **Don't keep activities** trong Developer Options (để test `onSaveInstanceState`) **VÀ** dùng lệnh `adb shell am kill` khi app đang ở nền (để giả lập chính xác Process Death thật sự).

2. **Trên iOS (`SceneDelegate` & `Jetsam`):**
   - Khi chuyển sang nền, iOS chỉ cấp một khoảng thời gian ngắn (thường ~30 giây) để hoàn tất các tác vụ đang dở (như lưu nháp giỏ hàng xuống disk), sau đó đóng băng app ở trạng thái `Suspended`.
   - Nếu hệ thống thiếu RAM, **Jetsam** sẽ kết thúc tiến trình ngay lập tức mà không gọi bất kỳ hàm dọn dẹp nào (`applicationWillTerminate` không được chạy).
   - **Kiểm chứng bắt buộc:** Đảm bảo dữ liệu nhạy cảm (số dư **Wallet ABC**, mã OTP, thông tin thẻ) được **che mờ (Privacy Snapshot / Blur Overlay)** ngay khi vào trạng thái `Inactive` để ảnh chụp màn hình trong App Switcher không làm lộ dữ liệu cá nhân!

---

## 3. Mô hình Quyền hệ thống (OS Permissions Model Matrix)

Quyền hệ thống là nơi dễ phát sinh lỗi UX (chặn người dùng trong ngõ cụt) lẫn lỗi crash (gọi API phần cứng khi chưa được cấp quyền hoặc quyền vừa bị thu hồi).

```mermaid
flowchart TD
    A["User bam tinh nang (VD: Quet QR Wallet ABC)"] --> B{"Kiem tra trang thai quyen"}
    B -- "Granted" --> C["Mo Camera / Thuc thi tinh nang"]
    B -- "Not Determined" --> D["Hien Pre-prompt Rationale (Giai thich ly do)"]
    D --> E["Goi OS Permission Dialog"]
    E -- "Allow / While Using / Allow Once" --> C
    E -- "Deny" --> F["Hien Fallback UI (VD: Nhap ma thu cong)"]
    B -- "Limited Access (Photos)" --> G["Chi doc anh duoc chon + Nut chon them anh"]
    B -- "Permanently Denied" --> H["Hien thong bao huong dan + Deep-link OS Settings"]
    H --> I["Mo man hinh App Settings cua OS"]
```

### Bảng Ma trận Quyền hệ thống iOS vs Android

| Loại quyền | Cơ chế trên iOS | Cơ chế trên Android | Kịch bản kiểm thử thực chiến trên MiniShop |
| :--- | :--- | :--- | :--- |
| **Vị trí (Location)** | `Allow Once`, `Allow While Using`, `Always` (hỏi tách 2 bước), công tắc **Precise / Approximate** | `Only this time`, `While using the app`, `Allow all the time` (ép vào Settings), **Precise vs Approximate** | Tìm cửa hàng MiniShop gần nhất khi user chỉ cấp **Approximate Location** hoặc chọn **Allow Once** rồi đóng app mở lại |
| **Thư viện Ảnh (Photos)** | **Limited Photos Access** hoặc dùng `PHPickerViewController` (không cần xin quyền đọc toàn bộ thư viện) | Android 13+: `READ_MEDIA_IMAGES`; Android 14+: **Selected Photos Access** (`READ_MEDIA_VISUAL_USER_SELECTED`) | Upload ảnh đánh giá sản phẩm hoặc ảnh lỗi đổi trả khi user chỉ cấp quyền cho **2 tấm ảnh** cụ thể |
| **Thông báo (Notifications)** | Bắt buộc xin runtime (hoặc Provisional gửi âm thầm vào Notification Center) | **Android 13+ (API 33)** bắt buộc xin runtime `POST_NOTIFICATIONS` (trước Android 13 tự bật mặc định) | Kiểm tra MiniShop trên Android 13/14/15: không xin quyền ngay màn hình Splash, chỉ xin sau khi đặt đơn đầu tiên để báo trạng thái giao hàng |
| **Foreground Services** | Không có khái niệm tương đương trực tiếp (dùng Background Modes có giới hạn chặt) | **Android 14+ (API 34)** bắt buộc khai báo rõ `foregroundServiceType` (`dataSync`, `camera`, `location`...) trong Manifest & runtime | Upload video review sản phẩm chạy nền trên Android 14+ không crash `MissingForegroundServiceTypeException` |
| **Trạng thái từ chối vĩnh viễn** | Từ chối **1 lần duy nhất** ở OS dialog → hệ thống không bao giờ hiện lại dialog nữa | Từ chối **2 lần** (hoặc tick "Don't ask again" ở bản cũ) → rơi vào Permanently Denied | Bấm lại nút quét QR thanh toán **Wallet ABC** → app phải hiện thông báo rõ ràng kèm nút **Mở Cài đặt** nhảy thẳng vào trang Settings của MiniShop |
| **Thu hồi quyền giữa chừng** | User vào iOS Settings tắt quyền Camera/Photos/Bluetooth → iOS thường gửi `SIGKILL` khởi động lại app | User vào Android App Info tắt quyền → Android kill process ngay lập tức để đảm bảo an toàn | Đang ở màn hình chụp ảnh đánh giá sản phẩm → chuyển ra OS Settings thu hồi quyền Camera → quay lại MiniShop không bị treo màn hình đen |

> [!WARNING]
> Một bẫy cực hay bị bỏ sót là **Android 14+ Selected Photos Access**: khi người dùng chọn "Select photos and videos", app nhận kết quả cấp quyền một phần. Nếu lập trình viên chỉ kiểm tra `READ_MEDIA_IMAGES == GRANTED` mà bỏ qua `READ_MEDIA_VISUAL_USER_SELECTED`, ứng dụng sẽ tưởng rằng người dùng đã từ chối và báo lỗi không cho chọn ảnh dù họ vừa cấp quyền xong!

---

## 4. Giới hạn Phần cứng & Tài nguyên hệ thống (Hardware & Resource Constraints)

Thiết bị thử nghiệm của lập trình viên thường là máy flagship mới tinh, trống hàng trăm GB bộ nhớ và cắm sạc liên tục. Trong khi đó, thiết bị của người dùng thật lại thường đầy bộ nhớ, pin yếu và nóng máy.

| Ràng buộc tài nguyên | Hành vi của Hệ điều hành | Rủi ro thường gặp trên MiniShop | Cách kiểm thử chủ động |
| :--- | :--- | :--- | :--- |
| **Low RAM / OOM** | Thu hồi bộ nhớ cache, đóng băng hoặc kill process chiếm RAM cao (Jetsam / LMKD) | Cuộn danh sách 200 sản phẩm có ảnh độ phân giải gốc (chưa resize) gây phình RAM > 1.5GB rồi văng app đột ngột không hiện thông báo | Mở liên tục màn hình Chi tiết sản phẩm + Thư viện ảnh + WebView **Wallet ABC**, theo dõi đồ thị Memory Footprint tìm Memory Leak |
| **Low Storage (`< 100MB`)** | Từ chối ghi file mới (`ENOSPC`), SQLite báo `SQLITE_FULL`, hệ thống tự xóa thư mục `Caches` | Hỏng file cấu hình JSON đang ghi dở → **Crash loop** mỗi lần mở app; không tải được hóa đơn PDF; không cập nhật được tài nguyên | Lấp đầy bộ nhớ máy test xuống dưới 50–100MB rồi thử đăng nhập, thêm giỏ hàng, tải hóa đơn, cập nhật app |
| **Low Power Mode (iOS) / Doze Mode & App Standby (Android)** | Tắt Background App Refresh, gom batch các tác vụ mạng nền, hạ tần số quét màn hình (120Hz → 60Hz), hạn chế WakeLock | Đồng bộ giỏ hàng bị treo, thông báo biến động số dư **Wallet ABC** đến chậm 15–30 phút khi máy khóa màn hình | Bật Low Power Mode / Battery Saver; ép Android vào Doze Mode bằng `adb shell dumpsys deviceidle force-idle` và bắn Push Notification |
| **Thermal Throttling (Quá nhiệt)** | Giảm xung nhịp CPU/GPU, làm mờ độ sáng màn hình, vô hiệu hóa đèn flash hoặc ngắt phiên Camera | Quét mã QR thanh toán hoặc livestream bán hàng bị giật khung hình (jank), nhận diện QR chậm hoặc tắt camera bất ngờ | Chạy tác vụ nặng (Camera/Video/3D) liên tục 15–20 phút hoặc dùng Xcode Thermal State simulation (`Serious` / `Critical`) |

---

## 5. Cài đặt Hệ thống, Ngôn ngữ & Khả năng tiếp cận (System Settings, Localization & Accessibility)

Thay đổi cài đặt ở tầng OS tác động đồng loạt lên toàn bộ giao diện và logic xử lý dữ liệu của ứng dụng mà không cần người dùng chạm vào nút nào bên trong app.

### 5.1. Ngôn ngữ, Khu vực (Locale) & Chuyển đổi Per-App Language
- **Định dạng số và tiền tệ:** Tại Việt Nam và Đức, dấu phân cách hàng nghìn là `.` và dấu thập phân là `,` (`1.500.000,50 ₫`). Tại Mỹ, ngược lại hoàn toàn (`1,500,000.50`). Nếu MiniShop parse giá trị nhập liệu bằng hàm xử lý chuỗi cứng (như thay dấu `,` mà không theo `Locale`), người dùng đổi vùng sang Mỹ/Châu Âu có thể nhập nhầm giá trị gấp 1.000 lần hoặc gây lỗi `NumberFormatException`!
- **Per-App Language (iOS 13+ / Android 13+):** Người dùng có thể để hệ điều hành là Tiếng Anh nhưng chỉnh riêng MiniShop sang Tiếng Việt. Kiểm tra xem tiêu đề màn hình, thông báo lỗi từ OS SDK (ví dụ dialog chọn ảnh, bàn phím mặc định) và định dạng ngày giờ có nhất quán không.
- **Độ dài chuỗi (Text Expansion):** Tiếng Đức hoặc Tiếng Việt thường dài hơn Tiếng Anh 30%–50% (ví dụ `"Pay"` → `"Thanh toán ngay"`), dễ gây tràn nút bấm.

### 5.2. Bố cục Phải-sang-Trái (RTL — Arabic / Hebrew)
Khi chuyển ngôn ngữ sang tiếng Ả Rập/Do Thái (hoặc bật **Force RTL layout direction** trên Android):
- **Phải lật gương (Mirror):** Thanh điều hướng, nút Back (mũi tên trỏ sang phải), vị trí icon trong ô tìm kiếm, thanh tiến trình (Progress Bar), thứ tự cột trong giỏ hàng.
- **KHÔNG được lật gương (Keep LTR):** Số điện thoại (`+84 900 000 000`), mã đơn hàng (`MS-2026-8812`), số thẻ thanh toán, mã QR **Wallet ABC**, các nút Play/Pause/Fast-Forward của trình phát video, và chữ số trong biểu đồ thời gian.

### 5.3. Múi giờ, Giờ mùa hè (DST) & Định dạng 12h/24h
- **Nguyên tắc vàng:** Backend luôn lưu và truyền thời gian theo chuẩn **UTC ISO-8601** (ví dụ `2026-08-15T17:00:00Z`). Client chịu trách nhiệm chuyển đổi sang múi giờ địa phương của thiết bị khi hiển thị.
- **Bẫy Flash Sale & Clock Tampering:** Người dùng chỉnh tay đồng hồ điện thoại tiến trước 2 tiếng để vào săn Flash Sale MiniShop lúc `00:00`. Nếu đồng hồ đếm ngược tin vào giờ local thay vì chênh lệch từ `Server Time`, nút "Mua ngay" sẽ mở sớm hoặc đếm ngược về số âm (`-01:59:59`).
- **Bẫy Daylight Saving Time (DST):** Vào ngày chuyển giờ mùa hè/mùa đông (một ngày chỉ có 23 giờ hoặc có tới 25 giờ), phép cộng cứng `timestamp + 86400` để tính "hết hạn sau 1 ngày" có thể lệch 1 tiếng so với hiển thị lịch.
- **Bẫy định dạng 12-hour vs 24-hour:** Trên iOS, khi người dùng tắt chế độ 24-Hour Time, `DateFormatter` mặc định nếu không gán `en_US_POSIX` khi parse chuỗi ngày từ API có thể trả về `nil` và làm trắng màn hình lịch sử đơn hàng!

### 5.4. Dynamic Type / Font Scaling (200%) & Hiển thị Trợ năng
- **Phóng to cỡ chữ lên 200% (iOS Accessibility Sizes / Android Font Size & Display Size Max):**
  - Chữ trong nút **"Thanh toán qua Wallet ABC"** bị cắt cụt (`Thanh to...`) hoặc tràn khỏi khung viền.
  - Giá gốc gạch ngang và giá khuyến mãi đè chồng lên nhau.
  - Hộp thoại (Modal) đặt chiều cao cố định không có thanh cuộn → nút **"Xác nhận"** bị đẩy ra ngoài màn hình, người dùng không thể bấm được!
- **Dark Mode & High Contrast:**
  - Chữ màu đen hardcoded (`#000000`) biến mất hoàn toàn trên nền tối.
  - **Bẫy mã QR trên Dark Mode:** Mã QR thanh toán **Wallet ABC** vẽ màu đen trên nền trong suốt → khi bật Dark Mode sẽ thành đen trên nền đen (hoặc mất vùng trắng viền **Quiet Zone**) khiến máy quét không thể đọc được!
- **Reduce Motion (Giảm chuyển động):** Khi bật trong cài đặt trợ năng của OS, các hiệu ứng phóng to/bay vào giỏ hàng (parallax, spring animation) phải tự động chuyển thành hiệu ứng mờ nhẹ (cross-fade) đơn giản.

---

## 6. Nâng cấp OS, Sinh trắc học & Deep Links

### 6.1. Chính sách N-2 OS & Tương thích ngược (Backward Compatibility)
Phần lớn sản phẩm thương mại hỗ trợ phiên bản OS hiện tại (`N`) và 2 phiên bản liền trước (`N-2`), ví dụ iOS 18/17/16 và Android 15/14/13. QA cần kiểm thử hai chiều:
1. **Trên OS cũ nhất được hỗ trợ (`N-2`):** App không gọi nhầm API mới mà không có kiểm tra phiên bản (`if #available` / `Build.VERSION.SDK_INT`), không crash ngay lúc mở màn hình.
2. **Khi thiết bị nâng cấp OS tại chỗ (In-place OS Upgrade, ví dụ iOS 17 → 18 hoặc Android 14 → 15):** Dữ liệu đăng nhập, cài đặt quyền cũ và giao diện (như thay đổi Edge-to-Edge trên Android 15) vẫn hoạt động trơn tru.

### 6.2. Keychain / Keystore & Biometrics Enrollment Change
Cơ chế đăng nhập nhanh bằng **Face ID / Touch ID / Fingerprint** trên MiniShop và xác thực giao dịch **Wallet ABC** dựa vào khóa mật mã lưu trong **Secure Enclave (iOS Keychain)** hoặc **Hardware-backed Android Keystore**.

> [!CAUTION]
> **Kịch bản bảo mật bắt buộc phải test:** Người dùng đã bật thanh toán bằng vân tay/Face ID trên **MiniShop ↔ Wallet ABC**. Sau đó, họ vào **OS Settings → thêm 1 dấu vân tay mới (hoặc đăng ký lại Face ID)**.
> Với khóa mật mã cấu hình đúng chuẩn bảo mật (`kSecAccessControlBiometryCurrentSet` trên iOS / `setInvalidatedByBiometricEnrollment(true)` trên Android), OS sẽ lập tức **vô hiệu hóa khóa cũ** (`KeyPermanentlyInvalidatedException` / `errSecItemNotFound`).
> - **Hành vi ĐÚNG:** App bắt ngoại lệ an toàn, hủy liên kết sinh trắc cũ, thông báo "Dữ liệu sinh trắc học trên thiết bị đã thay đổi, vui lòng đăng nhập lại bằng mật khẩu/PIN để kích hoạt lại".
> - **Lỗi thực tế hay gặp:** App không bắt exception → **Crash ngay khi chạm nút xác thực** hoặc rơi vào vòng lặp báo lỗi không thể đăng nhập lại.

### 6.3. Deep Links: Universal Links (iOS) & App Links (Android) vs Custom URI Schemes

Khi người dùng bấm vào link đơn hàng trong email (`https://minishop.test/orders/MS-1001`) hoặc quay lại MiniShop sau khi xác nhận thanh toán trên **Wallet ABC**, hệ điều hành định tuyến dựa trên 2 cơ chế khác hẳn nhau về độ an toàn:

- **Custom URI Scheme (`minishop://order/1001`, `walletabc://pay?id=99`):** Dễ cấu hình nhưng **không có cơ chế xác thực chủ sở hữu**. Bất kỳ ứng dụng độc hại nào trên máy cũng có thể đăng ký trùng scheme `walletabc://` để đánh cắp mã xác thực/callback thanh toán (**URI Scheme Hijacking**). Nếu app chưa cài, trình duyệt báo lỗi xấu xí `"Safari cannot open the page because the address is invalid"`.
- **Universal Links (iOS) & App Links (Android):** Dùng chính URL `https://minishop.test/...` và được hệ điều hành xác thực quyền sở hữu domain thông qua file cấu hình đặt trên máy chủ:
  - iOS: `https://minishop.test/.well-known/apple-app-site-association` (AASA — phải trả về JSON hợp lệ qua HTTPS, không redirect).
  - Android: `https://minishop.test/.well-known/assetlinks.json` (chứa `package_name` và chữ ký `sha256_cert_fingerprints` của keystore release!).

```mermaid
sequenceDiagram
    participant OS as OS (iOS / Android)
    participant Server as Server (minishop.test)
    participant Browser as Email / SMS / Browser
    participant App as MiniShop App

    Note over OS,Server: Luc cai dat hoac cap nhat ung dung
    OS->>Server: GET /.well-known/apple-app-site-association (hoac assetlinks.json)
    Server-->>OS: 200 OK (Xac thuc App ID / SHA-256 Fingerprint)

    Note over Browser,App: Khi nguoi dung bam https://minishop.test/orders/MS-1001
    Browser->>OS: Yeu cau mo URL HTTPS
    alt MiniShop da cai & xac thuc domain thanh cong
        OS->>App: Mo thang App (Cold Start hoac Warm Start) + Truyen tham so MS-1001
        App-->>Browser: Hien thi chi tiet don hang MS-1001
    else MiniShop chua cai hoac xac thuc loi
        OS->>Browser: Fallback an toan mo tren Web (https://minishop.test/orders/MS-1001)
    end
```

---

## 7. Ma trận Thiết kế Test Case (OS-Level Test Case Design Matrix)

| ID | Nhóm kiểm thử | Kịch bản cụ thể (MiniShop ↔ Wallet ABC) | Điều kiện / Bước thao tác OS | Kết quả kỳ vọng (Oracle) |
| :--- | :--- | :--- | :--- | :--- |
| `OS-01` | Process Death & State Restoration | Đang nhập địa chỉ nhận hàng & mã `MINISHOP20` ở màn hình Checkout, chuyển sang **Wallet ABC** rồi tiến trình MiniShop bị OS kill | Bật *Don't keep activities* hoặc chạy `adb shell am kill com.minishop.app` khi app ở nền; quay lại MiniShop từ Recent Apps | App không crash `NullPointerException`; khôi phục được giỏ hàng và các trường đã nhập (hoặc điều hướng lại mượt về giỏ hàng kèm thông báo rõ) |
| `OS-02` | Privacy Snapshot | Đang xem số dư ví **Wallet ABC** hoặc màn hình nhập PIN thanh toán, vuốt lên mở App Switcher | Chuyển app vào trạng thái `Inactive` / `Background` trên iOS và Android (`FLAG_SECURE`) | Ảnh xem trước trong App Switcher bị làm mờ (blur) hoặc hiển thị màn hình trắng/logo bảo mật, không lộ số dư hay PIN |
| `OS-03` | Permissions — Permanently Denied | Người dùng từ chối quyền Camera hoàn toàn, sau đó bấm nút "Quét mã QR Wallet ABC" | Từ chối quyền 1 lần (iOS) / 2 lần (Android); bấm lại nút quét QR trong MiniShop | Không im lặng vô phản hồi; hiển thị dialog giải thích rõ + nút **"Mở Cài đặt"** deep-link thẳng vào trang App Settings |
| `OS-04` | Permissions — Limited Photos | Upload ảnh sản phẩm lỗi để yêu cầu đổi trả khi chỉ cấp quyền cho 2 tấm ảnh | Chọn *Select Photos* (iOS / Android 14+), chọn 2 ảnh; thử upload 1 ảnh rồi bấm chọn thêm ảnh khác | Hiển thị đúng 2 ảnh đã chọn, upload thành công; có nút mở lại bộ chọn ảnh của OS để cấp thêm mà không báo lỗi "Chưa có quyền" |
| `OS-05` | Permissions — Mid-session Revoke | Đang mở màn hình Camera quét QR, người dùng chuyển sang OS Settings tắt quyền Camera rồi quay lại | Mở Camera trong MiniShop → sang Settings tắt quyền Camera → quay lại MiniShop | App xử lý restart sạch sẽ, không treo màn hình đen, hiển thị lại trạng thái yêu cầu cấp quyền hợp lệ |
| `OS-06` | Android 13+ Notification & Android 14+ FGS | Đăng video đánh giá sản phẩm chạy nền trên Android 14/15 khi đã tắt quyền `POST_NOTIFICATIONS` | Từ chối quyền thông báo trên Android 14+; bắt đầu upload video review rồi bấm Home đưa app xuống nền | App không crash `MissingForegroundServiceTypeException`; tiến trình upload hoàn tất hoặc tạm dừng có kiểm soát và tự tiếp tục khi mở lại |
| `OS-07` | Low Storage (`< 100MB`) | Thêm sản phẩm vào giỏ, tải hóa đơn PDF và đóng/mở lại MiniShop khi máy chỉ còn `< 50MB` trống | Lấp dung lượng bộ nhớ máy test xuống ~50MB; thực hiện thao tác ghi cache/DB/tải file | Hiển thị thông báo thân thiện ("Thiết bị không đủ dung lượng"); không làm hỏng SQLite/file cấu hình gây crash loop khi khởi động lại |
| `OS-08` | Doze Mode / Low Power Mode | Nhận thông báo xác nhận thanh toán thành công từ **Wallet ABC** khi điện thoại đang khóa màn hình & tiết kiệm pin | Bật Low Power Mode (iOS) hoặc ép Android vào Doze Mode; thực hiện giao dịch từ thiết bị khác | Push notification ưu tiên cao (High Priority FCM / APNs) vẫn đánh thức và hiển thị đúng; khi mở lại app trạng thái đơn tự đồng bộ |
| `OS-09` | Dynamic Type 200% & Dark Mode | Kiểm tra màn hình Chi tiết sản phẩm, Giỏ hàng và mã QR thanh toán **Wallet ABC** | Bật Dark Mode + tăng cỡ chữ OS lên mức lớn nhất (200% / AX5) | Không chồng chéo chữ giá bán/giá gốc, không bị cắt mất nút "Thanh toán", modal cuộn được; mã QR có nền trắng (quiet zone) quét được bình thường |
| `OS-10` | Localization, RTL & Timezone/12h | Đổi ngôn ngữ OS sang Arabic (RTL), định dạng 12-hour, và đổi múi giờ sang `UTC-5` trong đợt Flash Sale | Đổi Locale + bật 12h format + chỉnh tay giờ hệ thống tiến trước 3 giờ; mở trang Flash Sale & lịch sử đơn | Giao diện lật gương RTL chuẩn (nhưng mã SKU, số tiền, mã QR giữ LTR); đồng hồ Flash Sale đồng bộ theo Server Time không bị mở sớm; ngày giờ không bị null/crash |
| `OS-11` | Biometric Enrollment Change | Đã bật xác thực thanh toán **Wallet ABC** bằng Face ID/Vân tay, sau đó thêm vân tay mới trong OS Settings | Vào OS Settings thêm dấu vân tay mới; quay lại MiniShop bấm thanh toán bằng sinh trắc | Crypto key cũ bị vô hiệu hóa an toàn; app không crash mà thông báo yêu cầu xác thực lại bằng mật khẩu/PIN để kích hoạt lại sinh trắc |
| `OS-12` | Universal Links / App Links | Bấm link `https://minishop.test/orders/MS-1001` từ Email trong 3 trạng thái: Cold Start, Warm Start và Chưa cài app | Test bấm link thực tế trên Gmail/Notes (không gõ trực tiếp lên thanh địa chỉ trình duyệt) | Mở thẳng đúng màn hình đơn `MS-1001` khi đã cài (cả Cold & Warm Start); nếu chưa cài tự mở trang web fallback an toàn, không lỗi scheme |

---

## 8. Top 10 Lỗi Thực Chiến hay gặp ở tầng OS ("Những điểm hay gặp lỗi")

1. **Crash `NullPointerException` sau khi OS kill tiến trình nền (Process Death):** Dev lưu thông tin giỏ hàng/user vào biến global trong RAM mà không khôi phục từ disk/`SavedStateHandle`. Rất khó thấy khi test nhanh, nhưng xảy ra liên tục khi người dùng chuyển qua **Wallet ABC** hoặc ứng dụng ngân hàng rồi quay lại.
2. **Quên cập nhật SHA-256 Release trong `assetlinks.json`:** App Links chạy ngon lành trên bản Debug/Staging, nhưng lên Google Play (có bật **Play App Signing**) thì chữ ký bị đổi sang Google signing key khiến toàn bộ link mở ra trình duyệt thay vì mở app MiniShop!
3. **Bỏ quên nền trắng (Quiet Zone) cho mã QR ở Dark Mode:** Nền mã QR trong suốt làm mã QR biến mất hoặc giảm tương phản dưới Dark Mode, khách hàng không thể quét thanh toán tại quầy.
4. **Hỏng ngày giờ trên iOS khi người dùng bật chế độ 12-hour:** Dùng `DateFormatter` mà quên gán `locale = Locale(identifier: "en_US_POSIX")` khi parse chuỗi ISO từ API khiến ngày tạo đơn hàng biến mất hoàn toàn trên máy người dùng dùng chế độ AM/PM.
5. **Bẫy Android 14+ Foreground Service Crash:** App hoạt động tốt trên Android 12/13, nhưng vừa nâng `targetSdkVersion = 34` thì crash ngay khi tải ảnh/video chạy nền vì thiếu khai báo `foregroundServiceType`.
6. **Không bắt lỗi khi thay đổi vân tay/Face ID:** Sau khi người dùng thêm ngón tay mới, app liên tục crash hoặc báo "Lỗi không xác định" mỗi khi mở khóa ví **Wallet ABC** thay vì fallback về màn hình nhập PIN.
7. **Lộ thông tin nhạy cảm trong App Switcher:** Màn hình nhập mật khẩu, mã OTP hoặc số dư ví vẫn hiển thị rõ mồn một trên ảnh thu nhỏ đa nhiệm (Recent Apps) khi người dùng chuyển ứng dụng.
8. **Chặn cứng người dùng khi từ chối quyền vĩnh viễn:** Bấm nút chụp ảnh hay định vị cửa hàng không có bất kỳ phản hồi nào (do OS từ chối gọi lại popup), không hiện hướng dẫn mở OS Settings và cũng không có luồng nhập tay thay thế.
9. **Vỡ toàn bộ Modal và Nút CTA ở Dynamic Type 200%:** Nút "Xác nhận thanh toán" bị đẩy ra khỏi màn hình trên hộp thoại cố định chiều cao hoặc giá khuyến mãi đè lên nút tăng/giảm số lượng.
10. **Lỗi parse số thập phân theo Locale Châu Âu/Việt Nam:** Nhập cân nặng, khoảng giá hoặc số tiền có dấu phẩy `,` thay vì dấu chấm `.` làm ứng dụng hiểu sai số tiền hoặc từ chối cho đặt hàng.

---

## 9. Công cụ Kiểm tra & Gỡ lỗi tầng OS (Debugging & Inspection Tools)

| Nền tảng | Công cụ / Tiện ích | Mục đích sử dụng thực chiến cho QA |
| :--- | :--- | :--- |
| **iOS / macOS** | **Xcode Accessibility Inspector** | Kiểm tra nhanh Dynamic Type (cỡ chữ lên AX5), Dark Mode, High Contrast, Reduce Motion và nhãn VoiceOver |
| **iOS / macOS** | **Xcode Instruments (Allocations / Leaks)** & **Console.app** | Phát hiện rò rỉ bộ nhớ dẫn tới Jetsam OOM kill; xem log hệ thống (bao gồm log xác thực AASA Universal Links `swcd`) |
| **iOS Simulator** | **`xcrun simctl`** | Cấp/thu hồi quyền tự động, bật Dark Mode, gửi Universal Link, giả lập bộ nhớ/môi trường nhanh |
| **Android** | **Developer Options** (*Don't keep activities*, *Force RTL layout*, *Background process limit*) | Bắt nhanh lỗi State Restoration, lỗi gương RTL và hành vi thiếu RAM không cần chờ máy thật bị đầy |
| **Android** | **`adb shell` (`dumpsys`, `pm`, `am`)** | Ép Doze Mode, giả lập Process Death, kiểm tra trạng thái xác thực App Links, thu hồi quyền nóng |
| **Android** | **Android Studio Profiler** | Theo dõi CPU, Memory, Energy (WakeLock/Jobs) và hiện tượng Thermal/Jank |
| **Windows / macOS / TV** | **Activity Monitor / Task Manager / Event Viewer / tvOS Developer HUD** | Đo RAM/CPU leak khi treo app dài giờ, xem crash dump OS, kiểm tra tốc độ khung hình trên TV |

### Một số câu lệnh CLI thực dụng tầng OS

```bash
# 1. Android: Gia lap Process Death khi app dang nam nen (khong dung force-stop)
adb shell am kill com.minishop.app

# 2. Android: Ep thiet bi vao Doze Mode sau khi tat man hinh de test Push Notification
adb shell dumpsys battery unplug
adb shell dumpsys deviceidle force-idle
# Khoi phuc lai binh thuong sau khi test xong:
adb shell dumpsys deviceidle unforce
adb shell dumpsys battery reset

# 3. Android: Kiem tra xac thuc App Links (domain verification status)
adb shell pm get-app-links com.minishop.app

# 4. Android: Thu hoi quyen Camera ngay lap tuc
adb shell pm revoke com.minishop.app android.permission.CAMERA

# 5. iOS Simulator: Bat Dark Mode va test Universal Link truc tiep
xcrun simctl ui booted appearance dark
xcrun simctl openurl booted "https://minishop.test/orders/MS-1001"
```

---

## 10. Tóm tắt & Lưu ý thực chiến (Summary & Release Takeaways)

- **Luôn kiểm thử vòng đời Process Death & State Restoration:** Không bao giờ giả định RAM là vô hạn; mọi luồng nhiều bước như Checkout **MiniShop ↔ Wallet ABC** bắt buộc phải sống sót khi bị OS kill ở nền.
- **Tôn trọng quyền riêng tư & luồng Fallback:** Xin quyền đúng thời điểm (Just-in-time), hỗ trợ *Limited Photos* và *Approximate Location*, luôn cung cấp nút mở OS Settings khi bị *Permanently Denied* và che mờ màn hình nhạy cảm trong App Switcher.
- **Đừng chỉ test ở cấu hình mặc định:** Trước mỗi kỳ phát hành lớn, hãy chạy ít nhất 1 vòng smoke test trên tổ hợp khắc nghiệt: **Dark Mode + Font 200% + Low Power Mode + Storage thấp + 12h Time Format + thay đổi sinh trắc học**.
- **Xác thực Deep Links trên bản ký Release thật:** Luôn kiểm tra lại file `.well-known` (`apple-app-site-association` và `assetlinks.json`) gắn với App ID / SHA-256 thật của môi trường Production để tránh hỏng toàn bộ chiến dịch marketing và luồng thanh toán quay về ứng dụng.

---

[← Trang chủ](../README.md) | [Chương 2: Kiểm thử Ứng dụng Mobile →](../02-mobile-app-testing/README.md)
