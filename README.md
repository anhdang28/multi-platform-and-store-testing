# Multi-Platform & App Store Compliance Testing Handbook + Automated Lab

[![Multi-Platform QA](https://img.shields.io/badge/Multi--Platform%20QA-8%20Modules-2563eb)](#lộ-trình-sổ-tay-8-chương--automated-lab)
[![iOS & Android](https://img.shields.io/badge/Mobile-iOS%20%26%20Android-0f766e)](./02-mobile-app-testing/README.md)
[![iPad & Smart TV](https://img.shields.io/badge/Form%20Factors-iPad%20%26%20Smart%20TV-7c3aed)](./05-special-devices-smart-tv/README.md)
[![App Store & Google Play](https://img.shields.io/badge/Store%20Compliance-2025--2026%20Guidelines-ea580c)](./06-apple-app-store-compliance/README.md)
[![Node.js 22+ Lab](https://img.shields.io/badge/Node.js%2022%2B%20Lab-14%20Dual--Proof%20Tests-16a34a)](./lab/README.md)
[![CI Verification](https://github.com/anhdang28/multi-platform-and-store-testing/actions/workflows/verify.yml/badge.svg)](./.github/workflows/verify.yml)

> **Sổ tay thực chiến toàn diện về Kiểm thử Đa nền tảng (OS, iOS, Android, iPad/Foldable, Web/mWeb/PWA, Smart TV/Kiosk) & Đạt chuẩn Apple App Store / Google Play Store (2025–2026)**, đi kèm **Automated Compliance Lab** chạy thực tế bằng **Node.js 22+ built-in standard library (zero external dependencies)** trên miền nghiệp vụ mô phỏng thống nhất **`MiniShop ↔ Wallet ABC`**.

---

## Tại sao Repository này tồn tại?

Một tính năng thương mại điện tử vượt qua toàn bộ kiểm thử trên Chrome Desktop và một chiếc điện thoại văn phòng vẫn có thể **sụp đổ hoặc bị đánh trượt thẳng tay** ngoài thực tế vì những đặc thù nền tảng mà QA thường bỏ sót:

- **Tầng Hệ điều hành (OS):** Bị iOS **Jetsam** hoặc Android **LMKD/Doze Mode** thu hồi process giữa luồng thanh toán `Wallet ABC`, hoặc đổi múi giờ/ngôn ngữ/Dynamic Type làm gãy giao diện.
- **Tầng Thiết bị & Form Factor:** `UIAlertController` dạng ActionSheet chạy mượt trên iPhone nhưng **crash ngay trên iPad**; bàn phím ảo & `100vh` trên iOS Safari WebKit che mất nút Thanh toán; đồ thị điều hướng **D-Pad 5 phím trên Smart TV** xuất hiện nút mồ côi hoặc **Focus Trap**.
- **Tầng Cổng Duyệt Store (2025–2026):** Bị Apple từ chối vì thiếu `PrivacyInfo.xcprivacy`, lỗi mạng **IPv6-only NAT64**, sai ranh giới **IAP vs External Payment**, hoặc bị Google Play chặn phát hành vì chưa đạt **`targetSdk 36`**, thiếu **16 KB Page Size Alignment**, vỡ **Mandatory Edge-to-Edge**, hoặc vượt ngưỡng **Android Vitals (`Crash >= 1.09%`, `ANR >= 0.47%`)**.

Repository này hệ thống hóa toàn bộ tri thức đó thành **8 Chương Sổ tay Chuyên sâu + Ngân hàng Test Case + 1 Automated Dual-Proof Lab** có thể chạy và kiểm chứng tức thì trong CI.

---

## Kiến trúc Tổng thể: 8 Chương Sổ tay & Automated Compliance Lab

```mermaid
flowchart TB
    ROOT["Multi-Platform & Store Compliance Testing Hub (MiniShop <-> Wallet ABC)"]

    subgraph Foundations["1. Nen tang He dieu hanh & Thiet bi (Ch.01 - Ch.05)"]
        C1["Ch.01: OS Fundamentals\n(Memory, Permissions, Locale, Lifecycle)"]
        C2["Ch.02: Mobile App Testing\n(iOS & Android Native / Hybrid)"]
        C3["Ch.03: iPad, Tablet & Foldables\n(Adaptive UI, Split View, Stage Manager)"]
        C4["Ch.04: Web, Mobile Web & PWA\n(WebKit/Blink/Gecko, dvh, ITP, Touch)"]
        C5["Ch.05: Smart TV, Watch & Kiosk\n(10-Foot UI, D-Pad Focus Graph, Overscan)"]
        C1 --> C2 --> C3 --> C4 --> C5
    end

    subgraph Compliance["2. Cong Duyet Store & Ngan hang Test Case (Ch.06 - Ch.08)"]
        C6["Ch.06: Apple App Store Compliance\n(5.1.1v, PrivacyInfo, ATT, SIWA, StoreKit 2, NAT64)"]
        C7["Ch.07: Google Play Compliance\n(targetSdk 36, 16KB, Edge-to-Edge, Data Safety, Vitals)"]
        C8["Ch.08: Device Matrix & Master Test Case Bank\n(Risk-Based Matrix + Cross-Platform Test Bank)"]
        C6 --> C7 --> C8
    end

    subgraph AutoLab["3. Runnable Automated Compliance Lab (lab/)"]
        ENG["lab/compliance-checker.mjs\n(4 Deterministic Auditors / 27 Rules + BFS)"]
        FIX["8 Dual-Proof JSON Fixtures\n(Failing vs Passing across iOS, Android, TV, mWeb)"]
        TEST["lab/tests/platform-compliance.test.mjs\n(14 Automated Tests: PLAT-01..PLAT-14)"]
        CI["GitHub Actions CI Gate\n(npm run verify && npm run test:lab)"]
        FIX --> ENG --> TEST --> CI
    end

    ROOT --> Foundations
    ROOT --> Compliance
    ROOT --> AutoLab
    C5 --> C6
    C8 --> AutoLab
```

---

## Lộ trình Sổ tay (8 Chương) & Automated Lab

| # | Module / Tài nguyên | Trọng tâm kiến thức & Ứng dụng thực chiến trên `MiniShop ↔ Wallet ABC` | Liên kết trực tiếp |
| :-: | :--- | :--- | :--- |
| **01** | **OS Fundamentals** | Vòng đời process (**Jetsam / LMKD / Doze**), mô hình Sandbox & Keychain/Keystore, Permission Lifecycle, Interruptions, Timezone/Locale/RTL, Dynamic Type & Accessibility | [01-os-fundamentals/README.md](./01-os-fundamentals/README.md) |
| **02** | **Mobile App Testing (iOS & Android)** | Kiến trúc Native vs Hybrid/WebView, gián đoạn thực tế (cuộc gọi, chuyển Wi-Fi↔5G, mất sóng thang máy), Deep Link/Universal Link callback `Wallet ABC`, cài mới vs nâng cấp dữ liệu, đo pin/RAM/nhiệt | [02-mobile-app-testing/README.md](./02-mobile-app-testing/README.md) |
| **03** | **iPad, Tablet & Foldables** | Adaptive UI (`Size Classes` / `WindowSizeClass`), **Split View / Slide Over / Stage Manager**, bàn phím ngoài & Trackpad, Apple Pencil, gập–mở Foldable giữ trạng thái giỏ hàng không reset | [03-ipad-and-tablet-testing/README.md](./03-ipad-and-tablet-testing/README.md) |
| **04** | **Web, Mobile Web (mWeb) & PWA** | 3 Browser Engines (**Blink / WebKit / Gecko**), bẫy `100vh` vs `dvh/svh`, iOS Safari auto-zoom (`font-size < 16px`), ITP cookie & `Wallet ABC` OAuth redirect, Service Worker & Offline PWA | [04-web-and-mobile-web-testing/README.md](./04-web-and-mobile-web-testing/README.md) |
| **05** | **Special Devices: Smart TV, Watch & Kiosk** | Thiết kế **10-Foot UI**, **Overscan Safe Area (5%)**, đồ thị điều hướng **D-Pad Focus Graph** (chống Unreachable Node & Focus Trap), đăng nhập **QR / Device Code** trên `MiniShop TV`, Smartwatch & Kiosk/POS | [05-special-devices-smart-tv/README.md](./05-special-devices-smart-tv/README.md) |
| **06** | **Apple App Store Compliance (2025–2026)** | Review Pipeline, **6 Trụ cột bắt buộc** (`5.1.1(v)` Deletion, `PrivacyInfo.xcprivacy` + 4 Required Reason APIs, ATT, Sign in with Apple `4.8`, StoreKit 2 IAP vs External Payment `3.1.1`, IPv6 NAT64 + iPad + Demo Account), Top 12 Reject & Checklist 25 mục | [06-apple-app-store-compliance/README.md](./06-apple-app-store-compliance/README.md) |
| **07** | **Google Play Compliance (2025–2026)** | Release Pipeline, **7 Trụ cột bắt buộc** (`targetSdk 36`, **16 KB Memory Page Size**, **Mandatory Edge-to-Edge**, Data Safety + Dual Account Deletion, Photo Picker & FGS, **Closed Testing 12×14**, Pre-Launch Report & **Android Vitals**), so sánh Apple vs Google (12 tiêu chí) & Checklist 25 mục | [07-google-play-compliance/README.md](./07-google-play-compliance/README.md) |
| **08** | **Device Matrix & Master Test Case Bank** | Chiến lược chọn thiết bị dựa trên rủi ro (Tier 1/2/3 Device Matrix), phân bổ máy thật vs Emulator/Cloud Farm, kèm **Ngân hàng Test Case tổng hợp đa nền tảng** sẵn sàng dùng cho Regression | [08-device-matrix-and-test-case-bank/README.md](./08-device-matrix-and-test-case-bank/README.md) & [master-test-case-bank.md](./08-device-matrix-and-test-case-bank/master-test-case-bank.md) |
| **LAB** | **Automated Compliance Lab (`Node.js 22+`)** | **4 Deterministic Auditors** (27 rules — bao gồm thuật toán **BFS** kiểm định Smart TV Focus Graph), **8 JSON Fixtures** (Dual-Proof Failing vs Passing) và **14 Automated Tests (`PLAT-01`..`PLAT-14`)** | [lab/README.md](./lab/README.md) · [compliance-checker.mjs](./lab/compliance-checker.mjs) · [platform-compliance.test.mjs](./lab/tests/platform-compliance.test.mjs) |

---

## Quickstart (Chạy cục bộ trong 5 giây)

### Yêu cầu môi trường

- **Node.js 22+** (toàn bộ validator và compliance lab chạy hoàn toàn trên **Node.js 22+ built-in standard library — zero external dependencies**, không cần `npm install`).

```bash
# 1. Clone repository
git clone https://github.com/anhdang28/multi-platform-and-store-testing.git
cd multi-platform-and-store-testing

# 2. Chạy bộ xác thực toàn vẹn tài liệu (Markdown links, Mermaid hygiene, JSON fixtures, sanitization)
npm run verify

# 3. Chạy riêng 14 bài kiểm thử tự động Dual-Proof (PLAT-01 .. PLAT-14)
npm run test:lab

# 4. Chạy trọn gói giống GitHub Actions CI (Verify + Lab Tests)
npm test
```

> [!TIP]
> **Nguyên tắc Dual-Proof trong `lab/`:** Mỗi auditor (`auditAppleAppStore`, `auditGooglePlayStore`, `auditSmartTvFocusGraph`, `auditResponsiveAndMobileWeb`) đều được kiểm chứng đồng thời trên fixture lỗi (`*-failing.json` phải bắt chính xác từng mã vi phạm) và fixture chuẩn (`*-passing.json` phải đạt 0 vi phạm), kèm kiểm thử biên tại các ngưỡng quan trọng (`1.09%` Crash Rate, `0.47%` ANR Rate, `14` ngày Closed Testing, `16px` iOS input font size) để loại bỏ hoàn toàn **False-Green Tests**.

---

## Key QA Engineering Takeaways

1. **Shift-Left Store Compliance thay vì chờ Reject:** Biến các quy tắc tĩnh và cấu hình phát hành (`PrivacyInfo.xcprivacy`, `targetSdk`, 16 KB alignment, Edge-to-Edge, Data Safety, Smart TV Focus Graph BFS) thành **Automated Quality Gate** chạy trong CI trước khi đóng gói phát hành lên Store.
2. **Không bao giờ tin giả lập đơn lẻ cho hành vi OS & Browser Engine:** Chrome Desktop Device Toolbar không tái hiện được **iOS Safari WebKit**, **IPv6-only NAT64**, **3-Button Navigation Edge-to-Edge**, hay áp lực thu hồi RAM của **Jetsam/LMKD** — thiết bị thật ở Tier 1 luôn là bước bắt buộc trước Release Sign-Off.
3. **Tách bạch rạch ròi nghiệp vụ Hàng vật lý vs Hàng số:** Trên `MiniShop ↔ Wallet ABC`, đơn hàng vật lý (áo quần giao tận nhà) dùng cổng thanh toán ngoài (`Wallet ABC`), còn gói hội viên số (`MiniShop Plus`) bắt buộc đi qua **Apple StoreKit 2 / Google Play Billing** với đầy đủ **Restore Purchases** và minh bạch gia hạn.
4. **Bảo vệ người dùng sau phát hành bằng Staged Rollout & Vitals Gate:** Phát hành theo nấc (`Phased Release` trên Apple, `5% → 20% → 50% → 100%` trên Google Play) gắn liền ngưỡng dừng khẩn cấp (**Android Vitals**: Crash `< 1.09%`, ANR `< 0.47%`) và quy trình đọc **Pre-Launch Report** trước mọi lần Promote lên Production.

---

## Cấu trúc Thư mục (Directory Tree)

```text
multi-platform-and-store-testing/
├── README.md                                              # Trang tổng quan flagship, sơ đồ kiến trúc & bản đồ 8 chương + Lab
├── package.json                                           # Scripts chạy kiểm định (Node.js 22+, zero external dependencies)
├── .github/
│   └── workflows/
│       └── verify.yml                                     # CI Gate: chạy npm run verify && npm run test:lab
├── scripts/
│   └── validate-repo.mjs                                  # Validator tự động: liên kết, Mermaid, JSON, cân bằng fence & sanitization
├── 01-os-fundamentals/
│   └── README.md                                          # Chương 01: Kiểm thử tầng Hệ điều hành (OS-Level Testing)
├── 02-mobile-app-testing/
│   └── README.md                                          # Chương 02: Kiểm thử Ứng dụng Mobile (iOS & Android)
├── 03-ipad-and-tablet-testing/
│   └── README.md                                          # Chương 03: Kiểm thử iPad, Tablet & Foldables
├── 04-web-and-mobile-web-testing/
│   └── README.md                                          # Chương 04: Kiểm thử Desktop Web, Mobile Web (mWeb) & PWA
├── 05-special-devices-smart-tv/
│   └── README.md                                          # Chương 05: Kiểm thử Smart TV, Smartwatch & Kiosk/POS
├── 06-apple-app-store-compliance/
│   └── README.md                                          # Chương 06: Đạt chuẩn Apple App Store Review (2025–2026)
├── 07-google-play-compliance/
│   └── README.md                                          # Chương 07: Đạt chuẩn Google Play Store Review (2025–2026)
├── 08-device-matrix-and-test-case-bank/
│   ├── README.md                                          # Chương 08: Chiến lược Ma trận Thiết bị dựa trên rủi ro
│   └── master-test-case-bank.md                           # Ngân hàng Test Case tổng hợp đa nền tảng & Store Compliance
└── lab/
    ├── README.md                                          # Hướng dẫn Automated Cross-Platform Compliance Lab
    ├── compliance-checker.mjs                             # 4 Deterministic Auditors (iOS, Google Play, Smart TV BFS, mWeb)
    ├── fixtures/
    │   ├── minishop-ios-failing.json                      # Fixture iOS lỗi (7 vi phạm App Store)
    │   ├── minishop-ios-passing.json                      # Fixture iOS chuẩn (0 vi phạm)
    │   ├── minishop-android-failing.json                  # Fixture Android lỗi (9 vi phạm Google Play)
    │   ├── minishop-android-passing.json                  # Fixture Android chuẩn (0 vi phạm)
    │   ├── minishop-tv-focus-failing.json                 # Fixture Smart TV lỗi (5 vi phạm Overscan/BFS/Focus Trap)
    │   ├── minishop-tv-focus-passing.json                 # Fixture Smart TV chuẩn (6/6 nodes reachable)
    │   ├── minishop-mweb-failing.json                     # Fixture Mobile Web lỗi (6 vi phạm Ergonomics/WCAG)
    │   └── minishop-mweb-passing.json                     # Fixture Mobile Web chuẩn (0 vi phạm)
    └── tests/
        └── platform-compliance.test.mjs                   # 14 Automated Dual-Proof & BVA Tests (PLAT-01 .. PLAT-14)
```

---

## Tuyên bố Miền Mô phỏng (Simulated Domain Disclaimer)

> [!NOTE]
> Toàn bộ tên thương hiệu ứng dụng (**`MiniShop`**, **`MiniShop Plus`**, **`MiniShop TV`**, **`MiniShop SupportBot`**, **`Wallet ABC`**), tên gói (`com.minishop.app`, `com.walletabc.app`), tên miền (`*.minishop.test`, `*.abc.test`), tài khoản mẫu (`reviewer.demo@minishop.test`) và tệp JSON fixture trong repository này đều là **dữ liệu mô phỏng 100% phục vụ mục đích học tập, kiểm thử và minh họa kỹ thuật QA**. Không chứa bất kỳ thông tin nội bộ, bí mật thương mại, dữ liệu cá nhân thật hay tài sản của tổ chức thực tế nào.
