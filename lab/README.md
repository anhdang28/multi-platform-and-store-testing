# Automated Cross-Platform & Store Compliance Lab (`MiniShop ↔ Wallet ABC`)

Thư mục này chứa **bộ kiểm định tự động (Automated Compliance Gate)** mô phỏng các cổng kiểm duyệt trước khi phát hành đa nền tảng cho hệ thống thương mại điện tử **`MiniShop ↔ Wallet ABC`**. Toàn bộ mã nguồn và test suite được xây dựng hoàn toàn bằng **Node.js 22+ built-in standard library (zero external dependencies)** (`node:test`, `node:assert/strict`, `node:fs`, `node:path`) để chạy tức thì dưới 1 giây trên cả máy cá nhân lẫn GitHub Actions CI.

> [!IMPORTANT]
> **Nguyên tắc Dual-Proof (Không chấp nhận False Green):** Mọi auditor trong lab đều phải vượt qua hai chiều kiểm chứng: **fixture lỗi (`*-failing.json`) bắt buộc phải FAIL đúng từng mã lỗi vi phạm**, và **fixture chuẩn (`*-passing.json`) bắt buộc phải PASS với 0 vi phạm**, kết hợp kiểm thử biên (**Boundary Value Analysis**) tại các ngưỡng nhạy cảm nhất của Apple, Google Play, Smart TV và Mobile Web.

---

## 1. Kiến trúc Dual-Proof Compliance Gate

```mermaid
flowchart LR
    subgraph Fixtures["8 JSON Release & UI Fixtures (MiniShop <-> Wallet ABC)"]
        IOS["iOS Manifests (Failing / Passing)"]
        GP["Android Manifests (Failing / Passing)"]
        TV["Smart TV Focus Graphs (Failing / Passing)"]
        MW["Mobile Web Audits (Failing / Passing)"]
    end

    subgraph Engine["lab/compliance-checker.mjs (4 Deterministic Auditors)"]
        A1["auditAppleAppStore()"]
        A2["auditGooglePlayStore()"]
        A3["auditSmartTvFocusGraph() [BFS]"]
        A4["auditResponsiveAndMobileWeb()"]
    end

    subgraph Suite["lab/tests/platform-compliance.test.mjs (14 Tests)"]
        DP["Dual-Proof Assertions (PLAT-01..PLAT-14)"]
        BVA["Boundary Checks (1.09% / 0.47% / 14d / 16px)"]
    end

    IOS --> A1
    GP --> A2
    TV --> A3
    MW --> A4

    A1 --> DP
    A2 --> DP
    A3 --> DP
    A4 --> DP
    DP --> BVA
    BVA --> GATE["Release Gate Decision (PASS / BLOCK)"]
```

---

## 2. Danh mục 4 Compliance Auditors

Toàn bộ logic kiểm định được cài đặt trong [`compliance-checker.mjs`](./compliance-checker.mjs):

| # | Auditor Function | Đối tượng kiểm định | Số rule | Danh sách mã vi phạm (Violation Codes) |
| :--- | :--- | :--- | :---: | :--- |
| 1 | `auditAppleAppStore(manifest)` | Apple App Store Review Guidelines & Privacy Manifest | 7 | `IOS-PRIVACY-MANIFEST`, `IOS-5.1.1V-DELETION`, `IOS-4.8-SIWA`, `IOS-3.1.1-IAP`, `IOS-ATT-ORDER`, `IOS-2.1-COMPLETENESS`, `IOS-NUTRITION-PARITY` |
| 2 | `auditGooglePlayStore(manifest)` | Google Play Policy, Target API 36, 16 KB Pages & Android Vitals | 9 | `GP-TARGET-SDK`, `GP-16KB-PAGES`, `GP-EDGE-TO-EDGE`, `GP-ACCOUNT-DELETION`, `GP-RELEASE-HYGIENE`, `GP-DATA-SAFETY-PARITY`, `GP-VITALS-CRASH`, `GP-VITALS-ANR`, `GP-CLOSED-TESTING` |
| 3 | `auditSmartTvFocusGraph(screen)` | 10-Foot UI D-Pad Focus Graph (**BFS Reachability**) & Overscan | 5 | `TV-OVERSCAN-SAFE-AREA`, `TV-BROKEN-EDGE`, `TV-UNREACHABLE-NODE`, `TV-FOCUS-TRAP`, `TV-AUTH-QR-SECOND-SCREEN` |
| 4 | `auditResponsiveAndMobileWeb(audit)` | Mobile Web Ergonomics, Viewports, Rotation & WCAG AA Contrast | 6 | `MWEB-TOUCH-TARGET`, `MWEB-IOS-FONT-ZOOM`, `MWEB-DYNAMIC-VIEWPORT`, `MWEB-HORIZONTAL-OVERFLOW`, `MWEB-STATE-ON-ROTATION`, `MWEB-CONTRAST-WCAG` |

> [!NOTE]
> Riêng `auditSmartTvFocusGraph(screen)` chạy thuật toán **Breadth-First Search (BFS)** thực sự bắt đầu từ `initialFocusId` duyệt qua 4 cạnh hướng (`up`, `down`, `left`, `right`) để trả về `{ passed, reachableCount, totalNodes, violations }`, qua đó phát hiện chính xác **Unreachable Node**, **Broken Edge**, và **Focus Trap** (kể cả tự lặp `self-loop`).

---

## 3. Bộ 8 JSON Fixtures (`MiniShop ↔ Wallet ABC`)

| Fixture File | Nền tảng | Kịch bản mô phỏng | Kết quả kỳ vọng |
| :--- | :--- | :--- | :--- |
| [`fixtures/minishop-ios-failing.json`](./fixtures/minishop-ios-failing.json) | iOS / App Store | Thiếu `PrivacyInfo.xcprivacy`, xóa tài khoản chỉ tạm khóa, thiếu Sign in with Apple, không có Restore Purchases, bắn tracking trước ATT prompt, thiếu IPv6/demo account, SDK `Wallet ABC` thu thập `device_id` chưa khai báo Nutrition Label | **FAIL** (7 mã lỗi `IOS-*`) |
| [`fixtures/minishop-ios-passing.json`](./fixtures/minishop-ios-passing.json) | iOS / App Store | Bản release chuẩn App Store đầy đủ Privacy Manifest, SIWA, StoreKit IAP, ATT đúng thứ tự, đối soát 100% SDK Nutrition Labels | **PASS** (0 vi phạm) |
| [`fixtures/minishop-android-failing.json`](./fixtures/minishop-android-failing.json) | Android / Google Play | `targetSdk: 34`, chưa căn chỉnh 16 KB page size cho `.so`, chưa kiểm tra Edge-to-Edge, URL xóa tài khoản dùng `http://`, build `apk` + `debuggable: true`, thiếu `financial_info` trong Data Safety, Crash `1.42%`, ANR `0.61%`, chỉ có 9 tester × 10 ngày | **FAIL** (9 mã lỗi `GP-*`) |
| [`fixtures/minishop-android-passing.json`](./fixtures/minishop-android-passing.json) | Android / Google Play | Bản AAB chuẩn `targetSdk: 36`, 16 KB aligned, Edge-to-Edge verified, HTTPS deletion & privacy policy, Vitals sạch (`0.21%` crash / `0.09%` ANR), 14 tester × 16 ngày | **PASS** (0 vi phạm) |
| [`fixtures/minishop-tv-focus-failing.json`](./fixtures/minishop-tv-focus-failing.json) | Smart TV (10-Foot UI) | Overscan chỉ `2%`, thiếu đăng nhập QR/Device Code, 1 cạnh trỏ tới node ma `ghost-promo-banner`, 1 modal kẹt focus (`modal-flash-sale-cta`), 1 nút `btn-wallet-abc-settings` bị cô lập khỏi BFS (`4/5` reachable) | **FAIL** (5 mã lỗi `TV-*`) |
| [`fixtures/minishop-tv-focus-passing.json`](./fixtures/minishop-tv-focus-passing.json) | Smart TV (10-Foot UI) | Overscan `5%`, hỗ trợ QR/Device Code login, đồ thị 6/6 node liên thông hoàn toàn qua BFS, mọi node đều có lối thoát hợp lệ | **PASS** (0 vi phạm) |
| [`fixtures/minishop-mweb-failing.json`](./fixtures/minishop-mweb-failing.json) | Mobile Web / Responsive | Nút `32×32px` (< 44px), ô nhập OTP `14px` gây iOS auto-zoom, dùng `100vh`, tràn ngang `28px` tại viewport `320px`, mất form state khi xoay màn hình, contrast `3.1:1` | **FAIL** (6 mã lỗi `MWEB-*`) |
| [`fixtures/minishop-mweb-passing.json`](./fixtures/minishop-mweb-passing.json) | Mobile Web / Responsive | Mọi nút >= `44×44px`, input >= `16px`, dùng `dvh/svh`, 0px overflow trên đủ 4 breakpoint (`320`, `375`, `768`, `1024`), giữ state khi xoay, contrast `7.2:1` | **PASS** (0 vi phạm) |

---

## 4. Danh mục 14 Automated Tests (`PLAT-01` .. `PLAT-14`)

Chạy trực tiếp bằng lệnh:

```bash
npm run test:lab
# Hoặc chạy toàn bộ Repo Validator + Compliance Lab:
npm test
```

Chi tiết 14 test case trong [`tests/platform-compliance.test.mjs`](./tests/platform-compliance.test.mjs):

| Test ID | Nhóm kiểm định | Loại kiểm thử | Kịch bản kiểm chứng |
| :--- | :--- | :--- | :--- |
| `PLAT-01` | Apple App Store | Dual-Proof (Fail) | `minishop-ios-failing.json` bắt buộc báo đủ 7 mã lỗi `IOS-*` |
| `PLAT-02` | Apple App Store | Dual-Proof (Pass) | `minishop-ios-passing.json` đạt `passed: true`, 0 vi phạm |
| `PLAT-03` | Apple App Store | Boundary | Có `PrivacyInfo.xcprivacy` nhưng thiếu khai báo 1 Required Reason API (`NSPrivacyAccessedAPICategorySystemBootTime`) -> FAIL; bổ sung đủ -> PASS |
| `PLAT-04` | Apple App Store | Boundary | Bundled SDK thu thập thêm 1 loại dữ liệu (`coarse_location`) chưa khai báo trên App Privacy Nutrition Labels -> FAIL `IOS-NUTRITION-PARITY` |
| `PLAT-05` | Google Play | Dual-Proof (Fail) | `minishop-android-failing.json` bắt buộc báo đủ 9 mã lỗi `GP-*` |
| `PLAT-06` | Google Play | Dual-Proof (Pass) | `minishop-android-passing.json` đạt `passed: true`, 0 vi phạm |
| `PLAT-07` | Google Play | Boundary | Ngưỡng Android Vitals chính xác: Crash `1.09%` FAIL vs `1.08%` PASS; ANR `0.47%` FAIL vs `0.46%` PASS |
| `PLAT-08` | Google Play | Boundary | Closed Testing Gate cho `personal_new`: `12 testers × 13 days` FAIL vs `12 testers × 14 days` PASS; tài khoản `organization` được miễn |
| `PLAT-09` | Smart TV | Dual-Proof (Fail) | `minishop-tv-focus-failing.json` báo đủ 5 mã lỗi `TV-*` và `reachableCount === 4` / `totalNodes === 5` |
| `PLAT-10` | Smart TV | Dual-Proof (Pass) | `minishop-tv-focus-passing.json` duyệt BFS đạt `6/6` node, 0 vi phạm |
| `PLAT-11` | Smart TV | Boundary | Cạnh hướng trỏ sai ID (`TV-BROKEN-EDGE`) và node tự lặp `self-loop` không có `backTarget` (`TV-FOCUS-TRAP`) |
| `PLAT-12` | Mobile Web | Dual-Proof (Fail) | `minishop-mweb-failing.json` báo đủ 6 mã lỗi `MWEB-*` |
| `PLAT-13` | Mobile Web | Dual-Proof (Pass) | `minishop-mweb-passing.json` đạt `passed: true`, 0 vi phạm |
| `PLAT-14` | Mobile Web | Boundary | Ngưỡng iOS Safari auto-zoom: text input `15px` FAIL `MWEB-IOS-FONT-ZOOM` vs `16px` PASS |

---

## 5. Cách tích hợp Auditor này vào Mobile / TV CI Pipeline thực tế

Trong dự án thực tế, đội ngũ QA / Mobile Platform Engineer chỉ cần thêm một bước **Metadata Extractor** tạo file JSON theo schema tương tự các fixture trên rồi đẩy thẳng vào `compliance-checker.mjs`:

1. **iOS (Xcode / Fastlane CI):**
   - Dùng `plutil -convert json PrivacyInfo.xcprivacy` và `nm` / static scanner để xuất `usedRequiredReasonApis` & `declaredRequiredReasonApis`.
   - Quét `Podfile.lock` / `Package.resolved` đối chiếu danh mục SDK data types với App Store Connect JSON export.
2. **Android (Gradle / Play Console CI):**
   - Đọc `targetSdk`, `debuggable`, định dạng `.aab` từ Gradle build output và `aapt2 dump badging`.
   - Kiểm tra 16 KB ELF alignment cho các file `.so` bằng `llvm-readelf -l` (`LOAD` segment `Align 0x4000`).
   - Gọi **Google Play Developer Reporting API** để lấy `userPerceivedCrashRatePct` và `userPerceivedAnrRatePct` trước khi promote từ Internal/Closed track lên Production.
3. **Smart TV (Android TV / tvOS / WebOS / Tizen):**
   - Export focus map (`nextFocusUp/Down/Left/Right` trong Android TV XML/Compose hoặc spatial navigation graph trong TV Web app) ra JSON và chạy `auditSmartTvFocusGraph()` trên mỗi Pull Request.
4. **Mobile Web (Playwright / Lighthouse CI):**
   - Dùng Playwright đo `getBoundingClientRect()` (touch target >= 44px), `getComputedStyle(input).fontSize` (>= 16px), `document.documentElement.scrollWidth - window.innerWidth` tại `320`, `375`, `768`, `1024px`, và kiểm tra giữ form state sau `page.setViewportSize(...)` mô phỏng xoay ngang/dọc.

> [!TIP]
> Chạy kiểm định này ở tầng **Pull Request Gate** giúp chặn 80–90% lỗi bị Apple App Review / Google Play Policy từ chối **trước khi đóng gói build tốn 30–60 phút trên CI** hoặc chờ 24–48 giờ Store Review.

---

## Điều hướng

- Quay về Trang chủ Repository: [README.md](../README.md)
- Xem Ma trận Thiết bị & Ngân hàng Test Case (40 TC): [08 — Device Matrix & Test Case Bank](../08-device-matrix-and-test-case-bank/README.md)
