# Chương 3: Kiểm thử iPad, Tablet & Thiết bị Màn hình Gập (iPadOS, Android Large Screens & Foldables)

> [!IMPORTANT]
> Một sai lầm kinh điển trong phát triển ứng dụng đa nền tảng là coi iPad hay Android Tablet chỉ là **"một chiếc điện thoại phóng to"**. Trên thực tế, người dùng Tablet và thiết bị màn hình gập (Foldables) sử dụng ứng dụng theo những cách hoàn toàn khác: mở **MiniShop** song song với **Wallet ABC** trong chế độ chia đôi màn hình, gắn bàn phím Bluetooth/Trackpad làm việc ngang màn hình, viết tay bằng Apple Pencil, hoặc gập–mở màn hình ngay giữa quá trình thanh toán.

---

## 1. Tại sao Tablet KHÔNG phải là "Điện thoại Phóng to"? (Adaptive UI & Large Screen Architecture)

Khi đưa giao diện điện thoại kéo giãn thẳng lên màn hình 11"–13", ứng dụng sẽ xuất hiện hàng loạt khuyết điểm nghiêm trọng: ô nhập liệu kéo dài cả gang tay, ảnh sản phẩm bị bể nét hoặc kéo méo tỉ lệ, khoảng trắng mênh mông lãng phí và các thao tác ở hai góc đối diện trở nên cực kỳ mỏi tay.

### So sánh kiến trúc giao diện: Phone vs Tablet vs Foldable

| Khía cạnh thiết kế & QA | Smartphone (Compact) | iPad / Android Tablet (Expanded) | Foldable (Biến hình động) |
| :--- | :--- | :--- | :--- |
| **Bố cục hiển thị (Layout)** | 1 cột dọc (Single Column), danh sách lưới 2 cột | **Master-Detail / Split Column** (VD: Trái là danh sách đơn hàng, Phải là chi tiết đơn); lưới 3–5 cột | Tự động chuyển mượt giữa 1 cột (khi gập) ↔ 2 cột Master-Detail (khi mở) mà không mất state |
| **Thanh điều hướng (Navigation)** | Bottom Navigation Bar (dễ chạm bằng ngón cái) | **Sidebar / Navigation Rail** đặt bên cạnh trái (tránh thanh tab dưới đáy bị kéo giãn xấu xí) | Tự chuyển Bottom Bar → Navigation Rail khi mở màn hình rộng |
| **Modal, Sheet & Popover** | Action Sheet & Bottom Sheet trượt từ cạnh dưới màn hình | **Centered Modal Dialog** hoặc **Popover gắn điểm neo (Anchor)** ngay cạnh nút vừa bấm | Không mở rộng hộp thoại tràn toàn màn hình (phải giới hạn `maxWidth` hợp lý) |
| **Đa nhiệm & Cửa sổ** | Chủ yếu 1 app toàn màn hình | **Split View**, **Slide Over**, **Stage Manager**, **Samsung DeX**, màn hình phụ | Chia đôi màn hình (Multi-Window) song song 2 app + **Tabletop / Flex Mode** |
| **Phương thức nhập liệu** | Cảm ứng ngón tay (Touch) | Touch + **External Keyboard** + **Trackpad/Mouse** + **Apple Pencil / Stylus** | Touch trên 2 màn hình tách biệt + Stylus trên màn hình trong |

### Cạm bẫy kinh điển trên iPad: Crash `UIPopoverPresentationController`!

> [!CAUTION]
> **Lỗi crash 100% chỉ xảy ra trên iPad mà KHÔNG BAO GIỜ xuất hiện khi test trên iPhone:**
> Trên iPhone, khi lập trình viên mở một Action Sheet (`UIAlertController.Style.actionSheet`) hoặc hộp thoại Chia sẻ (`UIActivityViewController`), hệ thống tự động trượt hộp thoại đó từ cạnh dưới màn hình.
> Tuy nhiên trên **iPad**, iPadOS **bắt buộc** hiển thị các hộp thoại này dưới dạng **Popover** gắn vào một điểm neo cụ thể (`popoverPresentationController.sourceView` / `sourceRect` hoặc `barButtonItem`). Nếu lập trình viên quên khai báo điểm neo này, ứng dụng **MiniShop sẽ crash ngay lập tức với `NSGenericException`** ngay giây phút người dùng bấm nút **"Chia sẻ sản phẩm"**, **"Chọn ảnh đánh giá"** hoặc **"Chọn phương thức giao hàng"** trên iPad!

---

## 2. Các Chế độ Đa nhiệm trên iPadOS (iPadOS Multitasking Modes)

Trên iPadOS, kích thước cửa sổ của **MiniShop** không cố định mà thay đổi liên tục theo thao tác kéo thả của người dùng. Hệ điều hành báo hiệu sự thay đổi này qua **Horizontal / Vertical Size Classes (`Regular` ↔ `Compact`)**.

```mermaid
flowchart TD
    Root["MiniShop tren iPadOS"] --> FS["Full Screen (100% - Regular Width)"]
    Root --> SV["Split View (Chia doi voi Wallet ABC)"]
    Root --> SO["Slide Over (Cua so noi - Compact Width)"]
    Root --> SM["Stage Manager (Cua so tu do / Da cua so)"]
    Root --> ED["External Display (Man hinh ngoai 16:9 / 4K)"]

    SV --> SV1["1/3 Man hinh (Compact - Layout 1 cot)"]
    SV --> SV2["1/2 Man hinh (Compact / Regular tuy kich co iPad)"]
    SV --> SV3["2/3 Man hinh (Regular - Layout Master-Detail)"]

    SM --> SM1["Thay doi kich thuoc bat ky (Live Resizing)"]
    SM --> SM2["Mo 2 cua so MiniShop cung luc (Multi-Window Scene Sync)"]
```

### Checklist kiểm thử Đa nhiệm iPadOS cho MiniShop

1. **Split View (`1/3`, `1/2`, `2/3`):**
   - Mở **MiniShop** ở bên trái và **Wallet ABC** (hoặc Safari) ở bên phải.
   - Kéo thanh chia màn hình qua lại giữa `2/3 → 1/2 → 1/3`: khi chuyển từ `Regular` sang `Compact`, thanh Sidebar phải thu gọn thành Drawer/Bottom Tab hợp lý, không bị chồng chữ hay biến mất nút "Thanh toán".
   - Kiểm tra **Drag and Drop** giữa hai app (ví dụ kéo mã đơn hàng `MS-3099` hoặc ảnh sản phẩm từ MiniShop thả sang Ghi chú/Chat).
2. **Slide Over:**
   - Thu nhỏ MiniShop thành cửa sổ nổi dạng iPhone nằm đè lên ứng dụng khác.
   - Mở bàn phím ảo trong Slide Over: kiểm tra bàn phím nổi (Floating Keyboard) không che mất ô nhập mã giảm giá hay nút gửi OTP.
3. **Stage Manager & Multi-Window (Đa cửa sổ):**
   - Mở **2 cửa sổ MiniShop song song** (cửa sổ A đang xem Chi tiết sản phẩm, cửa sổ B đang mở Giỏ hàng).
   - Bấm **"Thêm vào giỏ"** ở cửa sổ A → **cửa sổ B phải tự động đồng bộ cập nhật danh sách sản phẩm và tổng tiền ngay lập tức** (kiểm tra đồng bộ state xuyên `UIScene`, tránh ghi đè dữ liệu cũ làm mất giỏ hàng!).
   - Kéo góc cửa sổ thay đổi kích thước liên tục (Live Resizing) để bắt lỗi giật layout, cắt ảnh hoặc crash constraint.
4. **External Display Support (Màn hình ngoài qua USB-C/Thunderbolt):**
   - Kiểm tra hiển thị ở độ phân giải rộng (16:9 / 4K), mật độ điểm ảnh (DPI) khác với màn hình Retina của iPad, và trải nghiệm di chuyển chuột mượt giữa 2 màn hình.

---

## 3. Xoay màn hình & Cạm bẫy Trạng thái (Orientation & Rotation Traps)

Người dùng Tablet xoay máy giữa **Portrait (Dọc)** và **Landscape (Ngang)** thường xuyên hơn người dùng điện thoại rất nhiều — đặc biệt khi họ gắn bao da bàn phím (luôn đặt ngang) rồi tháo ra cầm tay đọc nội dung (đặt dọc).

### Những thời điểm xoay màn hình "chết người" cần test trên MiniShop

- **Đang điền form Checkout / Địa chỉ giao hàng:** Nhập dở họ tên, số điện thoại, ghi chú đơn hàng và chọn phương thức **Wallet ABC** → xoay `Portrait → Landscape → Portrait`.
  - **Cạm bẫy Android Activity Recreation:** Theo thiết kế mặc định của Android, khi xoay màn hình hoặc đổi kích thước cửa sổ, hệ thống sẽ **hủy hoàn toàn `Activity` cũ và tạo lại một `Activity` mới** (`onDestroy` → `onCreate`). Nếu lập trình viên lưu dữ liệu trong biến thông thường của `Activity`/`Fragment` thay vì `ViewModel` + `SavedStateHandle` (hoặc `rememberSaveable` trong Jetpack Compose), **toàn bộ form đang nhập sẽ bị xóa sạch về rỗng và các hộp thoại đang mở sẽ biến mất!**
- **Đang gọi API tải danh sách sản phẩm / thanh toán:** Xoay màn hình 3 lần liên tiếp trong lúc spinner đang chạy → kiểm tra bằng Proxyman xem app có vô tình bắn lặp lại 3 lần gọi API `POST /orders` hay `GET /products` do gọi mạng trực tiếp trong `onCreate` hay không!
- **Đang xem Video review hoặc mở Camera quét mã QR Wallet ABC:**
  - Video phải giữ nguyên vị trí giây đang phát (không tự quay về `00:00`), không bị kéo dẹt tỉ lệ khung hình.
  - Camera quét mã QR phải tự cập nhật hướng xem trước (preview orientation) chuẩn — không bị xoay ngang 90 độ khiến người dùng đưa mã QR vào khung ngắm không thể quét được!
- **Đang mở Popover / Dropdown / Bottom Sheet:** Khi xoay máy, Popover trên iPad phải tự cập nhật lại vị trí neo theo tọa độ mới của nút bấm (không bị trôi lơ lửng giữa màn hình hoặc dính kẹt ở góc khuất).
- **Khóa xoay cứng (Orientation Lock Anti-pattern):** Tránh khóa cứng MiniShop chỉ chạy Portrait trên iPad — người dùng đang gắn Magic Keyboard đặt ngang sẽ phải nghiêng cổ đọc màn hình dọc, rất dễ nhận đánh giá 1 sao và bị phản ánh về trải nghiệm iPadOS.

---

## 4. Đa phương thức Nhập liệu trên Tablet (Keyboard, Trackpad/Mouse & Stylus)

Trên Tablet, màn hình cảm ứng không còn là cách nhập liệu duy nhất. QA cần kiểm thử đủ 3 phương thức nhập liệu mở rộng sau:

| Phương thức nhập liệu | Hạng mục kiểm thử bắt buộc trên MiniShop | Lỗi thường gặp trong thực tế |
| :--- | :--- | :--- |
| **External Bluetooth Keyboard / Magic Keyboard** | Thứ tự phím **`Tab` / `Shift + Tab`** đi đúng luồng logic (Họ tên → SĐT → Địa chỉ → Nút Thanh toán); phím **`Enter`** để tìm kiếm/submit form; phím **`Escape`** để đóng modal/popup; phím mũi tên cuộn danh sách; phím tắt (`Cmd + F` tìm kiếm) | **Focus Trap:** bấm `Tab` bị nhảy lung tung vào nền phía sau modal hoặc không bao giờ tới được nút "Thanh toán"; thiếu vòng sáng báo vị trí focus (**Focus Ring**); bấm `Enter` xuống dòng thay vì gửi mã OTP |
| **Trackpad / Chuột (Mouse Pointer)** | Hiệu ứng **Hover State** khi rê con trỏ qua thẻ sản phẩm và nút bấm; hình dạng con trỏ thay đổi hợp lý (I-beam trên ô text, bàn tay/hiệu ứng từ tính trên nút bấm iPadOS); **Right-click** mở Context Menu; cuộn mượt bằng bánh xe chuột / 2 ngón | Không cuộn được trang danh sách bằng bánh xe chuột; hover làm kẹt tooltip che mất nút mua hàng; không chọn được văn bản mã đơn hàng bằng thao tác kéo chuột |
| **Apple Pencil / S Pen (Stylus)** | **Scribble (iPadOS):** viết tay trực tiếp bằng bút vào ô tìm kiếm hoặc ô ghi chú đơn hàng → hệ thống chuyển thành văn bản chính xác; **Palm Rejection:** tì lòng bàn tay lên màn hình khi viết/ký xác nhận giao hàng | Tì lòng bàn tay làm kích hoạt nhầm nút **"Hủy đơn"** hoặc làm trang tự cuộn nhảy lung tung; ô nhập tùy chỉnh (custom text field) không nhận văn bản từ Scribble |

---

## 5. Android Tablets & Thiết bị Màn hình Gập (Android Large Screens & Foldables)

Hệ sinh thái Android màn hình lớn ngày càng phổ biến với các thiết bị **Galaxy Z Fold**, **Galaxy Z Flip**, **Pixel Fold**, **Galaxy Tab** và **Pixel Tablet**. Đặc thù lớn nhất của dòng Foldable là **hình dạng vật lý thay đổi ngay trong lúc ứng dụng đang chạy**.

```mermaid
stateDiagram-v2
    [*] --> Folded
    state "Folded / Cover Screen (Man hinh ngoai hep ~21:9)" as Folded
    state "Half-Opened / Tabletop Mode (Gap 90 do)" as Tabletop
    state "Unfolded / Flat Mode (Man hinh trong vuong ~6:5)" as Unfolded

    Folded --> Unfolded : Mo gap man hinh - App Continuity giu nguyen state
    Unfolded --> Folded : Gap man hinh lai - Khong crash hoac mat du lieu
    Unfolded --> Tabletop : Gap 90 do dat tren ban - Chia nua tren Video va nua duoi Control
    Tabletop --> Unfolded : Mo phang hoan toan - Gop lai giao dien day du
```

### 4 Điểm kiểm thử đặc thù cho Thiết bị Màn hình Gập (Foldables)

1. **App Continuity (Chuyển tiếp liền mạch Folded ↔ Unfolded):**
   - Bắt đầu luồng đặt hàng **MiniShop** trên màn hình ngoài hẹp (`~21:9`) của Galaxy Z Fold, điền xong địa chỉ giao hàng và đang ở bước xác nhận **Wallet ABC** → **mở màn hình trong** (`~6:5`) và sau đó **gập lại**.
   - **Oracle bắt buộc:** App không bị khởi động lại về màn hình Home, không crash, giữ nguyên đúng vị trí cuộn, dữ liệu form đang nhập và phiên giao dịch hiện tại.
2. **Tabletop / Flex Mode & Vùng Rãnh gập (Hinge Crease Avoidance):**
   - Khi gập máy ở góc 90 độ đặt trên mặt bàn (Posture `HALF_OPENED` với `FoldingFeature`), nội dung xem (video sản phẩm, livestream MiniShop, khung ngắm camera) nên đặt ở **nửa màn hình trên**, còn thanh điều khiển / khung bình luận / nút mua hàng đặt ở **nửa màn hình dưới**.
   - **Kiểm chứng chống đè nếp gập:** Tuyệt đối không đặt nút CTA **"Thanh toán"**, mã QR **Wallet ABC**, hay các dòng chữ quan trọng nằm vắt ngang chính giữa rãnh gập (hinge/crease) khiến chữ bị bóp méo và khó bấm chính xác!
3. **Tỉ lệ màn hình gần vuông & Letterboxing:**
   - Màn hình trong của thiết bị gập có tỉ lệ gần vuông (`~6:5`). Nếu MiniShop khai báo `android:resizeableActivity="false"` hoặc khóa tỉ lệ cố định, hệ thống sẽ ép hiển thị viền đen hai bên (**Letterboxing**) — gây xấu giao diện và làm mất điểm chất lượng ứng dụng màn hình lớn trên Google Play (**Large Screen App Quality Guidelines**).
4. **Vị trí Camera đục lỗ thay đổi khi mở gập:**
   - Màn hình ngoài có camera ở chính giữa trên cùng, còn màn hình trong lại có camera nằm lệch bên phải (hoặc ẩn dưới màn hình). Kiểm tra thanh tiêu đề và nút giỏ hàng ở góc trên không bị camera che khuất ở cả hai trạng thái mở/gập và cả 4 hướng xoay.

---

## 6. Cạm bẫy Apple Guideline 2.4.1 (iPad Compatibility Trap)

> [!WARNING]
> **Sự thật khiến rất nhiều đội ngũ iPhone-only bị Apple từ chối (Reject) ngay sát ngày ra mắt:**
> Theo **App Store Review Guideline 2.4.1**, ngay cả khi ứng dụng **MiniShop** chỉ đánh dấu hỗ trợ **iPhone-only** (không bật hỗ trợ iPad Native), **đội ngũ Apple App Review vẫn thường xuyên cài đặt và kiểm duyệt ứng dụng của bạn trực tiếp trên một chiếc iPad thật** chạy ở chế độ tương thích (**iPad Compatibility Mode — 1x/2x scale**)!

### Những lỗi thường khiến app iPhone-only bị Reject khi Apple chạy trên iPad:
- **Tính năng phụ thuộc SIM / Điện thoại không có Fallback:** Nút *"Gọi hotline hỗ trợ"* gọi thẳng `tel://1900xxxx` mà không kiểm tra `canOpenURL` — trên iPad Wi-Fi bấm vào im re không có bất kỳ phản hồi nào (nên hiển thị hộp thoại chứa số điện thoại kèm nút **"Sao chép số"**!).
- **Hardcode kích thước màn hình theo đời iPhone:** Giao diện tính tọa độ cố định theo `UIScreen.main.bounds` bị cắt xén nút "Thanh toán" hoặc mất nút "Đóng (X)" trên hộp thoại quảng cáo ở chế độ Compatibility Mode 2x trên iPad.
- **Crash Popover (`UIPopoverPresentationController`):** Vẫn có thể xảy ra một số lỗi hiển thị sheet/share trong chế độ tương thích nếu viết cấu hình trình chiếu sai chuẩn.
- **Lệch hướng Camera / Quét mã QR:** Khung quét mã QR **Wallet ABC** bị lệch vùng nhận diện khi hiển thị trên màn hình tỉ lệ 4:3 của iPad.

**Quy tắc vàng cho QA:** Trước mỗi đợt nộp App Store, **LUÔN chạy một vòng smoke test toàn bộ luồng chính của MiniShop iPhone-only trên iPad Simulator (hoặc iPad thật)** để chặn đứng rủi ro reject Guideline 2.4.1!

---

## 7. Công cụ Kiểm thử & Giả lập Tablet / Foldable (Debugging & Inspection Tools)

| Nền tảng | Công cụ / Tính năng | Ứng dụng thực chiến cho QA |
| :--- | :--- | :--- |
| **iPadOS** | **Xcode iPad Simulators** (iPad Pro 13", iPad Air, iPad mini) | Test đầy đủ Split View, Slide Over, Stage Manager, xoay 4 hướng (`Cmd + Left/Right`), Popover anchor và chế độ chạy app iPhone-only trên iPad |
| **iPadOS** | **Simulator External Display & Hardware Keyboard** | Mở `I/O → External Displays` để giả lập màn hình ngoài; bật `I/O → Keyboard → Connect Hardware Keyboard` (`Shift + Cmd + K`) để test Tab order & phím tắt |
| **Android** | **Android Studio Resizable Emulator** | Một máy ảo duy nhất cho phép **chuyển nóng tức thì** giữa 4 cấu hình: **Phone ↔ Foldable ↔ Tablet ↔ Desktop** để test Adaptive Layout và Continuity |
| **Android** | **Emulator Extended Controls → Virtual Sensors (Device Pose)** | Kéo thanh trượt góc gập bản lề (Hinge Angle từ `0°` đến `180°`) để kiểm thử trạng thái **Closed**, **Half-Opened (Tabletop)** và **Flat** |
| **Android** | **Layout Inspector & `adb shell wm`** | Kiểm tra `WindowSizeClass` (`Compact` / `Medium` / `Expanded`) và thay đổi nhanh độ phân giải/DPI để bắt lỗi layout tràn viền |
| **Thiết bị thật / Cloud** | **Real Device Cloud (Galaxy Z Fold, iPad Pro, Samsung DeX)** | Kiểm tra cảm giác cầm nắm thực tế, Palm Rejection với Apple Pencil/S Pen, bàn phím Bluetooth thật và hành vi cửa sổ Samsung DeX |

### Một số lệnh `adb` hỗ trợ kiểm thử màn hình lớn trên Android

```bash
# 1. Kiem tra kich thuoc va mat do diem anh hien tai cua thiet bi
adb shell wm size
adb shell wm density

# 2. Gia lap nhanh do phan giai man hinh rong (Tablet) va khoi phuc lai mac dinh
adb shell wm size 1600x2560
adb shell wm density 320
# Khoi phuc mac dinh sau khi test:
adb shell wm size reset
adb shell wm density reset

# 3. Kiem tra goc xoay va ep xoay man hinh ngang (Landscape = 1, Portrait = 0)
adb shell settings put system accelerometer_rotation 0
adb shell settings put system user_rotation 1
```

---

## 8. Ma trận Thiết kế Test Case (Tablet & Foldable Test Case Design Matrix)

| ID | Nhóm kiểm thử | Kịch bản cụ thể (MiniShop ↔ Wallet ABC) | Điều kiện / Bước thao tác | Kết quả kỳ vọng (Oracle) |
| :--- | :--- | :--- | :--- | :--- |
| `TAB-01` | iPad Popover Anchor | Bấm nút **"Chia sẻ sản phẩm"**, **"Chọn ảnh đánh giá"** và **"Xóa khỏi giỏ"** (Action Sheet) trên iPad | Mở MiniShop trên iPad thật/Simulator; bấm từng nút mở Action Sheet / Share Sheet ở cả Portrait và Landscape | **Tuyệt đối không crash** `UIPopoverPresentationController`; Popover neo đúng vào nút vừa bấm và tự cập nhật vị trí khi xoay màn hình |
| `TAB-02` | iPadOS Split View | Chạy **MiniShop** song song **Wallet ABC** ở các tỉ lệ `2/3`, `1/2`, `1/3` và chuyển đổi qua lại liên tục | Mở Split View hai app; kéo thanh chia màn hình qua cả 3 mốc khi đang ở trang Giỏ hàng và Checkout | Giao diện tự thích nghi mượt giữa 2 cột (`Regular`) và 1 cột (`Compact`); không chồng chữ, không mất nút "Thanh toán", không cắt mã QR |
| `TAB-03` | iPadOS Stage Manager Multi-Window | Mở 2 cửa sổ MiniShop song song: cửa sổ A thêm sản phẩm mới vào giỏ, cửa sổ B đang mở trang Giỏ hàng | Kích hoạt Stage Manager; mở 2 window MiniShop; thao tác thêm/xóa sản phẩm ở cửa sổ A | Cửa sổ B tự động cập nhật badge và danh sách sản phẩm trong giỏ hàng đồng bộ tức thì, không ghi đè dữ liệu cũ |
| `TAB-04` | iPadOS Slide Over & Keyboard | Kéo MiniShop vào chế độ **Slide Over** đè lên Safari, sau đó mở ô nhập mã voucher | Mở Slide Over → chạm vào ô nhập mã `MINISHOP20` | Bàn phím ảo hiển thị gọn gàng không che ô nhập và nút "Áp dụng"; có thể kéo thả mã voucher từ Safari thả thẳng vào ô nhập |
| `TAB-05` | Orientation & Rotation State | Đang điền form địa chỉ giao hàng, đang phát video review sản phẩm và đang mở modal chọn voucher → xoay `Portrait ↔ Landscape` 4 lần | Test trên cả iPadOS và Android Tablet (bật kiểm tra Activity recreation) | Giữ nguyên 100% dữ liệu form đã nhập, video phát tiếp đúng thời điểm cũ không bị giật về `00:00`, không bắn lặp API, modal không tự biến mất |
| `TAB-06` | External Keyboard Navigation | Hoàn tất quy trình tìm kiếm sản phẩm và điền form Checkout chỉ bằng **bàn phím Bluetooth** (không chạm màn hình) | Gắn Magic Keyboard / Bluetooth Keyboard; dùng `Tab`, `Shift+Tab`, `Enter`, `Escape`, phím mũi tên | Focus di chuyển đúng thứ tự logic với Focus Ring rõ ràng; `Enter` submit được tìm kiếm/form; `Escape` đóng được modal; không bị Focus Trap |
| `TAB-07` | Trackpad & Apple Pencil | Rê chuột/Trackpad qua các nút bấm và dùng **Apple Pencil Scribble** viết tay địa chỉ giao hàng trong khi tì lòng bàn tay lên màn hình | Kết nối chuột/Trackpad và Apple Pencil trên iPad | Có Hover state rõ ràng, cuộn được bằng chuột; Scribble chuyển chữ viết tay thành văn bản chính xác; **Palm Rejection** không bấm nhầm nút bên cạnh |
| `TAB-08` | Foldable App Continuity | Đang điền thông tin giao hàng và bước thanh toán **Wallet ABC** trên màn hình ngoài (Cover Screen) → mở gập sang màn hình trong → gập lại | Thực hiện trên Galaxy Z Fold / Android Resizable Emulator chuyển nóng `Folded ↔ Unfolded` | Chuyển đổi liền mạch không crash, không reset về trang chủ, giữ nguyên vị trí cuộn, giỏ hàng và toàn bộ nội dung đang nhập |
| `TAB-09` | Foldable Tabletop Mode & Hinge | Gập thiết bị 90 độ đặt lên bàn (**Half-Opened / Tabletop**) khi đang xem livestream bán hàng hoặc quét mã QR | Chỉnh góc gập ~90° trong lúc mở màn hình livestream / thanh toán | Video hiển thị gọn ở nửa trên, khu vực bình luận & nút mua hàng ở nửa dưới; **không có chữ hay nút bấm nào nằm đè lên rãnh gập (Hinge)** |
| `TAB-10` | Apple Guideline 2.4.1 (iPhone-only on iPad) | Chạy bản build MiniShop iPhone-only trên iPad Wi-Fi ở chế độ Compatibility Mode (1x & 2x); thử nút gọi hotline và luồng thanh toán | Cài bản iPhone-only lên iPad Wi-Fi (không SIM); chạy trọn luồng từ Đăng nhập → Hotline → Thanh toán | Không bị cắt nút CTA ở chế độ 2x; nút gọi hotline hiển thị fallback sao chép số điện thoại thân thiện (không im lặng vô phản hồi); Camera QR căn chuẩn |

---

## 9. Top 10 Lỗi Thực Chiến hay gặp trên iPad, Tablet & Foldable ("Những điểm hay gặp lỗi")

1. **Crash ngay lập tức trên iPad do thiếu Popover Anchor (`UIPopoverPresentationController`):** Lỗi số 1 của các đội ngũ chỉ test trên iPhone — bấm nút Chia sẻ sản phẩm hoặc Action Sheet là văng app ngay lập tức.
2. **Mất sạch dữ liệu form khi xoay màn hình trên Android Tablet:** Quên dùng `ViewModel`/`SavedStateHandle` khiến `Activity` bị tạo lại khi xoay máy, xóa trắng địa chỉ và thông tin giao hàng khách vừa kỳ công nhập.
3. **Bắn lặp API thanh toán / tải dữ liệu mỗi lần xoay máy hoặc kéo đổi kích thước cửa sổ:** Gọi hàm fetch API trực tiếp trong vòng đời tạo View mà không kiểm tra state đã tải, gây tải nặng server và rủi ro lặp giao dịch.
4. **Hỏng hoàn toàn giao diện khi kéo Split View xuống `1/3` màn hình:** Cột danh sách sản phẩm và chữ bị bóp nghẹt, chồng đè lên nhau vì Dev thiết kế cứng theo bề rộng toàn màn hình iPad thay vì phản ứng theo `Size Class` / `WindowSizeClass`.
5. **Mất đồng bộ giỏ hàng giữa 2 cửa sổ Stage Manager:** Thêm hàng ở cửa sổ 1 nhưng cửa sổ 2 vẫn giữ bản snapshot giỏ hàng cũ; khi người dùng bấm thanh toán ở cửa sổ 2 thì đơn hàng thiếu sản phẩm hoặc sai tổng tiền.
6. **Bị Apple Reject theo Guideline 2.4.1 dù app chỉ làm cho iPhone:** Quên test bản iPhone-only trên iPad Wi-Fi, để sót nút gọi điện thoại `tel://` chết lặng và pop-up quảng cáo bị cắt mất nút đóng ở chế độ zoom 2x.
7. **Reset về màn hình Home khi mở gập Galaxy Z Fold (Broken App Continuity):** Người dùng đang nhập mã xác nhận **Wallet ABC** trên màn hình ngoài, mở màn hình to ra cho dễ nhìn thì app tự khởi động lại và hủy mất phiên thanh toán!
8. **Nút "Thanh toán" hoặc mã QR nằm đúng giữa nếp gập màn hình Foldable:** Không đọc vùng `FoldingFeature` của OS khiến thành phần tương tác quan trọng bị chia đôi ngay bản lề, rất khó chạm và quét mã.
9. **Bẫy Focus Trap khi dùng bàn phím Bluetooth trên iPad:** Người dùng cắm Magic Keyboard không thể dùng phím `Tab` để đi tới nút "Đặt hàng" hoặc bấm phím `Escape` không đóng được cửa sổ chọn voucher.
10. **Camera quét mã QR bị xoay lệch 90 độ ở chế độ Landscape:** Khi iPad đặt ngang trên giá đỡ bàn phím, hình ảnh camera hiển thị bị nghiêng ngang, làm khách hàng phải cầm cả chiếc iPad nặng xoay dọc lại mới quét được mã **Wallet ABC**.

---

## 10. Tóm tắt & Lưu ý thực chiến (Summary & Release Takeaways)

- **Thiết kế và kiểm thử theo Adaptive Size Class, không theo tên thiết bị:** Kiểm tra ứng dụng phản ứng ra sao khi kích thước cửa sổ thay đổi linh hoạt (**Split View 1/3–1/2–2/3**, **Slide Over**, **Stage Manager**, **Folded ↔ Unfolded**), chứ không chỉ nhìn tĩnh ở màn hình Full Screen.
- **Săn lỗi Popover & Activity Recreation sớm nhất có thể:** Mọi Action Sheet, Share Sheet, Picker trên iPad phải có anchor rõ ràng; mọi màn hình nhập liệu trên Android Tablet/Foldable phải giữ nguyên state khi xoay máy hoặc gập–mở màn hình.
- **Mở rộng phạm vi kiểm thử Input:** Đừng chỉ chạm ngón tay — hãy dành một lượt test riêng cho **External Keyboard (Tab/Enter/Esc)**, **Trackpad/Mouse (Hover/Scroll)** và **Apple Pencil / Stylus (Scribble & Palm Rejection)**.
- **Luôn nhớ Apple Guideline 2.4.1:** Dù sản phẩm là **iPhone-only**, chạy smoke test trên iPad Wi-Fi vẫn là bước kiểm soát chất lượng bắt buộc trước khi gửi bản build lên App Store Connect.

---

[← Chương 2: Kiểm thử Ứng dụng Mobile](../02-mobile-app-testing/README.md) | [Chương 4: Kiểm thử Web & Mobile Web →](../04-web-and-mobile-web-testing/README.md)
