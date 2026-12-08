# Chương 5: Kiểm thử Thiết bị Đặc biệt — Smart TV, Smartwatch & Kiosk/POS

> [!IMPORTANT]
> **Thay đổi hoàn toàn hệ quy chiếu QA:** Trên điện thoại, người dùng cầm màn hình cách mắt 30 cm và chạm chính xác vào bất kỳ điểm ảnh nào. Trên **Smart TV**, người dùng ngồi cách màn hình **~3 mét (10 feet)**, không có cảm ứng, không có chuột chuẩn, và chỉ điều khiển bằng **5 phím mũi tên + OK** trên một chiếc Remote — trong khi phần cứng bên trong nhiều chiếc TV chỉ yếu ngang một chiếc điện thoại giá rẻ 5 năm trước!

Chương này trang bị kiến thức thực chiến để kiểm thử ứng dụng **Smart TV** (minh họa qua **`MiniShop TV`** — ứng dụng mua sắm trực tuyến & Live Shopping trên TV, kết nối thanh toán **`Wallet ABC`**), đồng thời cung cấp cẩm nang nhanh cho **Smartwatch** và hệ thống **Kiosk / POS tự phục vụ**.

---

## 1. Thiết kế & Kiểm thử 10-Foot UI (Smart TV Platforms)

Thị trường Smart TV bị phân mảnh rất mạnh về hệ điều hành và công nghệ phát triển (Native Android/Kotlin, SwiftUI/UIKit, hoặc Web-based HTML5 trên Tizen/webOS):

| Nền tảng Smart TV | Công nghệ ứng dụng phổ biến | Đặc thù điều khiển (Input) | Rủi ro QA đặc trưng |
| :--- | :--- | :--- | :--- |
| **Android TV / Google TV** | Kotlin/Java (Leanback / Compose for TV), React Native TV | D-Pad 5 hướng + Back + Home + Voice Search | Phân mảnh cấu hình cực lớn (từ Nvidia Shield mạnh đến TV box 1GB RAM rất yếu); Widevine L1 vs L3 DRM. |
| **Apple tvOS** | Swift (UIKit / SwiftUI Focus Engine) | **Siri Remote** (Clickpad 4 hướng + **Touchpad vuốt cảm ứng** + Back/Menu) | Cảm giác vuốt touchpad quán tính (parallax focus) dễ lướt quá mục tiêu; yêu cầu FairPlay DRM & kiểm duyệt khắt khe của App Store. |
| **Samsung Tizen** | Web App (HTML5/JS trên Chromium cũ tùy đời TV) | Samsung One Remote (D-Pad + nút Back/Exit riêng biệt) | Các đời TV 2019–2021 dùng nhân Chromium cũ thiếu nhiều tính năng JS/CSS mới; quản lý bộ nhớ trình duyệt cực kỳ gắt. |
| **LG webOS** | Web App (HTML5/JS/Enact) | **LG Magic Remote** (kết hợp **Air-Mouse con trỏ bay** + Con lăn + D-Pad!) | Chuyển đổi qua lại giữa chế độ **Pointer (lắc remote)** và **D-Pad (bấm mũi tên)** cực hay làm mất focus hoặc kẹt hover! |

### 1.1. Các Quy Tắc Vàng Của 10-Foot UI (Khoảng cách ~3 mét)

1. **5% Overscan Safe Area (Vùng An Toàn Tránh Cắt Mép):**
   - Nhiều mẫu TV vật lý (đặc biệt dòng tầm trung hoặc chế độ hình ảnh mặc định của nhà sản xuất) tự động phóng nhẹ hình ảnh thêm 3%–5% để che viền khung hình truyền hình (gọi là **Overscan**).
   - Trên màn hình Full HD (`1920x1080`), 5% mép màn hình tương đương **48px–96px** ở hai bên và **27px–54px** ở trên/dưới!
   - **Oracle kiểm thử:** Bật khung lưới kiểm tra Overscan — **KHÔNG** đặt logo `MiniShop TV`, tên sản phẩm, giá tiền, phụ đề video, hay nút "Mua ngay" sát mép `0px`. Mọi nội dung tương tác và văn bản quan trọng phải nằm gọn bên trong vùng an toàn 90% trung tâm (margin an toàn tối thiểu 5% mỗi cạnh).
2. **Độ dễ đọc chữ (Typography Legibility):**
   - Cỡ chữ nội dung (body text) tối thiểu **`24px–28px`** (trên hệ quy chiếu 1080p); tuyệt đối tránh chữ nhỏ `12px–16px` kiểu Web/Mobile hoặc font nét mảnh (`font-weight: 300`) vì thuật toán xử lý ảnh của TV sẽ làm mờ nét chữ khi nhìn từ 3 mét.
   - Giữ thông tin súc tích (tối đa 2–3 dòng mô tả) — không ai ngồi đọc điều khoản dài 2.000 chữ trên màn hình phòng khách!
3. **Độ tương phản & Chống chói trên đa dạng tấm nền (OLED / QLED / LCD):**
   - TV thường được xem trong phòng khách tối đèn. Nền trắng tinh `#FFFFFF` sẽ gây lóa mắt cực mạnh và tốn điện/gây lưu ảnh (burn-in) trên màn hình OLED.
   - Ưu tiên giao diện nền tối (Dark UI `#101218` – `#1A1D24`) kết hợp chữ sáng nhẹ `#F2F4F8` và độ tương phản `>= 4.5:1`. Kiểm tra thực tế trên cả TV độ sáng cao lẫn TV LCD cũ màu hơi nhạt để đảm bảo trạng thái Focus vẫn nổi bật tức thì.

---

## 2. Điều hướng Focus bằng D-Pad / Remote Control — Nguồn Gây Bug Số 1

Trên Smart TV, **Focus Engine** thay thế hoàn toàn con trỏ chuột và ngón tay. Mọi hành động đều xoay quanh 5 phím cốt lõi (`UP`, `DOWN`, `LEFT`, `RIGHT`, `OK / Select`) cùng phím `BACK` và `HOME` (cộng thêm vuốt touchpad trên Siri Remote và con trỏ bay trên LG Magic Remote).

```mermaid
flowchart TD
    A["App Launch / Screen Load"] --> B{"Co phan tu mac dinh nhan Focus?"}
    B -->|"Khong"| F1["LOI: Lost Initial Focus (Bam Remote khong phan hoi)"]
    B -->|"Co"| C["User nhan UP / DOWN / LEFT / RIGHT"]
    C --> D{"Focus di chuyen dung huong truc quan?"}
    D -->|"Bi bo qua nut"| F2["LOI: Unreachable Element"]
    D -->|"Bi nhot trong Modal/Player"| F3["LOI: Focus Trap"]
    D -->|"Khong thay vien sang"| F4["LOI: Invisible Focus Ring"]
    D -->|"Hop le"| E["Cap nhat Focus moi (Scale + Bright Border)"]
    E --> G{"API Refresh / Item bien mat?"}
    G -->|"Co va khong co fallback"| F5["LOI: Lost Focus (Con tro bien mat!)"]
    G -->|"Co va chuyen sang item ke ben"| E
    E --> H["User nhan BACK"]
    H --> I{"Back Stack xac dinh ro rang?"}
    I -->|"Vong lap vo tan"| F6["LOI: Broken Back-Stack Loop"]
    I -->|"Ve man truoc / Hoi thoat o Home"| J["Trang thai on dinh"]
```

### 5 Cái Bẫy Focus Chết Người QA Bắt Buộc Phải Test Từng Màn Hình

| Loại lỗi Focus | Triệu chứng thực tế trên `MiniShop TV` | Cách QA chủ động săn lỗi |
| :--- | :--- | :--- |
| **1. Focus Trap (Bẫy Focus)** | Người dùng mở bộ lọc giá, modal chọn màu sắc, hoặc thanh điều khiển video Live Shopping → bấm mọi phím mũi tên lẫn `BACK` đều **không thoát ra được**, bị nhốt vĩnh viễn bên trong! | Mở tất cả modal, popup lỗi, thanh tua video, và menu trái (sidebar); thử di chuyển ra ngoài bằng cả phím mũi tên lẫn phím `BACK`. |
| **2. Lost Focus (Mất Con Trỏ)** | Đang focus vào sản phẩm Flash Sale số 1 → hết giờ Flash Sale, API tự refresh và ẩn sản phẩm đó đi → **con trỏ focus biến mất vào khoảng không**, bấm Remote không có bất kỳ phản hồi nào! | Giả lập API trả về danh sách rỗng, xóa item đang focus, đóng modal, hoặc quay lại từ màn hình chi tiết: focus **PHẢI** tự động phục hồi về item liền kề hoặc nút mặc định an toàn. |
| **3. Unreachable Elements (Phần tử Bị Bỏ Quên)** | Nút "Tìm kiếm", nút "Giỏ hàng", hoặc nút "Cài đặt" ở góc trên bên phải không thể nào di chuyển lên tới được bằng D-Pad (nhưng dev không biết vì trên laptop dev bấm chuột vào được!). | **Cấm tuyệt đối dùng chuột khi test TV!** Lập sơ đồ đi hết 100% nút trên màn hình chỉ bằng phím mũi tên. |
| **4. Focus Ring Visibility (Mù Viền Focus)** | Ngồi cách TV 3 mét không nhìn ra card sản phẩm nào đang được chọn (viền mảnh 1px mờ nhạt hoặc trùng màu nền ảnh sản phẩm). | Đứng đúng khoảng cách 2.5–3 mét kiểm tra: phần tử đang focus phải có tối thiểu **2 dấu hiệu thị giác** (ví dụ: phóng to `scale(1.06)` + viền sáng `3px–4px` độ tương phản cao + đổi màu nhãn). |
| **5. Deterministic Back-Button Stack** | Từ Home → Danh mục → Sản phẩm A → Sản phẩm liên quan B → bấm `BACK` nhảy vòng lặp giữa A và B vô tận; hoặc đang ở Home bấm `BACK` thoát thẳng không hỏi xác nhận (hoặc ngược lại: bấm `BACK` ở Home mà app đơ không cho thoát!). | Đi sâu 4–5 cấp màn hình rồi bấm `BACK` liên tục về gốc; tại màn hình Home, bấm `BACK` phải mở menu trái hoặc hiện hộp thoại *"Bạn muốn thoát MiniShop TV?"* rõ ràng. |

> [!TIP]
> **Bẫy Đặc Biệt của LG Magic Remote & Apple Siri Remote:**
> - Với **LG Magic Remote**: Lắc nhẹ remote để bật con trỏ air-mouse, rê vào giữa màn hình rồi lập tức bấm phím mũi tên D-Pad. Rất nhiều app TV bị trạng thái **2 phần tử cùng sáng (double focus)** hoặc kẹt chết không nhận D-Pad nữa!
> - Với **Apple Siri Remote**: Kiểm tra cả **nhấn clickpad 4 hướng** lẫn **vuốt nhanh trên touchpad** để đảm bảo danh sách sản phẩm không bị trượt quá đà hoặc nhảy focus sai hàng.

---

## 3. Xác thực Không Đau Đớn (Second-Screen QR / Device Code Login)

Bắt người dùng dùng 4 phím mũi tên trên Remote để gõ từng ký tự của email `nguyenvana.minishop@example.test` và mật khẩu 16 ký tự kèm ký tự đặc biệt trên bàn phím ảo TV là **án tử UX** (tỷ lệ bỏ cuộc >80%).

Chuẩn vàng của Smart TV là **Second-Screen Authentication**: TV hiển thị **Mã QR** kèm **Mã ghép nối 6 ký tự (Device Code)** (ví dụ `MS7-9K2`), người dùng quét bằng điện thoại (app `MiniShop` hoặc `Wallet ABC`) để xác nhận đăng nhập chỉ trong 5 giây.

```mermaid
sequenceDiagram
    participant TV as MiniShop TV App
    participant BE as Auth Backend
    participant PH as User Phone (MiniShop / Wallet ABC)
    TV->>BE: POST /device/code (Yeu cau ma ghep noi)
    BE-->>TV: Tra ve device_code="MS7-9K2", qr_url, expires_in=300s, interval=5s
    Note over TV: Hien thi QR Code + Ma 6 ky tu + Dong ho dem nguoc 05:00
    loop Polling moi 5 giay (KHONG spam < 1s)
        TV->>BE: POST /device/token (Kiem tra trang thai)
        BE-->>TV: 428 authorization_pending
    end
    alt Nhanh 1: Thanh cong
        PH->>BE: Quet QR & bam "Xac nhan dang nhap TV"
        TV->>BE: Poll tiep theo -> Nhan Access/Refresh Token
        TV-->>TV: Chuyen thang vao Home da dang nhap
    else Nhanh 2: Het han ma (5 phut)
        Note over TV: Dung polling, bao "Ma da het han" + Focus san vao nut "Tao ma moi"
    else Nhanh 3: Rot Wi-Fi giua chung
        TV--xBE: Network Timeout
        Note over TV: Hien trang thai cho ket noi, tu dong retry khi co mang lai (khong crash)
    end
```

### Checklist Kiểm Thử Second-Screen Login Trên Smart TV

- **Hết hạn mã (Code Expiration):** Để nguyên màn hình QR quá thời gian hiệu lực (ví dụ 5 phút) → TV phải dừng polling (tránh lãng phí tài nguyên), báo mã đã hết hạn rõ ràng, và đặt sẵn Focus vào nút **"Lấy mã mới"**.
- **Quét mã cũ đã hết hạn:** Dùng điện thoại quét ảnh chụp màn hình QR đã hết hạn → điện thoại báo lỗi thân thiện *"Mã đăng nhập đã hết hạn, vui lòng làm mới trên TV"*.
- **Từ chối ghép nối (User Denies on Phone):** User bấm "Hủy / Không phải tôi" trên điện thoại → TV nhận trạng thái từ chối ngay trong lần poll kế tiếp và quay lại/tạo mã mới an toàn.
- **Polling Interval & Backoff:** Kiểm tra network log — TV phải tôn trọng khoảng nghỉ (ví dụ 5 giây/lần), không spam server 10 request/giây gây lỗi `429 Too Many Requests`.
- **Chuyển đổi tài khoản & Đăng xuất từ xa:** Đổi từ Tài khoản A sang Tài khoản B trên TV → toàn bộ giỏ hàng, địa chỉ, lịch sử xem Live của Tài khoản A phải được xóa sạch khỏi RAM/Disk. Khi thu hồi thiết bị TV từ app điện thoại, TV phải tự đăng xuất an toàn ở request API tiếp theo.

---

## 4. Kiểm thử Video & Audio Playback (OTT & MiniShop Live Shopping TV)

Với các ứng dụng Smart TV có luồng phát video (OTT streaming hoặc kênh phát sóng trực tiếp `MiniShop Live Shopping`), hệ thống Media Player chiếm phần lớn các lỗi nghiêm trọng nhất.

### 4.1. Adaptive Bitrate Streaming (ABR — HLS / MPEG-DASH)

- **Kịch bản test:** Dùng proxy bóp băng thông (Charles / Network Link Conditioner) theo bậc thang khi đang xem video 4K: `50 Mbps → 8 Mbps → 2 Mbps → 500 Kbps → 0 Kbps (15 giây) → 50 Mbps`.
- **Oracle kiểm thử:**
  - Player tự động hạ chất lượng mượt mà (`4K → 1080p → 720p → 360p`) mà không đứng hình vĩnh viễn hay văng app.
  - Khi rớt mạng 15 giây rồi có lại, video tự động tiếp tục phát (hoặc hiện nút "Thử lại" có sẵn focus) thay vì xoay vòng buffering vô hạn.
  - Khi băng thông lên lại `50 Mbps`, chất lượng tự phục hồi về `1080p/4K` trong vòng 15–30 giây.

### 4.2. DRM & Lỗi Kinh Điển "Màn Hình Đen Nhưng Vẫn Có Tiếng"

- **Các hệ thống DRM chính:** **Widevine** (Android TV/Google TV — mức **L1** phần cứng cho Full HD/4K và **L3** phần mềm cho SD), **Apple FairPlay** (tvOS), **Microsoft PlayReady** (Tizen/webOS).
- **Lỗi kinh điển (Black Screen with Audio):** Video phát âm thanh bình thường nhưng màn hình đen kịt! Nguyên nhân phổ biến:
  - Thiết bị Android TV Box giá rẻ chỉ có **Widevine L3**, nhưng backend ép trả luồng L1 không có cơ chế hạ độ phân giải an toàn.
  - Lỗi bắt tay bảo vệ bản quyền **HDCP** trên cáp HDMI nối từ Android TV Box / Apple TV vào màn hình TV.
  - Hết hạn DRM License Key khi tạm dừng video quá lâu rồi bấm phát lại.
- **Oracle kiểm thử:** Kiểm tra video hiển thị đúng hình + tiếng trên cả thiết bị Widevine L1 và L3; rút/cắm lại cáp HDMI hoặc đổi độ phân giải đầu ra xem player xử lý lỗi HDCP có thông báo rõ ràng thay vì màn hình đen im lặng không.

### 4.3. Subtitle, Audio Tracks, Seek/Trickplay & HDMI-CEC

- **Phụ đề (Subtitles / Closed Captions) & Kênh âm thanh:**
  - Chuyển đổi phụ đề (`Tắt → Tiếng Việt → Tiếng Anh`) ngay khi đang phát: phụ đề phải đồng bộ thời gian, **không bị cắt chữ ngoài vùng 5% Overscan**, hỗ trợ đầy đủ dấu tiếng Việt (không lỗi font ô vuông), và có nền bán trong suốt để dễ đọc trên cảnh nền sáng.
  - Đổi kênh âm thanh (Stereo 2.0 ↔ Dolby Digital 5.1) không gây lệch hình-tiếng (A/V desync) hoặc làm video nhảy lùi 10 giây.
- **Seek / Trickplay (`FF` / `RW` 10s):** Nhấn giữ hoặc bấm liên tục phím tua tiến/lùi 20 lần trong 5 giây → decoder không bị treo, thanh tiến độ (scrubber) không bị nhảy ngược về `00:00`, và hình preview thumbnail hiển thị mượt.
- **Audio Focus & HDMI-CEC:**
  - Khi người dùng bấm nút Google Assistant / Siri Voice Search trên Remote, âm thanh video phải tự hạ nhỏ (duck) hoặc tạm dừng (pause).
  - **Test HDMI-CEC tắt TV:** Đang xem `MiniShop Live` trên Android TV Box / Apple TV → dùng remote tắt màn hình TV → kiểm tra network/log xem app đã nhận tín hiệu `onStop` / HDMI standby và **dừng tải luồng video** chưa! (Nếu không dừng, TV Box sẽ âm thầm phát video suốt đêm làm nóng máy và ngốn hàng chục GB băng thông!).

### 4.4. Screen Saver & Sleep Prevention (Chống Lưu Ảnh OLED!)

> [!WARNING]
> **Hai mặt của Screen Saver trên Smart TV — Sai mặt nào cũng là lỗi nặng!**
> 1. **Đang phát video (Playing):** App **PHẢI** giữ màn hình sáng (`FLAG_KEEP_SCREEN_ON` / `UIApplication.isIdleTimerDisabled = true`). Nếu sau 5 phút đang xem Live Shopping mà trình bảo vệ màn hình của TV tự nhảy ra che mất video → **FAIL P0!**
> 2. **Đã tạm dừng video (Paused) hoặc đứng yên ở trang chủ:** App **PHẢI nhả khóa** để Screen Saver / chế độ ngủ của TV được phép kích hoạt sau 5–10 phút. Nếu khóa màn hình vĩnh viễn khi Pause → nguy cơ gây **cháy hình (OLED Burn-in)** vĩnh viễn trên TV của khách hàng!

---

## 5. Giới hạn Phần cứng Smart TV Tầm Thấp (Low-End Hardware Constraints)

Khác với smartphone flagship có 8GB–12GB RAM, rất nhiều Smart TV đang bán ngoài thị trường chỉ có **1GB–2GB RAM**, CPU 4 nhân xung nhịp thấp, và bộ nhớ trống cài app dưới 2GB.

- **Bài test Soak 2 Giờ (2-Hour Browse & Playback Soak Test):**
  - Tự động hoặc thủ công cuộn ngang/dọc qua hàng trăm thẻ sản phẩm có ảnh độ phân giải cao, mở đóng trang chi tiết liên tục, rồi phát video Live Shopping trong 2 giờ liền.
  - **Cái bẫy GPU Texture OOM:** Nếu ứng dụng tải ảnh gốc `4000x4000px` cho từng thumbnail sản phẩm trong carousel và không giải phóng bitmap/texture khi cuộn ra khỏi màn hình, TV 1.5GB RAM sẽ bị **Low Memory Killer giết chết app ngay lập tức** sau 10–15 phút lướt!
- **Cold-Start Latency:** Đo thời gian từ lúc bấm icon `MiniShop TV` (sau khi vừa rút điện cắm lại TV) đến khi màn hình Home sẵn sàng nhận D-Pad. Mục tiêu tối ưu: **`< 4–5 giây`** trên phần cứng tầm trung.
- **Tắt Animations nặng:** Kiểm tra tốc độ khung hình (FPS) khi chuyển focus giữa các card — hiệu ứng blur/shadow quá nặng trên CPU TV sẽ gây trễ thao tác bấm Remote (`input lag > 300ms`), tạo cảm giác app "giật lag".

---

## 6. Hướng dẫn Nhanh Cho Các Thiết Bị Đặc Biệt Khác (Bonus Quick-Guides)

### 6.1. Smartwatch (`Apple watchOS` & `Google Wear OS`)

| Khía cạnh kiểm thử | Thách thức đặc thù | Oracle kiểm thử cho `MiniShop / Wallet ABC Watch` |
| :--- | :--- | :--- |
| **Màn hình Tròn vs Vuông** | Wear OS chủ yếu màn hình **tròn** (cắt lẹm 4 góc!), watchOS màn hình chữ nhật bo góc sâu. | Danh sách cuộn trên đồng hồ tròn phải có padding đầu/cuối để mục đầu và cuối cuộn được vào tâm; không cắt mất chữ/nút ở 4 góc. |
| **Digital Crown / Rotating Bezel** | Màn hình nhỏ `40mm–46mm` khiến vuốt ngón tay dễ che toàn bộ chữ. | Xoay núm vặn Digital Crown / viền xoay Bezel phải cuộn mượt danh sách đơn hàng và có phản hồi rung (haptic detent) chính xác. |
| **Phone-Companion Disconnect** | Người dùng đi tập thể dục không mang theo điện thoại (mất Bluetooth). | Hiển thị trạng thái offline gọn nhẹ; mã QR thanh toán offline hoặc thông tin đơn hàng gần nhất vẫn mở được từ cache cục bộ mà không quay vòng mãi. |
| **Glanceable UX & Always-On Display (AOD)** | Người dùng chỉ liếc nhìn đồng hồ **2–5 giây**; màn hình hạ sáng khi hạ cổ tay. | Thông báo *"Đơn MiniShop đang giao — Còn 5 phút"* đọc hiểu trong 1 cái liếc mắt; chế độ AOD giảm độ sáng, ẩn thông tin nhạy cảm (số dư `Wallet ABC`) để bảo vệ riêng tư! |

### 6.2. Kiosk Tự Phục Vụ & Máy POS Thanh Toán (`MiniShop In-Store Kiosk / POS`)

Kiểm thử Kiosk / POS là bài toán **phần mềm kết hợp phần cứng ngoại vi + an ninh vật lý tại cửa hàng**:

1. **Kiosk Lock / Single-App Mode (Chống Khách Thoát Ra Hệ Điều Hành):**
   - Thử mọi chiêu "phá khóa" mà khách hàng hay trẻ em hay làm: vuốt từ 4 cạnh màn hình, gõ 5 ngón tay, cắm bàn phím USB bấm `Alt+Tab` / `Win`, bấm nút mở link điều khoản hoặc popup cập nhật hệ điều hành!
   - **Oracle:** Máy bị khóa cứng hoàn toàn trong chế độ **Android Lock Task Mode / iPad Guided Access / Windows Assigned Access**; chỉ nhân viên cửa hàng nhập mã PIN quản trị ẩn mới thoát được.
2. **Idle Auto-Logout & Cart Wipe (Quyền Riêng Tư Khách Hàng):**
   - Khách hàng A nhập SĐT tích điểm và chọn sản phẩm rồi bỏ đi không thanh toán.
   - **Oracle:** Sau 60 giây không tương tác → hiện hộp thoại đếm ngược *"Bạn còn ở đó không? Phiên sẽ tự xóa sau 15 giây"* → hết giờ phải **tự động đăng xuất, xóa sạch giỏ hàng, xóa lịch sử tìm kiếm, và quay về màn hình chào mừng** để Khách hàng B không thấy PII của Khách hàng A!
3. **Phần cứng Ngoại vi (Thermal Printer, Barcode Scanner, NFC/QR Payment):**
   - **Máy in hóa đơn nhiệt (Thermal Receipt Printer):** Thử rút hết giấy, mở nắp khay giấy, hoặc rút cáp USB đúng lúc bấm in sau khi thanh toán `Wallet ABC` thành công! **Oracle bắt buộc:** Đơn hàng vẫn được ghi nhận thành công (không thu tiền 2 lần khi bấm "In lại hóa đơn"), hiện cảnh báo rõ ràng cho nhân viên thay giấy.
   - **Máy quét mã vạch (Barcode Scanner):** Quét cực nhanh 10 sản phẩm liên tiếp (HID keyboard emulation), quét mã vạch không tồn tại trong hệ thống, hoặc quét nhầm vào ô tìm kiếm khác.
   - **Thiết bị đọc NFC / QR Payment:** Rớt mạng đúng lúc đang chờ khách quét QR `Wallet ABC` → timeout rõ ràng, cho phép thử lại cùng mã đơn (idempotency key) không tạo đơn trùng.
4. **24/7 Stability Soak Test:** Máy Kiosk hoạt động liên tục 14–16 tiếng/ngày suốt nhiều tuần không tắt nguồn → kiểm tra rò rỉ bộ nhớ (memory leak), đầy ổ cứng do log file không xoay vòng (log rotation), và khả năng **tự động kết nối lại Wi-Fi/LAN** sau khi mất điện cục phát mạng cửa hàng.

---

## 7. Ma trận Test Cases Thực Chiến (`TV-01` .. `TV-12`)

| ID | Mức độ | Thiết bị | Kịch bản kiểm thử trên `MiniShop TV / Watch / Kiosk` | Kết quả kỳ vọng (Oracle) |
| :--- | :--- | :--- | :--- | :--- |
| **TV-01** | P0 | Smart TV (1080p & 4K) | Bật khung lưới kiểm tra vùng an toàn 5% Overscan trên Home, Chi tiết sản phẩm, Live Player và Phụ đề. | 100% văn bản, logo, nút CTA và phụ đề nằm trong vùng an toàn 90% trung tâm; cỡ chữ body `>= 24px`, đọc rõ ở khoảng cách 3m. |
| **TV-02** | P0 | Smart TV (D-Pad Only) | Di chuyển tới mọi thành phần tương tác trên tất cả màn hình chính chỉ bằng 5 phím `UP/DOWN/LEFT/RIGHT/OK`. | Không có phần tử nào bị bỏ sót (Unreachable); viền Focus nổi bật rõ ràng (`scale` + `border`), thứ tự di chuyển đúng trực quan. |
| **TV-03** | P0 | Smart TV (All Platforms) | Mở Modal chọn biến thể sản phẩm, Bộ lọc danh mục, và Thanh điều khiển Video → thử thoát ra bằng phím mũi tên và `BACK`. | Không xảy ra **Focus Trap**; nhấn `BACK` đóng modal mượt mà và trả Focus về đúng nút đã mở modal đó. |
| **TV-04** | P0 | Smart TV (Dynamic UI) | Đang Focus vào item Flash Sale sắp hết giờ → chờ đếm ngược về `00:00` để API xóa item khỏi danh sách. | Không bị **Lost Focus**; con trỏ Focus tự động chuyển an toàn sang item kế bên hoặc nút CTA mặc định của trang. |
| **TV-05** | P0 | Smart TV (Back-Stack) | Đi sâu Home → Danh mục → Chi tiết A → Live Shopping → bấm `BACK` liên tục từng bước về tận Home. | Quay ngược chính xác từng tầng lịch sử; tại Home bấm `BACK` hiện hộp thoại xác nhận thoát app (không vòng lặp vô tận). |
| **TV-06** | P0 | Smart TV + Phone | Đăng nhập `MiniShop TV` bằng QR Code / Mã 6 ký tự; thử 3 tình huống: quét thành công, để quá hạn 5 phút, và ngắt Wi-Fi TV giữa chừng. | Quét xong đăng nhập trong `< 5s`; quá hạn dừng poll & hiện nút "Tạo mã mới"; rớt mạng báo lỗi rõ và tự phục hồi khi có mạng. |
| **TV-07** | P0 | Smart TV (Live Player) | Bóp băng thông mạng từ `50 Mbps → 1.5 Mbps → 0 Mbps (15s) → 50 Mbps` khi đang phát `MiniShop Live`. | Video hạ độ phân giải ABR mượt mà không crash; sau khi có mạng lại tự phát tiếp và tăng lại chất lượng về 1080p/4K. |
| **TV-08** | P0 | Smart TV (DRM & Sub) | Phát nội dung DRM trên thiết bị Widevine L1 và L3; chuyển đổi phụ đề Việt/Anh và kênh âm thanh Stereo/5.1; spam tua `FF/RW 10s`. | Có đầy đủ hình + tiếng (không bị màn hình đen có tiếng); phụ đề đúng font tiếng Việt và khớp thời gian; tua nhanh liên tục không treo player. |
| **TV-09** | P1 | Smart TV (Power/CEC) | Phát video liên tục 15 phút (kiểm tra Screen Saver không bật) → bấm Pause 10 phút → tắt TV bằng HDMI-CEC. | Đang phát: màn hình giữ sáng; đang Pause: cho phép Screen Saver bật để chống burn-in; tắt HDMI-CEC: app dừng stream ngay lập tức. |
| **TV-10** | P1 | Low-End TV (1.5GB RAM) | Chạy bài test Soak 2 giờ: cuộn ngang/dọc carousel ảnh sản phẩm và phát video luân phiên. | Mức RAM ổn định (không tăng tuyến tính gây OOM crash), không giật khung hình nghiêm trọng, cold start `< 5s`. |
| **TV-11** | P1 | Smartwatch (Round/Square) | Xem trạng thái đơn hàng & mã QR `Wallet ABC` trên đồng hồ màn hình tròn khi ngắt Bluetooth với điện thoại và hạ cổ tay (AOD). | Không bị cắt góc chữ trên màn hình tròn; cuộn mượt bằng Digital Crown/Bezel; chế độ AOD ẩn số dư nhạy cảm; dữ liệu cache vẫn xem được offline. |
| **TV-12** | P0 | In-Store Kiosk / POS | Thử thoát khỏi app bằng cử chỉ hệ thống; để máy trống 90 giây khi có giỏ hàng; rút hết giấy máy in đúng lúc vừa thanh toán `Wallet ABC`. | Không thoát được khỏi Single-App Mode; tự động xóa giỏ & đăng xuất sau countdown; lỗi hết giấy in báo rõ và cho phép in lại hóa đơn mà **không** thu tiền 2 lần. |

---

## 8. Top 12 Lỗi Smart TV & Thiết Bị Đặc Biệt Hay Gặp Nhất

1. **Bẫy Focus (Focus Trap) trong hộp thoại lỗi mạng:** TV mất Wi-Fi hiện popup "Thử lại", nhưng Focus vẫn kẹt ở trang nền phía sau → bấm OK trên Remote không thể bấm được nút "Thử lại"!
2. **Con trỏ Focus biến mất hoàn toàn** sau khi đóng modal hoặc sau khi danh sách gợi ý cập nhật từ API.
3. **LG Magic Remote bị "song song 2 Focus"** hoặc đơ bàn phím mũi tên ngay sau khi người dùng lắc remote dùng con trỏ bay.
4. **Mất nửa chữ logo & giá sản phẩm** ở hai mép trái/phải do dev đặt layout sát `0px` không chừa vùng an toàn 5% Overscan.
5. **Màn hình đen kịt nhưng vẫn phát âm thanh** do lỗi Widevine L1/L3 hoặc lỗi bắt tay HDCP qua cáp HDMI.
6. **Screen Saver bật lên che kín màn hình** giữa lúc khách đang xem phiên Live Shopping `MiniShop TV` vì quên bật cờ giữ màn hình sáng khi playback.
7. **TV OLED bị lưu ảnh (burn-in)** do khóa màn hình sáng vĩnh viễn ngay cả khi người dùng bấm Pause và bỏ đi ăn tối.
8. **Ứng dụng tự văng (OOM Crash) sau 15 phút lướt sản phẩm** trên Android TV 1.5GB RAM vì nạp ảnh gốc 4K vào carousel không giải phóng bộ nhớ texture.
9. **Android TV Box tiếp tục tải video suốt đêm sau khi tắt TV** do không lắng nghe sự kiện dừng phát qua HDMI-CEC / Lifecycle `onStop`.
10. **Màn hình đồng hồ Wear OS tròn cắt cụt nút "Xác nhận"** ở góc dưới vì chỉ thiết kế và test trên giả lập màn hình vuông.
11. **Khách hàng tại cửa hàng mở được trình duyệt web & cài app lạ trên máy Kiosk** vì bấm vào link "Chính sách bảo mật" thoát ra khỏi Single-App Mode!
12. **Máy POS thu tiền `Wallet ABC` 2 lần** vì máy in nhiệt hết giấy báo lỗi chung chung, nhân viên tưởng thanh toán thất bại nên bấm thanh toán lại!

---

## 9. Tổng kết & Practical Takeaways

> [!NOTE]
> **Tóm tắt cốt lõi cho QA thiết bị đặc biệt:**
> - **Smart TV = 10-Foot UI + D-Pad Focus Engine + QR Second-Screen Login + ABR/DRM Playback + Low-RAM Discipline.** Hãy cất chuột đi khi test TV — mọi đường đi phải trơn tru tuyệt đối chỉ bằng chiếc Remote vật lý.
> - **Smartwatch** ưu tiên khả năng đọc lướt 3 giây, màn hình tròn không cắt chữ và trạng thái mất kết nối điện thoại.
> - **Kiosk / POS** đặt **an toàn vật lý (Kiosk Lock)**, **bảo mật quyền riêng tư (Idle Auto-Wipe)**, và **tính toàn vẹn giao dịch khi phần cứng ngoại vi lỗi** lên vị trí số 1.

---

**Điều hướng:** [← Chương 4: Kiểm thử Website, Mobile Web & PWA](../04-web-and-mobile-web-testing/README.md) | [Chương 6: Apple App Store Compliance & Review Guidelines →](../06-apple-app-store-compliance/README.md)
