# Chương 4: Kiểm thử Website (Desktop Web), Mobile Web (mWeb) & PWA

> [!IMPORTANT]
> **Nguyên tắc vàng của Web & mWeb QA:** Một giao diện Web chạy hoàn hảo trên **Chrome Desktop DevTools (Device Toolbar)** vẫn có thể **vỡ hoàn toàn hoặc không bấm thanh toán được trên iPhone thật**! DevTools chỉ mô phỏng kích thước màn hình (viewport width/height) và chuỗi User-Agent — nó **KHÔNG** mô phỏng nhân WebKit của iOS Safari, không có thanh địa chỉ co giãn động, không có bàn phím ảo thật, và không có cơ chế chặn Cookie ITP.

Chương này đi sâu vào những khác biệt kỹ thuật cốt lõi giữa **Desktop Web**, **Mobile Web (mWeb)** và **Progressive Web App (PWA)** trên hệ sinh thái giả lập **`MiniShop Web`**, **`MiniShop mWeb`** và cổng thanh toán **`Wallet ABC`**.

---

## 1. Thực tế Browser Engine (Browser Engine Reality)

Nhiều nhóm sản phẩm mắc sai lầm khi liệt kê ma trận trình duyệt theo tên thương hiệu ("Chrome, Edge, Brave, Opera, Safari, Firefox") mà quên mất rằng dưới lớp vỏ giao diện chỉ tồn tại **3 nhân trình duyệt (Rendering Engines)** chính:

| Browser Engine | Đại diện tiêu biểu | Điểm khác biệt kỹ thuật QA cần để ý | Mức ưu tiên kiểm thử |
| :--- | :--- | :--- | :--- |
| **Blink** (Chromium + V8) | Google Chrome, Microsoft Edge, Samsung Internet, Opera, Android WebView | Chiếm thị phần lớn nhất toàn cầu; hỗ trợ sớm các chuẩn Web API mới (PWA, WebOTP, `100dvh`, `visualViewport`). Tuy nhiên **Samsung Internet** có chế độ Dark Mode cưỡng bức (Force Dark) dễ làm ngược màu logo/ảnh sản phẩm. | **P0 — Bắt buộc** (Desktop + Android Mobile) |
| **WebKit** (JavaScriptCore) | **iOS Safari**, macOS Safari, iPadOS Safari, và **toàn bộ trình duyệt trên iOS** (Chrome iOS, Firefox iOS, Edge iOS, Zalo/FB In-App WebView trên iOS) | **Cực kỳ quan trọng:** Theo quy định lịch sử của Apple, mọi trình duyệt trên iOS toàn cầu đều chạy trên nền **WKWebView / WebKit** (dù EU DMA có mở cửa engine thay thế tại khu vực EU, phần lớn thiết bị iOS vẫn dùng WebKit). Đây là nguồn sinh ra >60% lỗi đặc thù của mWeb: `100vh`, auto-zoom `<16px`, ITP cookie cap 7 ngày, xử lý date parsing khắt khe (`new Date("2026-05-01 10:00")` trả về `Invalid Date` trên WebKit!). | **P0 — Bắt buộc trên iPhone thật** |
| **Gecko** (SpiderMonkey) | Mozilla Firefox (Desktop & Android) | Tuân thủ chuẩn W3C chặt chẽ; hay lộ lỗi CSS Flexbox/Grid `min-height: 0`, scrollbar styling khác Blink, và Enhanced Tracking Protection (ETP) chặn script theo dõi/payment tracker. | **P1 — Quan trọng** (Desktop Web & Privacy-heavy users) |

```mermaid
flowchart LR
    A["Real User Traffic Analytics (GA4 / RUM)"] --> B{"Phan nhom theo Browser Engine"}
    B -->|"~65% Traffic"| C["Blink Engine (Chrome / Edge / Samsung Internet)"]
    B -->|"~28% Traffic (Doanh thu cao)"| D["WebKit Engine (iOS Safari / WKWebView / macOS Safari)"]
    B -->|"~7% Traffic"| E["Gecko Engine (Firefox Desktop / Android)"]
    C --> F["Test tren Chrome Desktop + Android Real Device"]
    D --> G["BAT BUOC test tren iPhone that (iOS Safari + In-App Browser)"]
    E --> H["Smoke + Checkout + Privacy ETP tren Firefox"]
```

> [!TIP]
> **Ưu tiên Ma trận Trình duyệt theo Dữ liệu Thực (Analytics-Driven):** Trước khi chọn trình duyệt để test `MiniShop Web`, hãy mở GA4 hoặc công cụ RUM kiểm tra tỷ trọng **Sessions** và **Conversion Rate / Revenue** theo `Browser + OS`. Thường iOS Safari chỉ chiếm ~25–35% lượng truy cập nhưng lại đóng góp **45–55% doanh thu** — bỏ sót lỗi trên iOS Safari đồng nghĩa đốt trực tiếp doanh thu!

---

## 2. 7 Cái Bẫy Kinh Điển của Mobile Web (mWeb) — Pass trên DevTools, Fail trên Điện Thoại Thật

Đây là 7 loại lỗi mà QA dùng giả lập Chrome DevTools sẽ cho **PASS xanh rờn**, nhưng khách hàng mở `MiniShop mWeb` trên điện thoại thật lại không thể hoàn tất đơn hàng.

### Bẫy 1: iOS Safari `100vh` vs `100dvh` — Thanh địa chỉ động che mất nút Checkout!

- **Bản chất lỗi:** Trên iOS Safari, đơn vị CSS `100vh` được tính theo chiều cao lớn nhất (khi thanh địa chỉ URL ở dưới cùng đã thu gọn). Khi trang vừa tải xong, thanh địa chỉ đang mở rộng chiếm ~80–110px → nút **Sticky CTA "Thanh toán ngay qua Wallet ABC"** đặt ở `height: 100vh` bị đẩy tụt xuống **dưới thanh địa chỉ**, người dùng không nhìn thấy hoặc bấm nhầm vào thanh URL!
- **Giải pháp chuẩn & Oracle kiểm thử:**
  - Sử dụng `100dvh` (Dynamic Viewport Height — tự co giãn theo thanh địa chỉ) hoặc `100svh` (Small Viewport Height — chiều cao an toàn nhất khi thanh công cụ đang mở).
  - Kết hợp `padding-bottom: env(safe-area-inset-bottom)` cho vùng Home Indicator trên các dòng iPhone tràn viền.
  - **Cách QA kiểm thử:** Mở trang giỏ hàng `MiniShop mWeb` trên iPhone thật, thử cả 2 trạng thái: (1) vừa load trang (address bar mở rộng) và (2) cuộn trang lên/xuống (address bar thu gọn). Nút thanh toán phải luôn hiển thị trọn vẹn, không bị cắt hay che khuất.

### Bẫy 2: iOS Safari Auto-Zoom khi `<input>` có `font-size < 16px`

- **Bản chất lỗi:** Nếu ô nhập mã giảm giá, ô tìm kiếm, hoặc ô nhập SĐT có `font-size: 14px` (nhỏ hơn `16px`), iOS Safari sẽ **tự động phóng to (auto-zoom) toàn bộ màn hình** khi người dùng chạm vào ô đó. Sau khi gõ xong và bấm "Done", màn hình **vẫn bị giữ ở trạng thái phóng to**, làm vỡ bố cục và kéo lệch nút "Đặt hàng" ra khỏi màn hình!
- **Oracle kiểm thử:** Mọi phần tử `<input>`, `<textarea>`, `<select>` trên mWeb phải có computed `font-size >= 16px` (tuyệt đối KHÔNG dùng hack `user-scalable=no` trong `<meta viewport>` vì vi phạm chuẩn WCAG Accessibility và iOS Safari hiện đại cũng đã phớt lờ thuộc tính này!).

### Bẫy 3: Bàn phím ảo (Virtual Keyboard) & Sticky Header/Footer nhảy loạn xạ

- **Bản chất lỗi:** Khi bàn phím ảo bật lên:
  - Trên **Android Chrome**, bàn phím thu nhỏ `layout viewport` (hoặc `interactive-widget=resizes-visual`), khiến các thành phần `position: fixed; bottom: 0` nhảy lên nằm đè ngay giữa ô đang nhập liệu.
  - Trên **iOS Safari**, `layout viewport` giữ nguyên nhưng `visualViewport` bị đẩy lên, làm `position: fixed` header trôi lơ lửng giữa màn hình khi người dùng cuộn trang trong lúc bàn phím đang mở.
- **Cách QA kiểm thử:** Vào form nhập địa chỉ giao hàng `MiniShop mWeb` có 6–8 trường nhập liệu, chạm vào trường ở nửa dưới màn hình → kiểm tra ô đang nhập không bị bàn phím che, thanh sticky header/footer không che nút "Lưu địa chỉ", và nút `Next / Done` trên bàn phím di chuyển focus mượt mà.

### Bẫy 4: Overscroll Rubber-Band Bounce & Pull-to-Refresh vô tình Reset Form Checkout

- **Bản chất lỗi:** Người dùng đang điền thông tin thẻ/địa chỉ hoặc đang cuộn modal chọn phường/xã; chỉ cần vuốt xuống hơi quá tay ở đầu trang, trình duyệt kích hoạt **Pull-to-Refresh** → reload toàn trang và **xóa sạch mọi dữ liệu đã nhập**! Ngoài ra, hiệu ứng bật nảy cao su (rubber-band overscroll) trên iOS có thể kéo trôi nền phía sau modal (scroll chaining / body scroll bleed).
- **Oracle kiểm thử:**
  - Modal/Drawer phải áp dụng `overscroll-behavior: contain` để không cuộn nền phía sau.
  - Form checkout dài nên lưu nháp vào `sessionStorage` hoặc cảnh báo trước khi reload (`beforeunload` kết hợp trạng thái UI) để không mất dữ liệu vô ích.

### Bẫy 5: Touch vs Hover (`:hover` Sticky Tap Trap)

- **Bản chất lỗi:** Trên màn hình cảm ứng không có khái niệm "rê chuột". Nếu menu danh mục hoặc card sản phẩm dùng CSS `:hover` để hiện nút "Thêm vào giỏ" hoặc hiện tooltip, trình duyệt di động sẽ biến **cú chạm đầu tiên (1st tap)** thành trạng thái `:hover` (kẹt dính ở đó) và bắt người dùng phải **chạm lần thứ hai (2nd tap)** mới thực sự kích hoạt sự kiện `click`!
- **Oracle kiểm thử:** Kiểm tra mọi nút CTA, menu dropdown, và thẻ sản phẩm trên màn hình cảm ứng thật — chỉ **1 lần chạm duy nhất** phải thực thi hành động; CSS hover chỉ nên bọc trong `@media (hover: hover) and (pointer: fine)`.

### Bẫy 6: Mobile Autofill & SMS OTP Friction

- **Bản chất lỗi:** Bắt người dùng nhập SĐT, mã thẻ, hay mã OTP 6 số từ `Wallet ABC` nhưng bàn phím hiện ra lại là bàn phím chữ QWERTY, hoặc SMS OTP gửi về máy nhưng hệ điều hành không hiển thị gợi ý "Điền từ Tin nhắn" ngay trên bàn phím.
- **Oracle kiểm thử:** Kiểm tra đúng HTML attributes trên các trường nhập liệu:
  - Ô OTP: `inputmode="numeric"`, `autocomplete="one-time-code"`, `pattern="[0-9]*"` (và hỗ trợ dán 1 phát đủ 6 số từ clipboard vào 6 ô tách rời!).
  - Ô SĐT: `type="tel"`, `autocomplete="tel"`.
  - Ô Email: `type="email"`, `inputmode="email"`, `autocapitalize="none"`, `autocorrect="off"` (tránh tự động viết hoa chữ cái đầu hoặc sửa chính tả email!).

### Bẫy 7: Payment WebView Handoff & In-App Browsers (Zalo, Facebook, Instagram, TikTok WebView)

- **Bản chất lỗi:** >50% lượt click từ quảng cáo mạng xã hội hoặc tin nhắn chia sẻ link sản phẩm `MiniShop` sẽ mở trong **In-App Browser (IAB)** (WebView tích hợp sẵn của Facebook, Zalo, Instagram, TikTok) thay vì Safari/Chrome chuẩn. Đây là "vùng đất chết" của thương mại điện tử:
  - **Mất phiên đăng nhập (Cookie Isolation):** Cookie đăng nhập trên Safari/Chrome không được chia sẻ sang Facebook/Zalo WebView.
  - **Chặn Popup (`window.open`):** Cổng thanh toán `Wallet ABC` mở qua tab mới bị chặn đứng hoàn toàn → màn hình đứng im sau khi bấm "Thanh toán".
  - **Lỗi tải hóa đơn PDF (`blob:` / `data:` URL):** Bấm "Tải hóa đơn VAT" không có phản hồi gì trong Instagram/TikTok WebView.
  - **Gãy Universal Link / App Switch:** Khi redirect từ `MiniShop mWeb` sang app `Wallet ABC` để xác nhận sinh trắc học rồi quay lại, WebView bị reload trắng hoặc mở sang trình duyệt Safari khác (mất sạch state phiên giao dịch cũ!).

```mermaid
sequenceDiagram
    participant U as User (Zalo / FB In-App Browser)
    participant MS as MiniShop mWeb (IAB WebView)
    participant WA as Wallet ABC (App / Payment Gateway)
    U->>MS: Cham "Thanh toan qua Wallet ABC"
    alt Luong Loi (Popup / Isolated WebView)
        MS--xWA: window.open() bi IAB chan popup
        Note over U,MS: Man hinh dung im, khong co thong bao loi!
    else Luong Loi (App Switch Return)
        MS->>WA: Deep link mo app Wallet ABC thanh toan
        WA-->>U: Redirect callback URL -> Mo Safari (khac WebView cu!)
        Note over U,MS: Safari khong co Cookie session cua IAB -> Bat dang nhap lai, mat trang xac nhan!
    else Luong Chuan (Resilient Payment Flow)
        MS->>WA: Top-level Same-Tab Redirect kem order_token
        WA-->>MS: Callback ve URL co signed order_token (verify server-side)
        MS-->>U: Hien thi "Thanh toan thanh cong" doc lap voi WebView cookie
    end
```

---

## 3. Privacy, Cookies & Payment Redirects (Safari ITP & `SameSite`)

Khi `MiniShop Web` chuyển hướng sang cổng thanh toán bên thứ ba (`pay.wallet-abc.test`) rồi nhận redirect trả về (`shop.minishop.test/checkout/callback`), các cơ chế bảo mật trình duyệt hiện đại có thể âm thầm xóa hoặc chặn Cookie phiên làm việc.

### 3.1. Safari ITP (Intelligent Tracking Prevention)

- **Chặn hoàn toàn Third-Party Cookies:** Mọi iframe nhúng từ domain khác (ví dụ widget thanh toán hoặc chat CSKH `support.minishop-widget.test`) sẽ không đọc/ghi được cookie.
- **Giới hạn 7 ngày cho Script-Writable Storage (7-Day Cap):** Nếu trình duyệt không ghi nhận tương tác người dùng trực tiếp với domain `shop.minishop.test` trong vòng **7 ngày**, Safari ITP sẽ **tự động xóa sạch** toàn bộ cookie tạo bằng `document.cookie`, `localStorage`, và `IndexedDB`! (Chỉ các cookie được server thiết lập qua HTTP header `Set-Cookie` mới có thể sống dài hơn 7 ngày — và cũng chỉ khi không bị gắn nhãn CNAME cloaking).
- **Tác động QA:** Nếu `MiniShop mWeb` lưu giỏ hàng vãng lai hoặc token đăng nhập trong `localStorage`, khách hàng quay lại sau 8 ngày trên iPhone sẽ bị mất sạch giỏ hàng và bị văng đăng nhập.

### 3.2. Thuộc tính Cookie `SameSite` trong luồng Payment Redirect

| Cấu hình `Set-Cookie` | Hành vi khi `Wallet ABC` trả về qua **GET Redirect** | Hành vi khi `Wallet ABC` trả về qua **Cross-Site POST Form Redirect** | Rủi ro QA cần kiểm chứng |
| :--- | :--- | :--- | :--- |
| `SameSite=Strict` | **KHÔNG gửi Cookie** → User bị văng ra trang Login ngay sau khi trả tiền! | **KHÔNG gửi Cookie** → Lỗi 401/403 sau thanh toán! | Cực kỳ nguy hiểm cho luồng redirect từ cổng thanh toán hoặc click link từ email xác nhận đơn hàng. |
| `SameSite=Lax` *(Mặc định mới)* | **CÓ gửi Cookie** (Top-level GET navigation an toàn) | **KHÔNG gửi Cookie** (Cross-site POST bị chặn) | Nhiều cổng thanh toán truyền thống dùng 3DSecure / Form POST callback → user bị mất session sau khi nhập OTP ngân hàng! |
| `SameSite=None; Secure` | **CÓ gửi Cookie** (chỉ qua HTTPS) | **CÓ gửi Cookie** (chỉ qua HTTPS) | Bắt buộc phải có cờ `Secure` (HTTPS) và phải kết hợp chống CSRF bằng CSRF Token / Signed State; lưu ý bị Safari ITP chặn nếu dùng trong iframe bên thứ ba. |

> [!WARNING]
> **Bẫy Callback POST trên Chrome/Safari:** Một số cổng thanh toán 3-D Secure gửi kết quả về `MiniShop Web` bằng lệnh `POST` cross-site. Nếu session cookie của `MiniShop` đặt `SameSite=Lax`, trình duyệt sẽ **tước bỏ cookie** ở request callback đó → khách hàng vừa bị trừ tiền ở `Wallet ABC` vừa bị đá văng ra màn hình đăng nhập! QA phải kiểm thử đầy đủ cả **GET redirect** và **POST callback** trên Chrome lẫn Safari thật.

---

## 4. Kiểm thử PWA (Progressive Web App)

PWA biến `MiniShop mWeb` thành trải nghiệm gần giống Native App nhờ **Web App Manifest** và **Service Worker (SW)** — nhưng cũng mang lại 3 cái bẫy đặc sản mà QA thường bỏ sót:

### 4.1. Service Worker Stale Cache Trap (Bẫy Cache Cũ Gọi API Mới)

Khi team deploy bản phát hành mới (`v2.0`) thay đổi cấu trúc API hoặc tách file JS chunk (code splitting):
- Trình duyệt của người dùng cũ vẫn đang chạy **Service Worker `v1.0`** giữ trong bộ nhớ đệm (Cache Storage).
- JS bundle cũ của `v1.0` gửi request lên Backend `v2.0`, hoặc trang `index.html` mới tham chiếu `checkout.abc123.js` trong khi SW cũ trả về cache lỗi thời → **Màn hình trắng (White Screen of Death / ChunkLoadError)**!

```mermaid
stateDiagram-v2
    [*] --> Installing: Browser phat hien sw.js moi (v2.0)
    Installing --> Waiting: Download assets v2.0 thanh cong
    Waiting --> Waiting: Con tab cu (v1.0) dang mo (Stale Cache Trap!)
    Waiting --> Activating: User dong het tab HOAC bam "Cap nhat ngay" (skipWaiting)
    Activating --> Activated: Xoa Cache v1.0 & clients.claim()
    Activated --> [*]: App chay dong bo UI v2.0 + API v2.0
```

- **Oracle kiểm thử:** Deploy bản build mới khi tab cũ đang mở → xác minh app hiển thị banner/toast *"Đã có phiên bản mới — Nhấn để cập nhật"*, bấm vào phải kích hoạt `skipWaiting()` + reload sạch cache cũ mà không gây lỗi `ChunkLoadError` hay mất dữ liệu đang nhập dở.

### 4.2. Add-to-Home-Screen (A2HS) Standalone Mode

- Khi user cài `MiniShop` ra màn hình chính (`display: standalone`), **toàn bộ thanh địa chỉ và nút Back/Forward/Reload của trình duyệt biến mất hoàn toàn!**
- **Lỗi kinh điển trên iOS Standalone Mode:**
  - Người dùng bấm vào link điều khoản dịch vụ hoặc cổng thanh toán mở ra một trang không có nút Back in-app → **kẹt cứng**, phải tắt hẳn app mở lại!
  - Thanh trạng thái (Status Bar — giờ, pin, sóng) bị trùng màu nền trắng nên chữ biến mất (`apple-mobile-web-app-status-bar-style`).
  - Xác thực OAuth/Payment mở sang Safari hệ thống nhưng không tự quay lại được cửa sổ PWA standalone.

### 4.3. Offline Fallback & Flaky Network

- Tắt mạng (Airplane Mode) rồi mở lại `MiniShop PWA` từ Home Screen:
  - Phải hiển thị **Offline Fallback Page** có thương hiệu rõ ràng (ví dụ: hiển thị lịch sử đơn hàng đã cache gần nhất + nút "Thử kết nối lại"), **KHÔNG** hiện màn hình khủng long Chrome hoặc lỗi *"Safari cannot open the page"*.
  - Khi bật mạng lại, chỉ báo trạng thái mạng tự động cập nhật và cho phép tải dữ liệu mới không cần tắt app.

---

## 5. Responsive Breakpoints, Core Web Vitals & WCAG 2.2 AA Accessibility

### 5.1. Ma trận Responsive Breakpoints Cần Kiểm Thử

Không chỉ kéo thử ngẫu nhiên — QA cần khóa cứng **7 mốc chiều rộng (breakpoints)** đại diện cho các ranh giới dễ vỡ giao diện nhất:

| Breakpoint | Thiết bị đại diện | Điểm rủi ro QA cần soi kỹ |
| :--- | :--- | :--- |
| **`320px`** | Small mobile (iPhone SE cũ) & **Desktop 1280px khi Zoom 400%** (WCAG 1.4.10 Reflow) | Tràn ngang (`horizontal overflow / scroll-x`), chữ nút CTA vỡ thành 3 dòng, bảng giá bị cắt mất số tiền. |
| **`375px`** | iPhone SE (Gen 3), iPhone 13 mini | Chuẩn phổ biến của thiết kế mWeb; kiểm tra khoảng cách giữa các icon giỏ hàng, badge số lượng. |
| **`414px` – `430px`** | iPhone Plus / Pro Max, Android cỡ lớn | Grid 2 cột sản phẩm không bị khoảng trống thừa kỳ cục; modal bottom sheet cân đối. |
| **`768px`** | iPad Mini / Tablet dọc (Portrait) | **Điểm gãy chuyển đổi Mobile ↔ Tablet:** menu hamburger hay top nav thường hay bị chồng chéo đúng tại mốc `768px` (lỗi `min-width: 768px` vs `max-width: 768px`!). |
| **`1024px`** | iPad ngang (Landscape), Laptop 13" nhỏ | Sidebar bộ lọc sản phẩm + lưới 3–4 cột không ép chữ bị bóp méo; dropdown menu không tràn mép phải màn hình. |
| **`1440px`** | Laptop Full HD / Desktop văn phòng | Bố cục chuẩn desktop; kiểm tra độ dài dòng đọc mô tả sản phẩm (50–75 ký tự/dòng). |
| **`2560px`** | Màn hình Ultrawide / 4K / iMac 27" | Container chính phải có `max-width` (ví dụ `1280px–1440px`) và căn giữa; ảnh hero banner không bị vỡ hạt hoặc kéo giãn méo tỷ lệ. |

### 5.2. Core Web Vitals (Ngưỡng Đánh Giá Chất Lượng Trải Nghiệm)

| Chỉ số | Ý nghĩa thực tế với người dùng | Good | Needs Improvement | Poor | Lỗi QA thường bắt được trên `MiniShop` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **LCP** *(Largest Contentful Paint)* | Tốc độ hiển thị nội dung chính lớn nhất (ảnh sản phẩm chính / Hero Banner) | `<= 2.5s` | `2.5s – 4.0s` | `> 4.0s` | Ảnh Hero nặng 4MB dạng PNG chưa nén WebP/AVIF, hoặc gắn nhầm `loading="lazy"` lên ảnh đầu màn hình! |
| **INP** *(Interaction to Next Paint)* | Độ trễ phản hồi sau **mọi tương tác** (click nút "Thêm vào giỏ", mở bộ lọc, gõ tìm kiếm) — *đã thay thế FID* | `<= 200ms` | `200ms – 500ms` | `> 500ms` | Bấm chọn biến thể màu sắc/size nhưng UI đơ 700ms do Main Thread bị khóa bởi script tracking hoặc re-render toàn bộ trang. |
| **CLS** *(Cumulative Layout Shift)* | Độ dịch chuyển bố cục bất ngờ khi trang đang tải | `<= 0.1` | `0.1 – 0.25` | `> 0.25` | Banner khuyến mãi tải chậm đột ngột chèn lên trên đẩy nút "Hủy" xuống đúng chỗ nút "Thanh toán ngay" khiến user bấm nhầm! (Nguyên nhân: thiếu `width`/`height` hoặc `aspect-ratio` cho ảnh/banner). |

### 5.3. Checklist WCAG 2.2 AA Thiết Yếu Cho QA

- **Keyboard Navigation & Focus Order:** Rút chuột ra! Chỉ dùng phím `Tab`, `Shift+Tab`, `Enter`, `Space`, `Esc`, và phím mũi tên để đi từ trang chủ → tìm sản phẩm → chọn size → thêm vào giỏ → thanh toán `Wallet ABC`. Thứ tự focus phải hợp lý (trái→phải, trên→dưới), mở modal phải giữ focus bên trong và đóng bằng `Esc` phải trả focus về nút đã mở nó.
- **Focus Visible:** Phải nhìn rõ viền focus (`:focus-visible`) trên mọi nút, link, ô nhập liệu (bắt ngay lỗi dev lạm dụng `outline: none` mà không thay thế bằng kiểu focus khác!).
- **Độ tương phản màu (Color Contrast):**
  - Chữ thường (`< 18pt` hoặc `< 14pt bold`): tối thiểu **`4.5:1`** (ví dụ chữ xám nhạt `#999999` trên nền trắng `#FFFFFF` chỉ đạt `2.85:1` → **FAIL**!).
  - Chữ lớn & các thành phần UI (viền ô input, icon nút, trạng thái lỗi): tối thiểu **`3:1`**.
- **Kích thước vùng chạm (Touch Target Size):**
  - Mức tối thiểu WCAG 2.2 AA (SC 2.5.8): `>= 24x24 CSS px` (hoặc có khoảng hở đủ rộng).
  - Mức chuẩn thực chiến cho mWeb (Apple HIG / WCAG AAA): **`>= 44x44 CSS px`** — tránh trường hợp nút đóng `[x]` trên popup quảng cáo quá nhỏ làm user bấm nhầm vào banner!

---

## 6. Ma trận Test Cases Thực Chiến (`WEB-01` .. `WEB-12`)

| ID | Mức độ | Phạm vi | Kịch bản kiểm thử trên `MiniShop Web / mWeb` | Kết quả kỳ vọng (Oracle) |
| :--- | :--- | :--- | :--- | :--- |
| **WEB-01** | P0 | iOS Safari (Real Device) | Mở trang giỏ hàng `MiniShop mWeb` có Sticky Bottom Bar "Thanh toán" ở cả trạng thái thanh địa chỉ mở rộng và thu gọn (`100dvh`). | Nút "Thanh toán" hiển thị trọn vẹn 100%, không bị thanh URL Safari hay Home Indicator che khuất; chạm 1 lần ăn ngay. |
| **WEB-02** | P0 | iOS Safari (Real Device) | Chạm vào ô nhập tìm kiếm, ô mã giảm giá, và tất cả ô trong form địa chỉ Checkout. | Trình duyệt **KHÔNG** tự động phóng to (auto-zoom) màn hình (`computed font-size >= 16px`); đóng bàn phím bố cục giữ nguyên tỷ lệ 100%. |
| **WEB-03** | P0 | iOS Safari & Android Chrome | Mở bàn phím ảo tại trường cuối cùng của form Checkout có Sticky Header & Sticky Footer. | Trường đang nhập tự cuộn vào vùng nhìn thấy phía trên bàn phím; Sticky Header/Footer không nhảy đè lên ô nhập hay nút Submit. |
| **WEB-04** | P0 | Zalo / Facebook / TikTok In-App Browser | Mở link sản phẩm `MiniShop` từ bài đăng Facebook/tin nhắn Zalo → thêm vào giỏ → bấm thanh toán qua `Wallet ABC`. | Không dùng popup `window.open()` bị chặn; luồng redirect sang `Wallet ABC` và quay lại trang xác nhận đơn hàng thành công (kể cả khi đổi sang Safari/Chrome ngoài). |
| **WEB-05** | P0 | Safari ITP & Cross-Site Payment | Thanh toán đơn hàng qua redirect từ `shop.minishop.test` sang `pay.wallet-abc.test` và nhận kết quả trả về (cả GET & POST callback). | Phiên đăng nhập và trạng thái đơn hàng không bị mất (`SameSite` cấu hình đúng hoặc xác thực bằng signed order token độc lập); không bị đá về trang Login. |
| **WEB-06** | P1 | PWA (Chrome Android & Safari iOS) | Đang mở `MiniShop PWA v1.0`, deploy bản `v2.0` có thay đổi API/JS chunk rồi thao tác tiếp trên tab cũ. | Service Worker phát hiện bản mới, hiển thị thông báo cập nhật nhẹ nhàng; bấm cập nhật tải sạch bản `v2.0` không gặp `ChunkLoadError` hay màn hình trắng. |
| **WEB-07** | P1 | PWA Standalone (iOS A2HS) | Cài `MiniShop` ra Home Screen trên iPhone, mở từ icon → đi sâu 3 trang (Home → Danh mục → Chi tiết → Chính sách). | Có nút Back in-app rõ ràng ở mọi màn hình con; không bị kẹt chết ở trang ngoài do mất thanh điều hướng trình duyệt; Status Bar dễ đọc. |
| **WEB-08** | P1 | mWeb Form & SMS OTP | Đến bước xác thực OTP `Wallet ABC` trên điện thoại thật có tin nhắn SMS gửi về. | Tự bật bàn phím số (`inputmode="numeric"`); gợi ý mã OTP 6 số hiện trên bàn phím (`autocomplete="one-time-code"`); dán 1 lần tự điền đủ 6 ô. |
| **WEB-09** | P1 | mWeb Touch Device | Chạm vào menu danh mục và nút "Thêm nhanh vào giỏ" trên thẻ sản phẩm (trên desktop vốn dùng `:hover`). | Chạm **1 lần duy nhất** thực thi đúng hành động; không xảy ra hiện tượng kẹt trạng thái hover phải chạm 2 lần (double-tap trap). |
| **WEB-10** | P1 | Responsive `320px` & `2560px` | Kiểm tra toàn bộ luồng trang chủ → chi tiết → giỏ hàng tại `320px`, `768px`, và `2560px`. | Tại `320px`: không có thanh cuộn ngang (`scrollWidth <= clientWidth`), chữ giá không cắt cụt. Tại `768px`: nav không vỡ. Tại `2560px`: nội dung căn giữa đẹp mắt. |
| **WEB-11** | P1 | Core Web Vitals (Throttled Fast 3G) | Tải trang chi tiết sản phẩm `MiniShop Web` và bấm chọn size/màu trên mạng mô phỏng Fast 3G / CPU 4x slowdown. | `LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1` (ảnh và banner khuyến mãi có giữ chỗ kích thước sẵn, không đẩy lệch nút "Mua ngay"). |
| **WEB-12** | P2 | Accessibility (WCAG 2.2 AA) | Hoàn tất tìm kiếm + thêm giỏ hàng + mở/đóng modal chỉ bằng bàn phím (`Tab`, `Enter`, `Esc`); kiểm tra độ tương phản chữ & vùng chạm. | Thứ tự Tab logic, viền `:focus-visible` rõ ràng, phím `Esc` đóng modal và trả focus về nút mở; contrast `>= 4.5:1`; touch target `>= 44x44px`. |

---

## 7. Top 12 Lỗi Web & mWeb Hay Gặp Nhất Trong Production

1. **Nút "Thanh toán" biến mất trên iPhone thật** do CSS dùng `height: 100vh` thay vì `100dvh` + `env(safe-area-inset-bottom)`.
2. **Màn hình bị phóng to kẹt cứng sau khi nhập mã giảm giá** trên iOS Safari vì `<input>` đặt `font-size: 14px`.
3. **Bấm thanh toán `Wallet ABC` trong Zalo/Facebook In-App Browser bị đơ hoàn toàn** do gọi `window.open()` bị WebView chặn popup.
4. **Trả tiền xong bị văng ra màn hình đăng nhập** vì session cookie đặt `SameSite=Strict` hoặc `SameSite=Lax` khi cổng thanh toán trả kết quả qua cross-site POST.
5. **Lỗi `Invalid Date` / `NaN` đếm ngược Flash Sale chỉ xảy ra trên Safari/iOS** vì JavaScript gọi `new Date("2026-12-08 23:59:59")` (dấu cách thay vì chuẩn ISO-8601 `T` như `"2026-12-08T23:59:59Z"`).
6. **Màn hình trắng (`ChunkLoadError`) sau mỗi lần deploy phiên bản mới** do Service Worker PWA giữ `index.html` cũ trỏ tới file `.js` đã bị xóa trên CDN.
7. **Khách hàng vuốt kéo modal chọn quận/huyện vô tình kích hoạt Pull-to-Refresh** làm tải lại trang Checkout và mất sạch thông tin đang điền.
8. **Phải bấm 2 lần mới mở được sản phẩm trên iPad/iPhone** do dùng `:hover` để hiện lớp phủ (overlay) chứa nút bấm.
9. **Bấm nhầm nút "Hủy đơn" thay vì "Đặt hàng"** do banner quảng cáo tải chậm gây Layout Shift (`CLS > 0.4`) đẩy toàn bộ nút xuống đúng khoảnh khắc ngón tay vừa chạm màn hình.
10. **Tải hóa đơn PDF bị hỏng hoặc không phản hồi** trong Instagram/TikTok WebView do dùng `URL.createObjectURL(blob)` + `<a download>` không được In-App WebView hỗ trợ.
11. **Lỗi giao diện vỡ đúng tại `768px` (iPad dọc)** do dev viết trùng ranh giới `@media (max-width: 768px)` và `@media (min-width: 768px)` khiến cả hai bộ quy tắc CSS cùng áp dụng.
12. **Khách hàng quay lại sau 1 tuần bị mất sạch giỏ hàng vãng lai trên Safari** do lưu giỏ hàng trong `localStorage` bị Safari ITP dọn sạch sau 7 ngày không tương tác.

---

## 8. Tổng kết & Practical Takeaways

> [!NOTE]
> **Tóm tắt nhanh trước khi ký duyệt Release Web / mWeb:**
> - **Đừng bao giờ tin 100% vào Chrome DevTools Emulation** — luôn kiểm tra tối thiểu 1 vòng luồng tiền (Cart → Checkout → `Wallet ABC` Callback) trên **iPhone thật (iOS Safari)**, **Android thật (Chrome)**, và **tối thiểu 2 In-App Browsers phổ biến nhất của tập khách hàng** (như Zalo / Facebook).
> - Soi kỹ 4 bộ tứ kỹ thuật Web hiện đại: **Viewport động (`100dvh` + Keyboard)**, **Cookie/ITP (`SameSite`)**, **Service Worker Cache Invalidation**, và **Core Web Vitals + WCAG 2.2 AA**.

---

**Điều hướng:** [← Chương 3: Kiểm thử iPad & Tablet](../03-ipad-and-tablet-testing/README.md) | [Chương 5: Kiểm thử Thiết bị Đặc biệt — Smart TV, Smartwatch & Kiosk →](../05-special-devices-smart-tv/README.md)
