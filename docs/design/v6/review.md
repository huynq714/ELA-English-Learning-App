# ELA V6 — Audit và ba concept Home

Ngày: 11/12/2026 · **Hồ sơ Stage A + B lưu vết**. Gate 1 hiện đã được người dùng duyệt cho B kết hợp typography A và surfaces C; xem [Stage C](stage-c/report.md).

Đây là hồ sơ concept trước triển khai. Tại thời điểm Stage A/B, production vẫn là V5 và chưa có lựa chọn art direction. Người dùng sau đó đã duyệt Gate 1; trạng thái triển khai và bằng chứng mới được ghi riêng trong hồ sơ Stage C.

## Xem ba hướng

[Mở bản HTML có đổi trạng thái, viewport và cỡ chữ](concepts.html) · [Mở qua preview server local](http://127.0.0.1:8766/docs/design/v6/concepts.html) · [Ảnh so sánh ba concept](previews/comparison.png).

Tất cả ảnh concept dùng viewport tham chiếu **390 × 844**, font Inter đã bundle, cùng bộ màu Indigo & Mint và cùng trạng thái dữ liệu QA. Các ảnh này là render HTML/CSS/SVG của mockup, **không phải screenshot app đã redesign**. Ảnh V5 runtime nằm riêng tại [baseline-runtime/after](../../../.artifacts/ui-design-v6/baseline-runtime/after/).

| Concept | Bố cục và ưu tiên | Preview có lịch ôn | Preview chưa có lịch ôn |
|---|---|---|---|
| A — Expressive editorial | Canvas mở; typography dẫn mắt; folio nằm lệch trục; Vocabulary và IPA có nhịp cao thấp | [A / due](previews/a-due-390.png) | [A / empty](previews/a-empty-390.png) |
| B — Illustrative Bento | SRS cạnh cột thống kê; IPA hẹp cạnh thư viện rộng; cảnh giấy/sách làm điểm neo | [B / due](previews/b-due-390.png) | [B / empty](previews/b-empty-390.png) |
| C — Layered premium | Lớp giấy bên dưới summary; canvas trắng; các module là hàng mở với divider | [C / due](previews/c-due-390.png) | [C / empty](previews/c-empty-390.png) |

![Ba concept Home — mockup, chưa triển khai](previews/comparison.png)

## Stage A — Audit V5

### Phạm vi thực tế

- Expo **58**, React Native **0.88.1**, React **19.3**; npm/package-lock, không có Bun lock. Giữ cấu trúc Expo Router và convention hiện tại.
- Có **22 file route màn hình** trong `src/app/` và hai `_layout.tsx`. Năm tab là Home, Vocabulary, IPA, AI và Profile. Không thêm route cho concept.
- Các màn ngoài tab gồm welcome, login, register; ba bước khôi phục mật khẩu; my-vocabulary và folder; flashcard, saved-flashcards, quiz; review và review-session; IPA detail/practice/result; change-password.
- `src/theme/tokens.ts` là nguồn màu/spacing/type; Inter được bundle, IPA dùng system fallback. Shared `Screen` đã có safe area, scroll và footer tách biệt. `PressSurface`/flashcard flip đã hỗ trợ Reduce Motion.
- Functional icon SVG có sẵn; bảy graphic V5 theo topic; logo, onboarding illustration và robot hiện hữu. Có thể mở rộng bằng SVG nhẹ qua `expo-image`; chưa có nhu cầu thêm dependency.
- Repository có nhiều thay đổi chưa commit từ các vòng trước. Đã lưu checksum **458 file production/config** trước khi làm V6 để kiểm chứng không ghi đè, gồm source, assets, backend và database ngoài thư mục build.

### Nhận xét từ ảnh runtime

| Khu vực | Giữ lại | Điểm cần thay ở vòng thiết kế được duyệt |
|---|---|---|
| Home | CTA theo tình trạng SRS thật; metrics và streak có nghĩa; hai module Vocabulary/IPA | Hero due chiếm khoảng 247 px chiều cao tại 390 px; mảng Indigo + CTA Mint lấn át; graphic 80 px vẫn là vật trang trí cạnh chữ. AI cần cuộn ở snapshot V5. |
| Vocabulary | Search/filter/level; topic ID ổn định; thư mục từ đã lưu | Ba hàng cùng nhịp, cùng kích thước graphic dẫn đầu; giống catalogue quản lý hơn thư viện được biên tập. Cần tích hợp cover và nội dung sau Gate 1. |
| Flashcard | Headword, IPA, flip, bookmark/audio, câu ví dụ, rating đủ rõ | Hình chữ nhật trắng lớn còn phẳng; có thể dùng mép giấy và lớp thẻ rất nhẹ để gắn hình thức với hành vi học, không lấp khoảng trống bằng trang trí. |
| IPA | Phân nhóm, Unicode, ví dụ, cột responsive, controls thật | Ưu tiên giữ; chỉ hiệu chỉnh typography/cell/surface khi rollout sau Gate 2. |
| AI | Robot, Free Talk guard, Roleplay/scenarios và history | Giữ thông báo availability trung thực. Home chỉ mở khu vực tình huống/lịch sử, không hàm ý provider đang hoạt động. |
| Auth/Profile/Navigation | Form native, validation, keyboard, read-only email, five-tab behavior | Giữ các phần đang tốt; chỉ đồng bộ art direction đã duyệt, không dùng hero Home cho form. |

Snapshot tham chiếu: [V5 Home due](../../../.artifacts/ui-design-v6/baseline-runtime/after/home-due-390.png), [Library](../../../.artifacts/ui-design-v6/baseline-runtime/after/vocabulary-390.png), [Flashcard](../../../.artifacts/ui-design-v6/baseline-runtime/after/flashcard-front-390.png). Ảnh sử dụng tài khoản QA local; không có tài khoản cá nhân.

### Cơ sở và giới hạn stack

Ưu tiên phân cấp theo tầm quan trọng, grouping bằng alignment/whitespace và đổi bố cục khi tăng chữ, theo [Apple HIG — Layout](https://developer.apple.com/design/human-interface-guidelines/layout.md). Kiểu chữ giữ vai trò nội dung rõ và hỗ trợ tăng kích thước theo [Apple HIG — Typography](https://developer.apple.com/design/human-interface-guidelines/typography.md). Chỉ dùng các nguyên tắc, không sao chép nhận diện hoặc layout của ứng dụng khác.

Đã đối chiếu [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/). Những hướng này có thể thực hiện bằng View/Text/ScrollView, SVG tĩnh, transform và Animated hiện có. Không cần shader, blur, native module hoặc font mới. Sau khi duyệt vẫn phải kiểm tra rendering của chính implementation trên Android/iOS; CSS mockup chưa chứng minh tính tương thích native.

## Stage B — Rationale và đánh đổi

### A — Expressive editorial

Điểm neo là typography trên canvas mở: số từ đến hạn và hành động nằm bên trái; giấy gấp, bút và đường cong Mint tạo đối trọng bên phải. Không dùng một nền Indigo phủ toàn hero. Ba metrics thành một dải thông tin; Vocabulary lớn hơn IPA và lệch baseline có chủ đích.

Graphic là một bố cục folio có trang gấp, nền giấy sau và đường chuyển động tĩnh; không phải functional icon phóng to. Không có waveform hoặc biểu tượng thành tích. Indigo dành cho CTA và nét; Mint dùng làm khoảng nền để giữ nhịp thoáng.

Ưu điểm: khác rõ V5, nhẹ, typography dễ trở thành dấu hiệu nhận diện. Đánh đổi: tên dài và câu trạng thái dài cần ưu tiên vùng chữ; khi font 150%, minh họa nên giảm vai trò, layout cuộn tự nhiên. Không dùng những câu slogan mới để lấp chỗ trống.

### B — Illustrative Bento — đề xuất

SRS là module cao, hẹp cạnh ba thống kê thật; bên dưới đổi nhịp sang IPA hẹp và thư viện rộng. Cảnh học tập có giấy trước/sau, đường vòng, ký tự và dụng cụ đặt trên cùng một mặt phẳng. Cover thư viện gồm bản đồ, sách và cửa hàng, tham chiếu các topic thực tế.

Lavender làm nền SRS, CTA White với chữ Indigo đậm; Mint dành cho thư viện, canvas và metrics giữ neutral. Cách chia diện tích cho phép toàn bộ entry chính, gồm AI, xuất hiện ở viewport 390 × 844 với trạng thái due tham chiếu. Graphic nằm trong vùng riêng, không đè lên chữ.

Ưu điểm: phá nhịp stack của V5 rõ nhất, graphic hiện diện đủ lớn, các module có cá tính riêng. Đánh đổi: ô SRS cao hơn gợi ý 160–190 vì đặt cạnh metrics thay vì trải toàn chiều ngang; CTA dài có thể tăng chiều cao. Khi compact/font lớn, cần chuyển về một cột. Không cố ép AI vào một viewport bằng cách cắt nội dung.

### C — Layered premium

Hoạt động review được thể hiện bằng hai mép giấy sau một summary sáng; chiều sâu nằm ở các mép và shadow nhẹ. Bên dưới, Vocabulary và IPA chuyển thành hàng nội dung mở thay vì hai card. Canvas trắng và controls nhỏ cho cảm giác tập trung, gần trải nghiệm học.

Ưu điểm: native, gọn về thị giác, dễ mở rộng sang flashcard và settings mà không trang trí quá mức. Đánh đổi: hiệu ứng WOW nhẹ hơn B; AI có thể cần cuộn thêm ở bố cục tham chiếu. Implementation cần giới hạn shadow ở nhóm thẻ để không tạo nhiều lớp cạnh tranh.

**Khuyến nghị ban đầu là B**, nếu mục tiêu ưu tiên là khác biệt bố cục và graphic identity. A phù hợp khi ưu tiên typography; C phù hợp khi ưu tiên sự yên tĩnh và cảm giác native. Gate 1 sau đó đã duyệt B, kết hợp có chọn lọc A/C.

## Mapping dữ liệu và hành động — áp dụng cho cả ba concept

| Nội dung / trạng thái | Nguồn hiện tại | Trình bày dự kiến | Điểm đến / hành vi giữ nguyên |
|---|---|---|---|
| Greeting, tên, avatar entry | `homeGreeting`, session user | Header compact; hỗ trợ tên dài | `/profile` |
| Có từ đến hạn | `summary.dueCount > 0` | Due count thật, graphic review, CTA ôn SRS | `/review` |
| Có phiên đang chờ | `pendingSessionId` hoặc `activeSessionId` | CTA “Tiếp tục ôn tập”; không bịa phần trăm hoàn thành | `/review`, giữ logic resume bên trong review |
| Không có từ đến hạn | Summary đã tải, due 0, không pending | Sách học tập và CTA “Khám phá từ vựng” | `/vocabulary` |
| Đang tải | Chưa có summary, chưa có lỗi | Số liệu `–`; không coi như zero | “Mở ôn tập” → `/review` |
| Lỗi tải | Error của hook | Số liệu `–` và thông báo rõ | Giữ lỗi thật và hành động hiện tại; không thêm API/retry ngoài contract |
| Đã học qua / Đến hạn / Ôn thêm | `learnedCount` / `dueCount` / `cramCount` | Giữ nguyên ba chỉ số và ý nghĩa | Metric đầu → `/vocabulary`; hai metric còn lại → `/review` |
| Streak | `currentStreak` | Số ngày thật; không có streak giả | Giữ là thông tin |
| Vocabulary / IPA | Các module đang có | Hai composition có tỷ lệ riêng | `/vocabulary` / `/ipa` |
| AI | Entry Home, trạng thái thật trong màn AI | “Xem tình huống & lịch sử” không hàm ý AI online | `/ai`; giữ guard Free Talk, các action Roleplay/history thật |
| Bottom Navigation | Năm tab hiện tại | Icon family hiện có, một selected treatment | `/home`, `/vocabulary`, `/ipa`, `/ai`, `/profile` |

Các preview dùng số liệu tham chiếu **15 / 15 / 15, streak 0** đã có trong runtime QA V5, và **0 / 0 / 0** của tài khoản mới. “ELA QA” là tên hiển thị ẩn danh cho mockup. Loading/error/resume là trường hợp thiết kế mô phỏng để duyệt, không phải ảnh runtime các trạng thái đó. Không thêm dữ liệu giả vào app hoặc gọi API từ preview; nút trong mockup chỉ giải thích mapping ngoài frame.

## Đề xuất cập nhật Design System — chưa áp dụng production

- **Brand lock:** giữ chính xác Primary `#4F46E5`, Accent `#2DD4BF` và toàn bộ bảng màu gốc; tiếp tục dùng sắc độ accessibility của V5. Chưa có đề xuất đổi font hoặc thêm màu thương hiệu.
- **Graphic language:** dùng trang giấy gấp, các lớp folio và đường cong Mint có điểm bắt đầu/kết thúc rõ. Functional icons vẫn là SVG family hiện tại. Bộ concept gồm `editorial-folio`, `bento-workbench`, `premium-stack`, `topic-shelf`, `discovery-book`; chưa đưa vào `assets/` production.
- **Composition:** Hero không bắt buộc là card; metrics có thể là dải hoặc cột; module được phân diện tích theo nội dung. Chỉ dùng Bento khi giúp đọc và truy cập.
- **Typography:** giữ Inter và fallback IPA; phân biệt display dữ liệu, title module, caption. Không dùng general UI font để thay dữ liệu IPA hoặc ép font scaling.
- **Shape/depth:** mép giấy và corner fold là motif đồ họa, không phải badge. Một nhóm shadow tập trung, không phủ mọi card. Không cần gradient để tạo khác biệt trong các concept này.
- **CTA:** Indigo trên White hoặc White trên Indigo; tránh mảng Mint lớn cạnh tranh CTA. Mint dùng làm vùng cân bằng.
- **Motion:** sau khi duyệt, cân nhắc press 140 ms, component 200 ms và flip hiện có 280 ms; giữ Reduce Motion. Chưa sửa motion token của app.
- **Adaptability:** thiết kế 390 là reference; 320/430 và font 150% là biến thể cần cuộn/reflow. Khi implementation, phải dùng layout theo content, không copy chiều cao cố định của frame mockup.
- **Một design system:** nếu được duyệt, cập nhật `src/theme/tokens.ts` và các component hiện hữu khi cần. CSS variables trong file HTML chỉ phục vụ trình bày concept, không import vào app hoặc tạo theme mobile thứ hai.

## Kiểm tra đã thực hiện

| Kiểm tra | Trạng thái và bằng chứng |
|---|---|
| Baseline `npx expo lint` | PASS — [log mới](../../../.artifacts/ui-design-v6/baseline-lint.log) |
| Baseline `npx tsc --noEmit` | PASS — [log mới](../../../.artifacts/ui-design-v6/baseline-typecheck.log) |
| Baseline unit tests | 28/28 PASS — [log mới](../../../.artifacts/ui-design-v6/baseline-unit.log) |
| Baseline app web runtime | 10/10 nhóm PASS, 63 capture — [kết quả mới](../../../.artifacts/ui-design-v6/baseline-runtime/ui-results.json); auth/navigation/vocabulary/quiz/saved/SRS/IPA/AI/profile |
| Baseline Expo export web | PASS — [export mới](../../../.artifacts/ui-design-v6/baseline-export.log). Native Android/iOS export và Android smoke của V5 là lịch sử, không ghi nhận thành lượt test V6 mới. |
| Mockup HTML | 24 kiểm tra render/state PASS — [concept-checks.json](../../../.artifacts/ui-design-v6/concept-checks.json); 3 concept × due ở 320/390/430, empty/resume/loading/error ở 390, font 150% ở 320; không lỗi JavaScript, không tràn ngang, last AI entry cuộn trên nav, giữ năm tab và CTA mapping |
| Visual review concept | Đã xem các ảnh render, chỉnh lại vùng minh họa B để không chạm chữ, đối chiếu dữ liệu và các trạng thái; ảnh tại [previews](previews/) |
| Bảo vệ production | Không sửa `src/`, assets production, backend/database hoặc package/config; checksum trước/sau ở [scope-check.json](../../../.artifacts/ui-design-v6/scope-check.json) |

Chưa có implementation V6, nên **V6 native visual QA / regression sau redesign: NOT VERIFIED — chờ Gate 1 và triển khai Stage C**. Không dùng việc render HTML hoặc build baseline làm bằng chứng native V6 đạt. Không chạy lại Android emulator/iOS cho concept; screen reader, chất lượng audio và AI/scoring online không thuộc kiểm chứng bản mockup này. Không có suite component-test riêng sẵn có; các component V5 được đi qua trong runtime baseline.

## Gate và bước tiếp theo

File yêu cầu: **“Stop after Stage A and Stage B.”** Chỉ sau khi Product Owner chọn/duyệt A, B hoặc C mới triển khai Stage C: **Home, Vocabulary Library, Flashcard và Shared Bottom Navigation**. Sau đó chụp screenshot runtime, so với mockup đã duyệt và baseline V5, chạy kiểm thử và trình Gate 2. Các màn còn lại chỉ rollout sau Gate 2.

Trong Stage A/B, production UI được giữ nguyên và chưa commit/push. Checksum ở hồ sơ này là mốc trước triển khai, không thay thế kiểm tra phạm vi và QA Stage C. Trạng thái đang dùng được cập nhật trong `designsytem.md` và báo cáo Stage C.
