# V6 Stage C — Expressive Premium Bento EdTech

Ngày: 11/12/2026. **Stage C hoàn tất — sẵn sàng đánh giá Gate 2.** Gate 1 đã được người dùng duyệt: **B làm art direction chính, kết hợp có chọn lọc Editorial Typography của A và Layered Surfaces của C**. Gate 2 chưa được duyệt; chưa triển khai Stage D.

[Mở gallery runtime before/after](index.html) · [Mở trên preview server](http://127.0.0.1:8766/docs/design/v6/stage-c/index.html) · [Concept B tham chiếu](../previews/b-due-390.png) · [Design system](../../../../designsytem.md).

## Thay đổi thực tế

| Khu vực | V5 | V6 Stage C |
|---|---|---|
| Home | Hero Indigo rộng, CTA Mint, metrics ở hàng dưới | Featured sáng cạnh cột metrics; display số từ 44; IPA hẹp cạnh thư viện rộng; AI có robot gốc và hành động rõ |
| Vocabulary | Danh sách ba hàng cùng nhịp, graphic dẫn đầu | Collection đầu rộng khi số lượng lẻ; các cover còn lại thành cặp; minh họa theo topic tích hợp vào bề mặt, tên dài tự tăng chiều cao |
| Flashcard | Card phẳng, mặt sau Lavender phủ toàn bộ | Mép giấy Mint/Lavender, shadow nhẹ, bề mặt học White ở hai mặt; headword/IPA vẫn là trọng tâm; ngữ cảnh được gom bằng divider Teal |
| Bottom Navigation | Icon nền selected + label, press tĩnh | Giữ selected treatment và năm điểm đến; press 140 ms, Reduce Motion, icon/label compact với touch target tối thiểu 48; bổ sung `aria-selected` trên web |

**B quyết định composition:** Home hai tỷ lệ cột, Library dùng cover và nhịp lệch cân. **A đóng góp hierarchy:** due count, metrics và title có nhịp rõ, bỏ slogan Home dư thừa. **C đóng góp depth:** chỉ dùng lớp giấy và shadow ở Flashcard, không phủ shadow/gradient lên mọi module.

## Bám concept B và các điều chỉnh có chủ đích

- Giữ vị trí header, SRS bên trái, ba metrics bên phải, IPA bên trái/Vocabulary bên phải và AI cuối nội dung như B. Dùng chính SVG workbench, sách khám phá và shelf đã duyệt; mở rộng thành các scene cùng hệ cho topic thật.
- Giữ Primary Indigo `#4F46E5`, Accent Mint `#2DD4BF` và toàn bộ `colors` object. Chỉ thêm vai trò typography `featureValue`, `metricValue`, `supporting`, motion `referencePress: 140` và elevation `study` trong nguồn token hiện có.
- Dùng font Inter đã bundle. Ký hiệu IPA dùng system fallback của app thay vì serif trong mockup HTML để giữ Unicode và font scaling phù hợp nền tảng.
- Tại màn nhỏ hoặc font lớn, các cụm Bento chuyển thành một cột. Chiều cao tăng theo text; không cố giữ toàn bộ nội dung trong một màn bằng cách cắt chữ hoặc che navigation.
- Empty Home dùng sách và mở Vocabulary; active/pending SRS dùng graphic review và mở Review; loading/error giữ số liệu `–`. Không chuyển lỗi tải thành trạng thái zero.
- Library không thêm category, lesson count hoặc word count không có trong API. Graphic lấy từ stable topic ID qua resolver hiện hữu; layout không thay thứ tự dữ liệu.
- Flashcard dùng biến thể `appearance="bento"` chỉ từ route Flashcard. Các nơi dùng chung như Review Session và Saved Flashcards giữ biến thể mặc định, chờ Gate 2 trước rollout art direction.
- Shared Bottom Navigation xuất hiện trên các tab hiện hữu theo phạm vi được duyệt. Các màn IPA/AI/Profile/Auth/Review không được redesign ở Stage C.

## Bằng chứng runtime

Baseline là V5 được chụp trong Stage A ngay trước Stage C, tại cùng viewport 320 × 568, 390 × 844 và 430 × 932. Dữ liệu là tài khoản QA local độc lập; cùng deck, từ và tiến trình học tương đương. Home due dùng 15 từ đã học/đến hạn/ôn thêm và streak 0. Tên QA và giờ hệ thống có thể khác; không có thông tin tài khoản cá nhân.

| Trạng thái tại 390 × 844 | V5 runtime | V6 Stage C runtime |
|---|---|---|
| Home có từ đến hạn | [Before](../../../../.artifacts/ui-design-v6/baseline-runtime/after/home-due-390.png) | [After](../../../../.artifacts/ui-design-v6-stage-c/after/home-due-390.png) |
| Home chưa có từ đến hạn | [Before](../../../../.artifacts/ui-design-v6/baseline-runtime/after/home-390.png) | [After](../../../../.artifacts/ui-design-v6-stage-c/after/home-390.png) |
| Vocabulary — Tất cả | [Before](../../../../.artifacts/ui-design-v6/baseline-runtime/after/vocabulary-390.png) | [After](../../../../.artifacts/ui-design-v6-stage-c/after/vocabulary-390.png) |
| Vocabulary — Chủ đề | [Before](../../../../.artifacts/ui-design-v6/baseline-runtime/after/vocabulary-topics-390.png) | [After](../../../../.artifacts/ui-design-v6-stage-c/after/vocabulary-topics-390.png) |
| Flashcard mặt trước | [Before](../../../../.artifacts/ui-design-v6/baseline-runtime/after/flashcard-front-390.png) | [After](../../../../.artifacts/ui-design-v6-stage-c/after/flashcard-front-390.png) |
| Flashcard mặt sau | [Before](../../../../.artifacts/ui-design-v6/baseline-runtime/after/flashcard-back-390.png) | [After](../../../../.artifacts/ui-design-v6-stage-c/after/flashcard-back-390.png) |
| Bottom Navigation | Vùng footer trong các ảnh Home/Library trước | Vùng footer trong các ảnh Home/Library sau; gallery có crop HTML từ ảnh runtime |

Concept ở cột giữa trong gallery **là mockup**, không gắn nhãn thành app. Ảnh V5/V6 bên cạnh là runtime Expo Web. Các fixture dài/120 collection được ghi nhãn QA, chỉ intercept trong trình duyệt, không thêm dữ liệu vào catalogue production.

## Regression và giới hạn

Kết quả cuối cùng và metadata được lưu tại [.artifacts/ui-design-v6-stage-c/](../../../../.artifacts/ui-design-v6-stage-c/). Lint/typecheck/unit/export và các kiểm tra runtime được ghi riêng, không dùng kết quả Stage A làm kết quả sau triển khai.

| Kiểm tra sau triển khai | Kết quả / bằng chứng |
|---|---|
| `npx expo lint` | PASS — [lint.log](../../../../.artifacts/ui-design-v6-stage-c/lint.log) |
| `npx tsc --noEmit` | PASS — [typecheck.log](../../../../.artifacts/ui-design-v6-stage-c/typecheck.log) |
| Unit tests hiện có | 28/28 PASS — [unit.log](../../../../.artifacts/ui-design-v6-stage-c/unit.log) |
| Expo export Android, iOS, web | PASS trên source cuối — [export-final.log](../../../../.artifacts/ui-design-v6-stage-c/export-final.log) |
| Web regression, animation bật | 10/10 nhóm PASS, **68 capture** — [ui-results.json](../../../../.artifacts/ui-design-v6-stage-c/ui-results.json); auth, học 15 từ, quiz, saved, SRS/reveal/rating, IPA, AI/profile và resume session thật; sau một rating còn 14 từ đến hạn, không giả lập tiến độ |
| Edge states, Reduce Motion | 4/4 nhóm PASS — [ui-states-results.json](../../../../.artifacts/ui-design-v6-stage-c/ui-states-results.json); email dài, loading/error/retry, catalogue lỗi và Home giữ `–` khi chưa tải |
| Kiểm tra bổ sung | 5/5 nhóm PASS — [polish-results.json](../../../../.artifacts/ui-design-v6-stage-c/polish-results.json); A2, avatar lưu thật, history offline, 120 collection/tên dài, headword/IPA/ví dụ dài ở 320 |
| Web selected state | PASS — [navigation-diagnostic.json](../../../../.artifacts/ui-design-v6-stage-c/navigation-diagnostic.json); một tab `aria-selected=true`, bốn tab false |
| Android emulator API 35 | 11/11 bước PASS — [results.json](../../../../.artifacts/v6c-android-20261211-152733/results.json); login, search, flip, bookmark, saved review/unbookmark |
| Android font 150% | PASS — [native-polish-results.json](../../../../.artifacts/ui-design-v6-stage-c/native-polish-results.json); Home reflow, IPA/detail, profile, flashcard và rating hai cột; đã khôi phục 1.0 |
| Android audio/recording | 2/2 kiểm tra runtime PASS — [native-audio-results.json](../../../../.artifacts/ui-design-v6-stage-c/native-audio-results.json); gọi phát mẫu không lỗi, recorder start/stop và quality gate thật; không gửi scoring |
| Gallery | PASS — [gallery-checks.json](../../../../.artifacts/ui-design-v6-stage-c/gallery-checks.json); ảnh và link ở ba viewport tải được, không lỗi JavaScript |

63 capture có đối chiếu tương ứng trong baseline V5; năm ảnh bổ sung gồm mặt sau 320/430 và Home resume ba viewport. Không có suite component test độc lập sẵn có; các component được đi qua bằng các luồng runtime trên.

Đã xem ảnh runtime, đối chiếu Home với B, kiểm tra cả mặt thẻ, wrapping và scroll. Có [Home 100%](../../../../.artifacts/ui-design-v6-stage-c/after/android-home.png), [Home 150%](../../../../.artifacts/ui-design-v6-stage-c/after/android-home-font150.png), [Flashcard 150%](../../../../.artifacts/ui-design-v6-stage-c/after/android-flashcard-font150.png) và [Home cuối lượt](../../../../.artifacts/ui-design-v6-stage-c/after/android-home-final.png). App được để ở Home với font scale 1.0.

QA phát hiện adapter React Native Web không chuyển `accessibilityState.selected` thành `aria-selected`. Navigation tham chiếu đã bổ sung ARIA trên web; native giữ `accessibilityState` hiện hữu. Không bỏ assertion để làm test pass. Helper QA cũng đã nhận lại token đăng nhập mới sau đổi mật khẩu, vì token cũ được backend vô hiệu hóa đúng hành vi.

Chưa có native iOS runtime hoặc thiết bị thật. Expo export iOS không thay thế smoke test iOS. Không chứng nhận chất lượng nghe bằng tai, screen reader đầy đủ hoặc dịch vụ Gemini/Chivox chưa cấu hình. Không tạo AI response/scoring giả để làm QA pass.

## Phạm vi file

- `src/screens/{home,vocabulary,flashcard}-screen.tsx`.
- `src/components/{bottom-navigation,press-surface,learning-ratings}.tsx`; mới `learning-scene.tsx`.
- `src/features/vocabulary/components/study-flashcard.tsx` — biến thể trình bày, giữ flip/audio/reveal logic.
- `src/theme/tokens.ts` — token bổ sung; colors cũ giữ nguyên.
- `assets/graphics/bento/{review,study,library,time,location,chat,work,city}.svg` — tám scene nhẹ, không có mascot mới.
- `scripts/test-ui-redesign.cjs` — thêm capture, kiểm tra resume thật và cập nhật token QA sau đổi mật khẩu.
- `designsytem.md`, hồ sơ `docs/design/v6/stage-c/` và helper/artifact QA riêng.

Các file backend, database, API/repository/hook/model nghiệp vụ, route, package/config và các screen ngoài phạm vi giữ nguyên so với baseline. Không commit/push.

Đã đối chiếu checksum file hiện hữu: chỉ tám file production được sửa trong phạm vi cho phép, cộng component/scene mới. Toàn bộ `colors` object giữ nguyên. [source-scope.json](../../../../.artifacts/ui-design-v6-stage-c/source-scope.json) ghi chi tiết. Không tìm thấy lệnh `/code-review` trong script/config repository; đã đọc diff so với baseline và kiểm tra handlers, route, default variant, reveal guard và phạm vi tác động thay vì giả lập một lệnh không tồn tại.

Frontend đang chạy tại `http://localhost:8081`, API local cổng 8080; Android Expo Go mở trên emulator. Metro giữ CI mode, một worker để tránh lỗi watch `EMFILE` của môi trường Windows đã gặp trước đó; chỉnh source cần restart Metro.

## Điều kiện Gate 2

Mục tiêu người dùng: V5 tham chiếu **8.0/10**; V6 tối thiểu **8.5**, kỳ vọng **9.2**, lý tưởng **9.5**. Đây là mục tiêu chất lượng để Product Owner đánh giá bằng ảnh/runtime; agent không tự gán điểm đạt hoặc ghi Gate 2 approved.

Sau khi trình đủ screenshot và QA, **dừng tại Approval Gate 2**. Chỉ sau khi người dùng duyệt mới triển khai Stage D cho các màn còn lại; giữ composition phù hợp nhiệm vụ từng màn, không copy Bento Home vào mọi tác vụ.
