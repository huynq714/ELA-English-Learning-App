# ELA Design System

Phiên bản hiện hành: **V6.1 — Targeted Premium Polish**, thuộc **Expressive Premium Bento EdTech, Indigo & Mint Edition**. Product Owner đánh giá V6 Stage C **8.9/10**, V6.1 rollout toàn ứng dụng **8.4/10** và **chưa cấp Final Product Acceptance**. Mục tiêu 9.2/10 là tiêu chí để PO nghiệm thu, không phải điểm agent tự xác nhận. Cập nhật ngày 11/12/2026.

Art direction được giữ cố định: **Concept B**, kết hợp có chọn lọc Editorial Typography của A và Layered Surfaces của C. Home, Vocabulary Library, Flashcard và Bottom Navigation được bảo vệ; lượt hiện hành chỉ sửa lỗi, accessibility, responsiveness và điểm thiếu nhất quán cụ thể. Tập trung IPA Detail/Practice, Quiz Result, chat và Empty States; không full redesign. Mốc dừng là **nghiệm thu cuối của Product Owner**.

## Nguồn và phạm vi

Tài liệu này hợp nhất nền tảng V2, art direction V4, Final Product Polish V5, Master Prompt V6 và các brief V6.1. **Final Acceptance & Targeted Premium Polish là brief mới nhất**, ưu tiên khi có mâu thuẫn về phạm vi/gate; các phụ lục nguồn và kết quả rollout trước là lịch sử. Giữ tên, bảng màu gốc, dữ liệu và nghiệp vụ. Chưa có toàn văn V3; không tự suy diễn yêu cầu riêng của V3.

Yêu cầu V5 trước đây là cập nhật Markdown, triển khai và chạy ứng dụng. Nội dung V4/V5 gốc được giữ ở phụ lục như lịch sử; không ghi nhận một lượt duyệt Product Owner chưa diễn ra.

Stage A/B và Stage C là các mốc đã hoàn tất. Yêu cầu V6.1 mới nhất **chính thức duyệt Gate 2**, thay thế điều kiện chờ Gate 2 trước đây và cho phép triển khai finishing, Stage D, visual QA và regression QA. Không tự xem điểm tự đánh giá là nghiệm thu cuối.

Giữ tên English Learning App/ELA, logo, illustration hiện có, năm tab và 22 route, API contracts, authentication, dữ liệu thật, điều kiện học, FSRS/SRS, audio và chấm phát âm. Không sửa backend hoặc thêm dependency cho thiết kế này. Không commit/push.

Yêu cầu bổ sung trong hội thoại cho phép cấu hình API OTP/Gmail, Chivox và Gemini để sử dụng chức năng thật. Phạm vi này dùng tích hợp backend hiện hữu và cấu hình local; không đổi backend logic, API contracts, scoring hay availability guards. Khóa được lưu bằng Windows DPAPI trong `.artifacts/`, không ghi vào source, frontend, Markdown, log hoặc screenshot.

## V6.1 — Targeted finishing hiện hành

[Before/after gallery](docs/design/v6-1-final/index.html) · [Báo cáo và QA](docs/design/v6-1-final/report.md) · [Visual references](docs/design/v6-1-final/references.html) · [Cấu hình dịch vụ local](docs/LOCAL_SERVICES.md).

- **BUG-01:** đã tái hiện `Unexpected text node: . A text node cannot be a child of a <View>.` và lưu stack trace runtime. Khi có outgoing message mà `vm.error === ''`, biểu thức `vm.error && <AppText>` trả chuỗi rỗng trực tiếp vào `View`. Dùng ternary trả `null`; shared input label/error cũng dùng nhánh `null` rõ ràng. Không suppression, LogBox ignore hoặc try/catch che lỗi.
- **BUG-02:** baseline web có inner outline đen `auto 1px` và outer border Indigo. Web input đặt `outlineWidth: 0`; outer focus border `#4F46E5` vẫn hoạt động qua focus/blur. Native không bị áp rule web.
- **BUG-03:** lỗi chat ở gần composer, có nút retry truy cập được. Message bị lỗi giữ nội dung; pending/failed/sent theo hook thật. Chỉ tự theo cuối khi đang ở cuối hoặc tự gửi; người đang xem lịch sử không bị kéo xuống khi layout đổi. Giữ logic keyboard overlap, request ID và retry hiện hữu, không tự gửi lại.
- **BUG-04:** kiểm tra cuối vùng cuộn của Home, Library, IPA nguyên âm/phụ âm, Profile và Personal Vocabulary; footer tách khỏi scroll. Không dùng ảnh đầu danh sách làm bằng chứng đủ nội dung.
- **IPA Detail:** `PhoneticFolio` làm focal point từ chính ký hiệu catalogue, không vẽ khẩu hình. White folio, mặt chữ Indigo và lớp Mint nhẹ; guidance đọc được, example/audio/practice rows rõ ràng. Glyph dài và font scaling được reflow.
- **IPA Practice/Result:** word paper có từ lớn và âm mục tiêu, recording well có mic/halo và trạng thái thật; hướng dẫn dùng nguyên nội dung catalogue. Chỉ render loading, recording, error, unavailable và result theo điều kiện hiện hữu. Không duration/waveform/score giả, không thay scoring engine.
- **Quiz Result:** headline “Đạt yêu cầu”/“Chưa đạt”, số đúng/tổng, progress bar và số chưa đúng tính chính xác từ result backend. CTA và pass threshold giữ nguyên; kiểm thử cả 5/5 và 0/5.
- **EmptyState:** dùng scene nhẹ + tiêu đề + mô tả; recovery action chỉ gọi handler/route thật. Áp dụng cho search không kết quả, saved/folder/saved flashcards, SRS chưa có thẻ và lịch sử hội thoại rỗng. Loading/error/unavailable vẫn tách riêng.
- **Secondary polish:** onboarding cân bằng tên thành hai dòng ở vùng chữ hẹp/font lớn, không đổi tên. Form border/focus nhất quán, change-password dùng gap 20. Google/Apple dùng asset chính thức local, thay chữ G và icon quả táo cũ; handler DemoNotice hiện hữu giữ nguyên, không tự tạo OAuth.

Token/theme, palette và concept V6 giữ nguyên byte trong lượt targeted; không tạo design system khác. Các quy tắc rollout bên dưới tiếp tục làm nền tảng, nhưng kết quả tự chấm trước đây không thay thế đánh giá **8.4/10 của Product Owner** hoặc nghiệm thu cuối.

### Tích hợp dịch vụ thật

Đã xác thực Gemini, Chivox và SMTP Gmail bằng thông tin người dùng cung cấp. Đã kiểm thử 5 lượt Gemini và báo cáo thật, Chivox với audio tham chiếu được ghi nhãn QA, OTP đến hộp thư rồi verify/reset/login cho tài khoản QA alias riêng. Không đổi mật khẩu tài khoản chính. Kết quả chi tiết, lỗi môi trường/lượt helper trước và giới hạn được ghi trong báo cáo; không ghi giá trị khóa/email cá nhân ở đây.

`scripts/start-local.ps1` tự nạp `GEMINI_API_KEY`, `CHIVOX_API_KEY`, `MAIL_USERNAME`, `MAIL_APP_PASSWORD` từ DPAPI nếu process chưa có cấu hình. `scripts/set-local-service.ps1` hỗ trợ thay cấu hình bằng secure prompt. Chivox giữ phạm vi dev/guard hiện có; không mở khóa thủ công tính năng unavailable. Không commit/push.

### QA targeted finishing

Lint, typecheck và export Android/iOS/web PASS; 30 frontend unit test PASS; Maven có 129 PASS và 33 skipped. Web: 10 nhóm hồi quy, 5 nhóm targeted/component runtime, 4 nhóm edge/Reduce Motion và 5 nhóm stress/round trip đều PASS. Đã kiểm tra 44 glyph/detail và visible ink bounds ở 320. Không còn Unexpected text node trong các luồng liên quan đã chạy; focus giữ một outer border Indigo.

Android emulator: 11 smoke PASS, font 150% PASS (khôi phục 1.0), audio/recording 2 PASS và keyboard/offline/manual retry 2 PASS. Backend đã được khôi phục và app ở Home. Gemini text/report, audio QA, Chivox assessment và OTP delivery/verify/reset/login đã có kết quả thật. Audio Gemini dùng câu tổng hợp QA; không gọi đó là kiểm thử giọng người thật.

[Gallery hiện hành](docs/design/v6-1-final/index.html) có 68 cặp ảnh web ở 23 trạng thái, 8 cặp Android và bằng chứng chỉ After được ghi rõ. Kiểm tra gallery bốn width PASS. Secret-boundary check không tìm thấy bốn cấu hình nhạy cảm trong 1.100 file source/docs/scripts/export/log đã quét. Source scope xác nhận 197 file được bảo vệ không đổi; Home/Flashcard/Bottom Navigation và toàn bộ tokens giữ nguyên byte.

Chưa có native iOS, thiết bị thật, screen reader toàn diện hoặc chứng nhận độ chính xác scoring/giọng nói. [Báo cáo](docs/design/v6-1-final/report.md) ghi đầy đủ log, các lượt helper/provider lỗi trước và kết quả xác minh sau. Mục tiêu 9.2 chưa được tự cấp; **chờ Final Product Owner Acceptance**.

## V6.1 — Quy tắc production hiện hành

[Gallery runtime before/after](docs/design/v6-1/index.html) · [Báo cáo triển khai và QA](docs/design/v6-1/report.md) · [Preview local](http://127.0.0.1:8766/docs/design/v6-1/index.html).

- **Home:** giữ Bento bất đối xứng; số 0 dùng hierarchy phụ, due count ở stats giảm nhấn khi hero đã hiển thị. Empty state có một CTA Vocabulary chính và IPA dạng workspace ngang. Tên dài được wrap; loading/error vẫn dùng `–`.
- **Vocabulary:** search nhẹ, focus Indigo, clear target 48; collection featured chọn theo stable topic/id, không dựa chẵn/lẻ hay thứ tự ngẫu nhiên. Illustration riêng theo chủ đề, nội dung và CTA không bị truncate.
- **Flashcard, Saved, Review Session:** dùng chung layered treatment. Lớp sau nghiêng 1.25°/−0.75°, shadow `0 6px 20px rgba(30,41,59,0.06)`. Mặt thẻ co giãn theo chiều cao/font scale, từ dài dùng 38/48, ví dụ 17/26. Giữ nguyên điều kiện reveal/rating ở từng flow và không thêm lịch ôn dự đoán.
- **Onboarding:** giữ illustration người học và tên hiện có; composition folio, Mint arc, letterform IPA và speech shape. Entrance một lần 200 ms; không thêm step/mascot.
- **Auth/Recovery:** form native, spacing và validation nhất quán, không lạm dụng illustration; giữ guard OTP/reset và keyboard behavior hiện hữu.
- **IPA:** giữ 44 âm và grouping. Chart là lưới công cụ có divider; detail dùng glyph lớn và hướng dẫn mở. Audio có loading/playing/stop thật, mic hiển thị trạng thái thật; kết quả chỉ theo dữ liệu engine và guard hiện hữu. Không waveform/điểm giả.
- **AI:** Free Talk dùng robot hiện có trong composition giấy; Roleplay dùng scene hội thoại. Tình huống dùng food/work/travel/city scenes. Bubble và composer sáng, toolbar giữ chiều cao khi focus để nút Gửi không dịch chuyển. Giữ đúng availability; không tạo reply/report giả.
- **SRS/Quiz:** hierarchy số liệu thực tế, scene ghi nhớ ở overview/completion, lựa chọn và feedback giữ semantic colors. Không tạo streak/progress/achievement mới.
- **My Vocabulary/Folder:** scene theo chủ đề, list mở, saved counts thật và điều hướng hiện hữu. Không thêm thao tác quản lý chưa có trong source.
- **Profile/Settings:** native rows, avatar hiện có, email read-only nền trung tính, selectable rows có focus/press feedback. Không ép Bento vào form.
- **Navigation:** giữ năm tab và chiều cao hiện tại, active icon/label rõ, `aria-selected` trên web cùng native accessibility state. Footer tách khỏi vùng scroll, không floating.

Nguồn token duy nhất vẫn là `src/theme/tokens.ts`. Shared press **140 ms**, component/entrance **200 ms**, flip **280 ms**, screen **300 ms**; token selection **180 ms** chỉ dùng khi phù hợp. Tôn trọng Reduce Motion, không thêm dependency. `LearningScene` dùng vector local, stroke 2.5, Indigo/Mint và motif giấy có cấu trúc; functional icons và logo giữ riêng. `food.svg` là scene mới, không tải ảnh Internet.

Baseline mới của lượt V6.1: `.artifacts/ui-premium-v61/baseline/` và `before/after/` chụp V6 Stage C trước sửa ở 320/360/390/430. Các kết quả kiểm thử V5/V6 bên dưới không thay thế QA V6.1. Khả năng xác minh native iOS, dịch vụ SMTP/AI/scoring và thiết bị thật được ghi riêng trong báo cáo; export không được gọi là native smoke test.

### Lịch sử QA rollout V6.1 — trước targeted finishing

**Lint, typecheck và export Android/iOS/web PASS; 30/30 unit test PASS; web runtime 10 nhóm chính + 4 edge + 5 stress/round trip + 6 V6.1 + 2 SRS result đều PASS.** Android emulator: 11/11 smoke, font 150% (đã khôi phục 1.0), audio/recording và AI composer với bàn phím đều PASS. Đã mở đúng detail/guidance của toàn bộ 44 âm trên web. Không có suite component test độc lập; controls được kiểm tra qua runtime interactions.

Gallery có **38 cặp trạng thái web / 119 cặp ảnh cùng viewport**, 11 cặp Android và ảnh bổ sung chỉ After được gắn nhãn riêng; kiểm tra gallery ở bốn width PASS. [Source scope](.artifacts/ui-premium-v61/source-scope.json) xác nhận 208 file được bảo vệ không đổi và object màu giữ nguyên. Toàn bộ danh sách màn, assets, file thay đổi, logs, rubric và giới hạn ở [báo cáo V6.1](docs/design/v6-1/report.md).

Chưa xác minh native iOS/thiết bị thật, screen reader toàn diện, chất lượng nghe bằng tai, OTP/reset thành công khi SMTP unavailable, AI-generated feedback/report và scoring thành công. Giữ nguyên guard, không dùng dữ liệu giả. Điểm rubric nội bộ làm tròn 9.2 chỉ là nhận định trên bằng chứng hiện có; **nghiệm thu cuối vẫn thuộc Product Owner**. App đang chạy trên Android với font 100%; không commit/push.

## V6 — Art direction đã duyệt tại Gate 1

[Mở ba concept Home](docs/design/v6/concepts.html) · [Preview server local](http://127.0.0.1:8766/docs/design/v6/concepts.html) · [Ảnh so sánh](docs/design/v6/previews/comparison.png) · [Audit và rationale đầy đủ](docs/design/v6/review.md).

Ba hướng dùng cùng viewport 390 × 844, cùng Indigo/Mint, Inter hiện có, cùng dữ liệu tham chiếu QA và mapping hành động. Đây là **mockup HTML/SVG**, chưa phải screenshot app triển khai V6. Bản xem trước có lựa chọn trạng thái due/empty/resume/loading/error, viewport 320/390/430 và cỡ chữ 100%/150%; không gọi API hoặc ghi dữ liệu.

| Hướng | Quyết định bố cục | Preview |
|---|---|---|
| A — Expressive editorial | Canvas mở, typography làm điểm neo, folio lệch trục, hai module lệch baseline | [Ảnh A](docs/design/v6/previews/a-due-390.png) |
| B — Illustrative Bento — đã duyệt | SRS cạnh cột số liệu, IPA hẹp và thư viện rộng, graphic thành cảnh học tập | [Ảnh B](docs/design/v6/previews/b-due-390.png) |
| C — Layered premium | Mép giấy tạo chiều sâu, canvas trắng, module là hàng mở với divider | [Ảnh C](docs/design/v6/previews/c-due-390.png) |

Người dùng đã chọn và chính thức duyệt **B**. Dùng typography có nhịp và phân cấp rõ của A; layering/shadow tiết chế của C. Reflow Bento khi màn nhỏ/font lớn, không áp một grid cho mọi màn hình. Bảo toàn tên, logo, Primary `#4F46E5`, Accent `#2DD4BF`, chức năng, nghiệp vụ, API và backend.

Mục tiêu chất lượng do người dùng đặt: V5 tham chiếu 8.0/10; V6 tối thiểu 8.5, kỳ vọng 9.2, lý tưởng 9.5. Đây là **mục tiêu để Product Owner đánh giá**, không phải điểm nghiệm thu agent tự xác nhận. Stage C phải cung cấp ảnh runtime before/after để duyệt Gate 2; không commit/push.

### Nền tảng thiết kế V6 đã duyệt

- Giữ nguyên chính xác `primary #4F46E5`, `accent #2DD4BF`, bảng màu gốc và các sắc độ accessibility V5. Màu hỗ trợ chỉ bổ sung khi có lý do; vẫn dùng một nguồn token của app.
- Art direction mới cho phép thay composition, bất đối xứng, overlap, SVG có chủ đích và chiều sâu chọn lọc. Không coi anti-AI-slop là cấm sáng tạo; không dùng hiệu ứng lặp lại thay cho bố cục.
- Dùng motif trang giấy gấp, folio nhiều lớp và đường cong Mint. Năm asset concept được lưu trong `docs/design/v6/assets/`; Stage C đưa các scene đã chọn vào `assets/graphics/bento/` và mở rộng theo topic thật. Bộ asset V5, logo, robot và functional icon family được giữ.
- Giữ Inter và IPA fallback; display, dữ liệu học, title và supporting text có vai trò riêng. Giữ spacing grid 4 và screen padding mục tiêu 16–20; layout theo nội dung, safe area, keyboard và font scaling.
- CTA là điểm neo có tương phản, Indigo/White; Mint cân bằng composition. Vùng học vẫn sáng, dễ đọc. Shadow/layering có trọng tâm; gradient chỉ dùng nếu hướng duyệt cần, không áp mặc định.
- Mốc Stage C từng dùng riêng `referencePress: 140 ms`. V6.1 đã rollout shared press 140 ms toàn ứng dụng, component 200 ms và flip 280 ms, giữ Reduce Motion.
- Hero phải phản ánh `dueCount`, pending/active session thật. Zero đưa sang Vocabulary; loading/error dùng `–`, không tạo số liệu. Giữ nguyên ba metrics, streak, route và điều kiện SRS; giữ AI availability, IPA/audio/scoring và các action thật.

### Audit, QA và phạm vi V6

Đã kiểm kê Expo 58, 22 screen route + hai layout, theme/components/assets và thay đổi Git có sẵn. Từ ảnh V5, vấn đề chính là hero chữ nhật chiếm ưu thế, graphics nhỏ đứng cạnh chữ, library cùng nhịp và flashcard thiếu chiều sâu. Giữ các form, IPA, navigation và guard nghiệp vụ đã tốt; chỉ rollout theo hướng đã duyệt.

Baseline Stage A/B: lint PASS, typecheck PASS, 28/28 unit test, 10/10 nhóm web runtime với 63 capture và Expo **web** export PASS. Mockup có 24 kiểm tra render/state. Đây là mốc trước triển khai, lưu tại [review.md](docs/design/v6/review.md) và [.artifacts/ui-design-v6/](.artifacts/ui-design-v6/). QA mới sau Stage C, gồm Android runtime, được ghi trong mục kết quả Stage C bên dưới; không dùng kết quả lịch sử thay cho kết quả hiện tại.

Trong Stage A/B trước khi duyệt Gate 1, production được giữ nguyên; checksum mốc đó ở [scope-check.json](.artifacts/ui-design-v6/scope-check.json). Stage C có thay đổi trong phạm vi đã duyệt; xem [báo cáo Stage C](docs/design/v6/stage-c/report.md) và [kiểm tra phạm vi mới](.artifacts/ui-design-v6-stage-c/source-scope.json). Không commit/push.

### Quy trình tiếp tục bắt buộc

1. **Gate 1 — đã duyệt:** người dùng chọn B, sau đó duyệt chính thức hướng kết hợp B + typography A + surfaces C.
2. **Stage C — hoàn tất:** Home, Vocabulary Library, Flashcard và Shared Bottom Navigation; đã tích hợp design system, chụp runtime và so với mockup + V5.
3. **Gate 2 — đã duyệt trong V6.1:** Product Owner đánh giá Stage C 8.9/10 và cho phép rollout.
4. **Stage D/E — V6.1:** đồng bộ các màn còn lại theo nhiệm vụ từng màn; kiểm tra visual, accessibility, regression, build/runtime. Chỉ dùng `/code-review` nếu có thật; không tự tạo lệnh giả. Trình bằng chứng cho nghiệm thu cuối.

Toàn văn V6 và V6.1 được giữ ở phụ lục cuối file. Kết quả V5/Stage C bên dưới là lịch sử; không lấy kết quả đó thay cho QA V6.1. Gate 2 đã được người dùng duyệt; nghiệm thu cuối vẫn thuộc Product Owner.

## Brand và màu — nguồn chung V5/V6

Nguồn token duy nhất trong ứng dụng: [src/theme/tokens.ts](src/theme/tokens.ts). Không tạo theme song song hoặc hardcode màu trong screen/component.

| Token | Giá trị | Vai trò |
|---|---|---|
| primary | `#4F46E5` | Hành động chính, Home featured, navigation active |
| primaryLight | `#818CF8` | Graphic và chi tiết hỗ trợ; không dùng chữ trắng trên nền này |
| primarySurface | `#E8E7FF` | Mặt sau flashcard và vùng hỗ trợ Indigo |
| primaryPressed | `#4338CA` | Pressed state |
| primaryStrong | `#3730A3` | Chữ/icon Indigo trên Mint |
| accent | `#2DD4BF` | Mint nhận diện, CTA phụ trên vùng Indigo, graphic |
| accentSurface | `#CCFBF1` | Bộ từ cá nhân, graphic học tập |
| accentStrong | `#0F766E` | Nội dung và icon có nghĩa trên nền Mint sáng |
| background | `#F7F8FC` | App shell |
| surface | `#FFFFFF` | Card, form, flashcard mặc định |
| surfaceSecondary | `#F1F5F9` | Vùng trung tính hỗ trợ |
| textPrimary | `#1E293B` | Nội dung chính |
| textSecondary | `#64748B` | Chữ phụ trên White; tránh chữ nhỏ trên nền tinted |
| border | `#E2E8F0` | Divider và viền bề mặt |
| success / successSurface | `#15803D` / `#DCFCE7` | Phản hồi thành công, Good |
| warning / warningSurface | `#B45309` / `#FEF3C7` | Cảnh báo, Hard |
| error / errorSurface | `#DC2626` / `#FEE2E2` | Lỗi, Again |
| info / infoSurface | `#2563EB` / `#DBEAFE` | Thông tin |

### Màu hỗ trợ accessibility

Giữ nguyên các token V4 gốc; bổ sung sắc độ ngữ cảnh khi cặp màu không đủ tương phản:

- `textSupporting: #526278`: body/caption phụ trên background hoặc tinted surface. `#64748B` trên background V4 chỉ đạt khoảng 4.48:1, dưới ngưỡng chữ nhỏ 4.5:1.
- `errorText: #B91C1C`: chữ lỗi trên errorSurface; error gốc trên errorSurface chỉ đạt khoảng 3.95:1.
- `infoStrong: #1E40AF`: chữ thông tin trên infoSurface.
- `controlBorder: #7C8CA3`: viền input và nút outline có tỷ lệ tương phản tối thiểu 3:1; `border` gốc vẫn dùng cho divider/card.
- `onPrimary: #FFFFFF`, `onPrimarySecondary: #E8E7FF`: chữ trên Primary Indigo.
- Mint và Primary Light không dùng mặc định với chữ trắng. Dùng textPrimary/primaryStrong/accentStrong theo tương phản thực tế.
- Các alias cũ vẫn trỏ vào cùng bảng token để giữ tương thích presentation; không còn dùng `#5141C9` hoặc khối `#211B48` làm nền chủ đạo.

## Typography và bố cục

Giữ font Inter đang bundle và system fallback cho IPA. Tôn trọng font scaling, không ép dòng hoặc cắt chữ để giữ layout.

| Vai trò | Size / line height | Weight |
|---|---|---|
| Display | 36 / 44 | Bold |
| Screen title | 30 / 38 | Bold |
| Section | 24 / 32 hoặc 22 / 30 | Semibold |
| Card title | 18 / 26–20 / 28 | Semibold |
| Body | 15 / 22 hoặc 16 / 24 | Regular |
| Label | 14 / 20 | Semibold |
| Caption | 12 / 18 | Regular |
| Flashcard word | 44 / 54 | Bold |
| V6 featured value | 44 / 48 | Bold |
| V6 metric value | 28 / 36 | Semibold |
| V6 supporting | 13 / 18 | Regular |
| IPA hero / grid | 56 / 72; 32 / 44 | System fallback |

Spacing theo lưới 4: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Screen padding 20; section gap 24–32; nội dung tối đa 560. Radius: input 12, button 14, card 16, featured 24. Button ≥52 và vùng chạm ≥48. Safe area và scroll cho màn nhỏ/keyboard.

Giảm uppercase labels: ưu tiên sentence case cho nhãn section, chỉ giữ ký hiệu chuẩn như IPA, A1/A2. Không lồng card để tổ chức mọi nội dung.

## Graphic language và tương tác

Bộ graphic V5 trong `assets/graphics/` được giữ để bảo toàn lịch sử. Production V6.1 dùng `LearningScene` với chín vector trong `assets/graphics/bento/`, gồm workbench review, sách mở, shelf, scene theo topic thật và food cho Roleplay. Nét 2.5, bảng màu Indigo/Mint, tỷ lệ nguồn được giữ khi hiển thị. Glyph ngữ âm có ý nghĩa học tập ở IPA; onboarding được phép dùng letterform trang trí theo brief V6.1. Graphic trang trí không tham gia accessibility tree và không giả làm dữ liệu/tiến độ. Giữ logo, robot và illustration gốc.

`learning-motifs.ts` ưu tiên stable topic ID, sau đó hỗ trợ tên chủ đề của thư mục đã lưu. Fallback là sách học tập; không dùng `Aa` lặp lại hoặc IPA cho SRS.

| Chủ đề thực tế | Graphic |
|---|---|
| `a1-time-frequency` | Đồng hồ |
| `a1-location-movement` | Bản đồ/location |
| `a1-communication-feelings` | Speech bubbles |
| `a2-education` | Sách/bút |
| `a2-work-jobs` | Cặp tài liệu |
| `a2-town-shopping` | Cửa hàng |
| Module SRS | Flashcard/review |

Press mặc định V6.1 và `referencePress` là 140 ms. Bookmark fade 200 ms sau khi trạng thái lưu thật thay đổi; flip 280 ms. Audio chỉ hiển thị selected/stop theo trạng thái loading/playing thực tế của hook. Entrance một lần 200 ms. Tôn trọng Reduce Motion; không chạy vòng animation trang trí hoặc thêm thư viện animation.

## Quy tắc theo màn hình

- **Onboarding:** nội dung padding 20; illustration thích ứng chiều rộng/chiều cao; CTA trong footer có padding ngang 20, dọc 16 cộng safe area. Nội dung vẫn cuộn được khi màn nhỏ hoặc tăng cỡ chữ.
- **Home V6:** featured Primary Surface với CTA White cạnh cột metrics; typography số liệu dẫn mắt. IPA hẹp, thư viện Mint rộng; sách cho học từ và workbench cho SRS. Khi compact/font lớn, reflow theo nội dung. Thống kê lấy từ API; không có lịch ôn dẫn sang Vocabulary, lỗi tải hiển thị `–`.
- **Vocabulary V6.1:** search White, entry từ cá nhân compact; collection cover theo topic thật, featured rộng chọn bằng stable ID/topic, không dựa parity; các cover cặp khi đủ chỗ. Single column khi cần. Tên dài tự tăng chiều cao; không thêm count/category giả; search/filter/loading/empty/error giữ nguyên.
- **Flashcard/SRS:** Flashcard, Review Session và Saved Flashcards dùng biến thể Bento chung: White hai mặt, mép giấy và shadow nhẹ, vùng ví dụ có divider. Headword/IPA và Again/Hard/Good/Easy giữ đúng ý nghĩa, hành vi và điều kiện reveal của từng luồng.
- **IPA:** giữ các nhóm âm British English và dữ liệu/audio/scoring. Bề mặt trắng, active Indigo; số cột thích ứng chiều rộng và font scale.
- **AI:** Free Talk và Roleplay có composition riêng với Indigo/Mint và robot hiện có. Không giả lập provider hoạt động; giữ lịch sử và giới hạn hiện có.
- **Profile/Auth/Navigation:** native patterns, neutral/white, hành động chính Indigo; form, keyboard, validation và email dài phải đọc được. Giữ năm tab; active dùng nền icon và label Indigo, bỏ vạch Mint trùng tín hiệu.

## Lịch sử kết quả V6 Stage C — mốc trước khi duyệt Gate 2

[Gallery ảnh runtime before/after từng màn](docs/design/v6/stage-c/index.html) · [Mở preview server](http://127.0.0.1:8766/docs/design/v6/stage-c/index.html) · [Báo cáo và danh sách file](docs/design/v6/stage-c/report.md) · [Kiểm tra phạm vi](.artifacts/ui-design-v6-stage-c/source-scope.json).

Đã triển khai Home Dashboard, Vocabulary Library, Flashcard và Shared Bottom Navigation theo B; typography của A và layer/shadow của C được kết hợp có trọng tâm. Home thay composition, Library có cover theo chủ đề, Flashcard có lớp giấy và ngữ cảnh rõ. Không áp Bento cho mọi màn hình. Color tokens, tên/logo, routes, API, backend và nghiệp vụ giữ nguyên.

Kết quả sau triển khai: **lint PASS; typecheck PASS; 28 unit test PASS; export Android/iOS/web PASS; 10 nhóm web regression PASS với 68 capture; 4 nhóm edge state PASS; 5 nhóm bổ sung PASS; Android 11/11 smoke PASS; font 150% PASS; audio/recording IPA 2 kiểm tra runtime PASS.** Có kiểm chứng resume phiên SRS thật, ARIA selected của navigation, scroll cuối, 120 collection/tên dài, headword/IPA/ví dụ dài và Reduce Motion. Logs/JSON tại [.artifacts/ui-design-v6-stage-c/](.artifacts/ui-design-v6-stage-c/).

Ảnh V5 và V6 được đối chiếu cùng viewport 320/390/430, dữ liệu QA tương đương. Home có thêm mockup B ở cột giữa và được gắn nhãn riêng; không gọi mockup là runtime. Cặp mặt sau tham chiếu dùng 390, V6 có thêm 320/430. Native Android có ảnh font 100%/150%; đã khôi phục 1.0 và mở Home. Toàn bộ thông tin tài khoản trong bằng chứng là QA local.

Native iOS chưa có môi trường runtime; export iOS không thay thế kiểm tra thiết bị. Chưa chứng nhận chất lượng nghe bằng tai hoặc screen reader toàn diện. Gemini/Chivox local chưa cấu hình; không tạo phản hồi hoặc điểm giả. Không có suite component test riêng; các component được kiểm tra qua runtime. Không ghi nhận regression được giới thiệu trong phạm vi đã kiểm tra.

**Tại mốc Stage C đã dừng ở Gate 2.** Sau đó Product Owner duyệt Gate 2 trong yêu cầu V6.1, đánh giá Stage C 8.9/10 và cho phép Stage D. Kết quả hiện hành xem báo cáo V6.1 ở đầu tài liệu. Không commit hoặc push.

## Kết quả triển khai V5 — 11/12/2026

### Thay đổi đã áp dụng

- Thêm bảy vector ELA thống nhất, ánh xạ đủ sáu topic thật bằng ID ổn định; SRS có graphic review riêng. Giữ robot AI, logo và tên English Learning App.
- Onboarding tách CTA ra footer; ở viewport 320 × 568, nút có lề ngang 20 và cách đáy 16. Illustration và nội dung thích ứng, không khóa chiều cao theo thiết bị.
- Home thu gọn metrics; Review thu gọn số đến hạn, graphic và các hàng thống kê. Dữ liệu, CTA, điều kiện bắt đầu/tiếp tục/ôn tự nguyện giữ nguyên.
- Library giảm graphic 68 → 60, chiều cao tối thiểu 128 → 104, khoảng cách chữ 8 → 4; tên dài tự xuống dòng. Filter có viền và nền selected rõ hơn.
- Flashcard thêm shadow nhẹ từ token có sẵn, giới hạn chiều rộng chữ; đồng bộ padding ngoài 20 cho thẻ thường, từ đã lưu và phiên SRS. Giữ animation flip hiện có; rating có press feedback, bookmark chuyển trạng thái sau phản hồi thật; audio có trạng thái phát/dừng.
- IPA tăng độ rõ divider, dùng nền pressed/selected thay cho giảm opacity; giữ toàn bộ dữ liệu Unicode, phân nhóm, ví dụ, nguồn audio và scoring.
- AI bỏ dòng unavailable trùng trong Free Talk; giữ một notice chung, phân biệt mở tình huống và mở lịch sử. Icon tình huống dùng stable ID. Đã đối chiếu logic: Free Talk giữ guard `configured`; Roleplay có thể xem tình huống/tạo phiên lưu trước khi gọi provider. Không thay đổi availability hoặc tạo phản hồi AI giả.
- Navigation giữ năm tab, nền icon và label active Indigo; bỏ vạch Mint dư thừa. Profile giữ layout đang tốt; xác minh lưu tên, mật khẩu, email dài và ảnh đại diện.

Toàn bộ `src/theme/tokens.ts` giữ nguyên byte so với thời điểm bắt đầu V5. SHA-256: `8c95865e6b655f9e8f92642f7a37322239ba3aa0e7690adfaf5afcd32ae4264b`. Không thêm dependency, sửa backend, API contract, model, thuật toán SRS, dữ liệu IPA hoặc hook nghiệp vụ. Không commit/push; giữ các thay đổi chưa commit có sẵn.

### Visual QA và ảnh đối chiếu

[Mở gallery before/after V5](.artifacts/ui-polish-v5/visual-review.html). Có **63 cặp capture cùng viewport**: 320 × 568, 390 × 844 và 430 × 932; 14 trạng thái chính trong gallery, bao gồm đầy đủ danh sách yêu cầu V5. Ảnh trước lấy từ app ngay trước khi sửa V5. Hai lượt dùng tài khoản QA riêng với cùng tiến trình học 15 từ để kiểm tra trạng thái có lịch ôn; không dùng số liệu tài khoản cá nhân.

| Màn hình / trạng thái | Before 390 | After 390 |
|---|---|---|
| Onboarding | [Ảnh](.artifacts/ui-polish-v5/before-run/after/welcome-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/welcome-390.png) |
| Home chưa có từ đến hạn | [Ảnh](.artifacts/ui-polish-v5/before-run/after/home-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/home-390.png) |
| Home có từ đến hạn | [Ảnh](.artifacts/ui-polish-v5/before-run/after/home-due-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/home-due-390.png) |
| SRS overview | [Ảnh](.artifacts/ui-polish-v5/before-run/after/review-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/review-390.png) |
| SRS chưa có từ | [Ảnh](.artifacts/ui-polish-v5/before-run/after/review-empty-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/review-empty-390.png) |
| Vocabulary — Tất cả | [Ảnh](.artifacts/ui-polish-v5/before-run/after/vocabulary-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/vocabulary-390.png) |
| Vocabulary — Chủ đề | [Ảnh](.artifacts/ui-polish-v5/before-run/after/vocabulary-topics-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/vocabulary-topics-390.png) |
| Flashcard trước | [Ảnh](.artifacts/ui-polish-v5/before-run/after/flashcard-front-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/flashcard-front-390.png) |
| Flashcard sau | [Ảnh](.artifacts/ui-polish-v5/before-run/after/flashcard-back-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/flashcard-back-390.png) |
| IPA nguyên âm | [Ảnh](.artifacts/ui-polish-v5/before-run/after/ipa-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/ipa-390.png) |
| IPA phụ âm | [Ảnh](.artifacts/ui-polish-v5/before-run/after/ipa-consonants-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/ipa-consonants-390.png) |
| IPA detail | [Ảnh](.artifacts/ui-polish-v5/before-run/after/ipa-detail-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/ipa-detail-390.png) |
| AI Conversation | [Ảnh](.artifacts/ui-polish-v5/before-run/after/ai-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/ai-390.png) |
| Profile | [Ảnh](.artifacts/ui-polish-v5/before-run/after/profile-390.png) | [Ảnh](.artifacts/ui-polish-v5/after/profile-390.png) |

Đã xem ảnh runtime và kiểm tra scroll cuối Home, library, bảng nguyên âm/phụ âm; chữ Anh/Việt/IPA; trạng thái selected, pressed, disabled, loading, empty, error và phục hồi lỗi. Android bổ sung ảnh cỡ chữ 100%/150%, safe area và system navigation; năm tab vẫn dùng được, rating chuyển hai cột khi cần.

Các stress case được ghi nhãn QA, chỉ intercept dữ liệu trong trình duyệt: 120 collection với tên dài; từ `internationalization`, IPA có trọng âm/độ dài và ví dụ nhiều dòng. Đã cuộn đến cuối bản dịch, trên cụm rating. Đây là kiểm tra bố cục có giới hạn, không phải chứng nhận hiệu năng cho danh sách vô hạn. Tài khoản QA email dài và upload avatar sử dụng API local thật.

### Regression QA V5

| Kiểm tra | Kết quả / bằng chứng |
|---|---|
| `npx expo lint` | PASS — [.artifacts/ui-polish-v5/lint.log](.artifacts/ui-polish-v5/lint.log) |
| `npx tsc --noEmit` | PASS — [typecheck.log](.artifacts/ui-polish-v5/typecheck.log) |
| Node unit tests hiện có + mapping graphics | 28/28 PASS — [unit-tests.log](.artifacts/ui-polish-v5/unit-tests.log) |
| Expo export Android, iOS, web, một worker | PASS — [export.log](.artifacts/ui-polish-v5/export.log); export không thay thế native iOS runtime |
| Web regression với animation bật | 10/10 nhóm PASS — [ui-results.json](.artifacts/ui-polish-v5/ui-results.json); auth, học 15 từ, quiz, lưu/ôn từ, IPA, AI, profile/password và phiên SRS thật với HTTP 200 |
| Web edge states với Reduce Motion | 4/4 nhóm PASS — [ui-states-results.json](.artifacts/ui-polish-v5/ui-states-results.json); email dài, loading/error/retry của flashcard/catalogue, summary lỗi phản ánh số liệu chưa biết |
| Kiểm tra bổ sung V5 | 5/5 nhóm PASS — [polish-results.json](.artifacts/ui-polish-v5/polish-results.json); A2, avatar JPEG lưu thật, lịch sử AI offline, 120 collection và thẻ dài |
| Android emulator API 35 | 11/11 bước PASS — [kết quả 1–4](.artifacts/v5-android-20261211-133428/results.json), [kết quả tổng hợp](.artifacts/v5-android-20261211-133428/polish-native-results.json) |
| Android font 150% | PASS — [native-polish-results.json](.artifacts/ui-polish-v5/native-polish-results.json); đã khôi phục font scale 1.0 |
| Android audio/ghi âm IPA | 2/2 kiểm tra runtime PASS — [native-audio-results.json](.artifacts/ui-polish-v5/native-audio-results.json); gọi phát audio mẫu không có lỗi, recorder vào trạng thái ghi và trở lại idle; giữ quality gate của emulator, không gửi scoring |

Không có suite component test độc lập trong dự án; các component được kiểm tra qua các luồng runtime nêu trên. Không ghi nhận regression trong phạm vi đã chạy. Chưa xác minh native iOS, thiết bị thật, chất lượng nghe bằng tai hoặc screen reader đầy đủ. Gemini/Chivox local chưa cấu hình nên không xác nhận hội thoại trực tuyến/scoring thành công và không tạo dữ liệu thay thế.

### Danh sách file thay đổi trong V5

- Tài liệu: `designsytem.md` — cập nhật quy tắc hiện hành, báo cáo V5, giữ lịch sử V4 và toàn văn V5 gốc.
- Assets: `assets/graphics/{study,city,work,chat,location,time,review}.svg`.
- Component: `src/components/{learning-graphic,press-surface,learning-ratings,bottom-navigation,ui}.tsx`; resolver mới `src/components/learning-motifs.ts`.
- Flashcard: `src/features/vocabulary/components/{study-flashcard,bookmark-word}.tsx`.
- Screen: `src/screens/{welcome,home,review,vocabulary,flashcard,review-session,saved-flashcards,ipa,ai}-screen.tsx`.
- QA: `scripts/test-learning-graphics.mjs`, mở rộng `scripts/test-ui-redesign.cjs`; helper và bằng chứng riêng tại `.artifacts/ui-polish-v5/`. Baseline source/assets trước V5 được giữ tại `baseline/`; metadata kiểm tra tại [final-checks.json](.artifacts/ui-polish-v5/final-checks.json).

### Chạy local

Frontend: `http://localhost:8081` hoặc `http://192.168.1.34:8081`; API local cổng 8080. Android dùng Expo Go với project hiện tại. Metro chạy chế độ CI, một worker để tránh lỗi Windows `EMFILE` đã gặp ở watch mode; sửa code cần khởi động lại Metro. Lệnh launcher: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1 -Mode Expo -LanIp 192.168.1.34` với `CI=1`, `EXPO_OFFLINE=1` trong môi trường hiện tại. Địa chỉ LAN cần cập nhật khi đổi Wi-Fi.

## Lịch sử triển khai V4

Sau khi áp dụng: chạy lint, typecheck, regression hiện có, kiểm tra contrast các cặp được dùng, runtime screenshots và export. Ghi kết quả thực tế và giới hạn tại đây khi hoàn tất; không lấy kết quả V2 làm kết quả V4.

Artifact riêng: `.artifacts/ui-redesign-v4/`. Ảnh before lấy từ runtime V2 cùng kích thước; số liệu tài khoản không dùng để so sánh thành tích học tập.

### Các phần đã triển khai

- Cập nhật một bảng token V4 trong `src/theme/tokens.ts`; các alias cũ trỏ vào bảng này.
- Thêm `LearningGraphic` cho letterform, âm vị và motif chủ đề; thêm `PressSurface` cho press feedback 160 ms với Reduce Motion.
- Home có featured Indigo gọn, CTA Mint, graphic học tập và module Vocabulary/IPA cân đối.
- Vocabulary có collection cover theo topic thật; tránh lặp title khi topic trùng title; bộ từ cá nhân dùng Mint.
- Flashcard trước White/sau Primary Surface; chữ Text Primary, audio/bookmark/progress Indigo; cụm rating semantic và guard nghiệp vụ giữ nguyên.
- Bottom Navigation có active Indigo, vùng icon Primary Surface và chỉ báo Mint đậm; giữ nguyên năm tab/route.
- IPA active Indigo, avatar Profile nền sáng; Review/Quiz bỏ khối Deep Indigo lớn. AI dùng Indigo Surface và Mint, hiển thị đúng trạng thái chưa khả dụng.
- Auth, hồ sơ và nội dung phụ dùng sentence case, neutral/white và màu chữ đủ tương phản.

### Kiểm tra V4

| Kiểm tra | Kết quả |
|---|---|
| `npx expo lint` | PASS |
| `npx tsc --noEmit` | PASS |
| Node regression và design tokens | PASS 26/26, không skip; giữ đúng bảng màu V4 và kiểm tra contrast |
| Expo export Android / iOS / web | PASS; JS/assets export, không phải native binary build |
| Runtime web | PASS 10 nhóm với animation bật; 51 ảnh ở 320/390/430 px; không có uncaught JavaScript error |
| UI edge states | PASS 4 nhóm: email dài, loading/error/back/retry của flashcard, catalogue lỗi/retry, summary lỗi không tạo số liệu giả |
| Runtime Android | PASS 11/11 ca trên Expo Go / AVD Medium_Phone API 35: đăng nhập, catalogue/search, flip, lưu/xem/bỏ lưu từ |
| Font hệ thống Android 150% | PASS trên Home, IPA/detail, Profile, Flashcard; năm tab thao tác được; rating chuyển hai hàng; đã khôi phục 100% |

Log: [lint](.artifacts/ui-redesign-v4/lint.log), [typecheck](.artifacts/ui-redesign-v4/typecheck.log), [unit tests](.artifacts/ui-redesign-v4/unit-tests.log), [export](.artifacts/ui-redesign-v4/export.log).

Kết quả UI: [10 nhóm web](.artifacts/ui-redesign-v4/ui-results.json), [4 nhóm trạng thái](.artifacts/ui-redesign-v4/ui-states-results.json). Các lỗi mạng trong nhóm edge states được mô phỏng bằng HTTP 503/chờ ở browser, sau đó gỡ interception và xác nhận retry dùng API thật. Không thêm dữ liệu/điểm giả vào app.

Android: [kết quả 11 ca](.artifacts/v4-android-20261211-110808/results.json), [log](.artifacts/ui-redesign-v4/native-smoke.log), [Home](.artifacts/v4-android-20261211-110808/AND-04-valid-login.png), [Library](.artifacts/v4-android-20261211-110808/AND-05-a1-catalogue.png), [Flashcard](.artifacts/v4-android-20261211-110808/AND-08-flip-card.png). Lượt helper đầu chưa vào đúng project và lượt đăng xuất tiếp theo nhận bounds bị đảo của nút ngoài vùng cuộn không được tính PASS. Helper cuối chờ project sẵn sàng và chỉ chọn phần tử có vùng hiển thị hợp lệ; không sửa app để phục vụ giả định của helper.

Font 150% dùng setting hệ thống thật trên AVD 1080×2400: [kết quả](.artifacts/ui-redesign-v4/native-polish-results.json), [Home](.artifacts/ui-redesign-v4/after/android-home-font150.png), [IPA](.artifacts/ui-redesign-v4/after/android-ipa-font150.png), [Detail](.artifacts/ui-redesign-v4/after/android-ipa-detail-font150.png), [Profile](.artifacts/ui-redesign-v4/after/android-profile-font150.png), [Flashcard](.artifacts/ui-redesign-v4/after/android-flashcard-font150.png). Nút Tools/bánh răng nổi trong ảnh native là developer overlay của Expo Go.

Đã xem lại ảnh runtime để tinh chỉnh: rút phần đầu Vocabulary cho 320 px, bỏ dòng topic trùng tên bộ từ, dùng motif chat/compass/clock theo chủ đề và kiểm tra mặt trước/sau flashcard sáng. Không kết luận đạt chất lượng thương mại chỉ từ build/export.

Môi trường Windows gặp `EMFILE` ở Metro watch mode trong lượt mở đầu. Đang chạy Metro với `CI=1`, một worker và heap giới hạn để kiểm tra/chạy app ổn định; watch/HMR bị tắt trong chế độ này. Không sửa dependencies hoặc Metro config để đổi hành vi ứng dụng.

### Ảnh trước / sau

Ảnh web dùng cùng viewport 390×844; có thêm ảnh 320×568 và 430×932 để kiểm tra màn nhỏ/lớn. Các ảnh V2 là bằng chứng trước thay đổi; không dùng số liệu của các tài khoản QA khác nhau để suy ra thành tích.

| Màn hình | Trước V2 | Sau V4 |
|---|---|---|
| Home | [Trước](.artifacts/ui-redesign-v4/before/home-390.png) | [Sau](.artifacts/ui-redesign-v4/after/home-390.png) |
| Vocabulary | [Trước](.artifacts/ui-redesign-v4/before/vocabulary-390.png) | [Sau](.artifacts/ui-redesign-v4/after/vocabulary-390.png) |
| Flashcard | [Trước](.artifacts/ui-redesign-v4/before/flashcard-front-390.png) | [Sau](.artifacts/ui-redesign-v4/after/flashcard-front-390.png) |
| Mặt sau thẻ | [Trước](.artifacts/ui-redesign-v4/before/flashcard-back-390.png) | [Sau](.artifacts/ui-redesign-v4/after/flashcard-back-390.png) |
| IPA | [Trước](.artifacts/ui-redesign-v4/before/ipa-390.png) | [Sau](.artifacts/ui-redesign-v4/after/ipa-390.png) |
| AI | [Trước](.artifacts/ui-redesign-v4/before/ai-390.png) | [Sau](.artifacts/ui-redesign-v4/after/ai-390.png) |
| Profile | [Trước](.artifacts/ui-redesign-v4/before/profile-390.png) | [Sau](.artifacts/ui-redesign-v4/after/profile-390.png) |

### File thay đổi trong V4

- Tài liệu: `designsytem.md` (file này, gồm nguyên văn V4 ở phụ lục).
- Theme: `src/theme/tokens.ts`.
- Shared: `src/components/learning-graphic.tsx`, `press-surface.tsx` (mới); `bottom-navigation.tsx`, `icon.tsx`, `learning-ratings.tsx`, `ui.tsx`.
- Presentation học tập: `src/features/vocabulary/components/study-flashcard.tsx`, `bookmark-word.tsx`, `vocabulary-sources.tsx`.
- Presentation tài khoản: `src/features/auth/components/password-recovery-screen.tsx`; `src/features/profile/components/change-password-form.tsx`, `success-dialog.tsx`.
- Các screen: `home-screen.tsx`, `vocabulary-screen.tsx`, `flashcard-screen.tsx`, `saved-flashcards-screen.tsx`, `my-vocabulary-screen.tsx`, `my-vocabulary-folder-screen.tsx`, `review-screen.tsx`, `quiz-screen.tsx`, `ipa-screen.tsx`, `ipa-lesson-screen.tsx`, `ai-screen.tsx`, `profile-screen.tsx`, `login-screen.tsx`, `change-password-screen.tsx`, `welcome-screen.tsx` trong `src/screens/`.
- QA: `scripts/test-design-tokens.mjs` khóa bảng màu và kiểm tra contrast; `scripts/test-ui-redesign.cjs` cho phép chạy với animation bật/tắt bằng `ELA_UI_REDUCED_MOTION`.

Các thay đổi môi trường/V1/V2 chưa commit từ các lượt trước được giữ nguyên. Snapshot trước V4 tại `.artifacts/ui-redesign-v4/baseline/src/`; không có thay đổi route, model, repository, hook nghiệp vụ hoặc service so với snapshot này.

### Giới hạn xác minh

Chưa kiểm thử trên iPhone hoặc thiết bị vật lý, chưa kiểm tra TalkBack/VoiceOver đầy đủ, chất lượng microphone/loa, Gemini/Chivox/OTP email trực tiếp. Bản export iOS không thay thế chạy native iOS. Không tạo nội dung hội thoại, điểm số hoặc progress giả để bù phần chưa xác minh. Tài nguyên trong `.artifacts` chỉ nằm trên máy local và được Git ignore.

### Mở ứng dụng

Bản V4 đang chạy tại <http://localhost:8081/login>; API health: <http://127.0.0.1:8080/api/v1/health>. Android Emulator dùng Expo Go qua ADB reverse tại `exp://127.0.0.1:8081`. Font hệ thống đã trở về 100%. Metro đang chạy với `CI=1` như ghi ở phần môi trường, không bật watch/HMR.

[Tổng hợp QA V4](.artifacts/ui-redesign-v4/final-checks.json). Đã bảo toàn tên/nhận diện và nghiệp vụ, không thêm/nâng dependency, không commit/push.

## Phụ lục — Nội dung V4 gốc do người dùng cung cấp


# ELA — FINAL ART DIRECTION & BRAND COLOR OVERRIDE V4

## 1. Yêu cầu cập nhật

Tiếp tục thực hiện toàn bộ yêu cầu trong prompt Expressive Editorial EdTech V3.

Tuy nhiên, cập nhật lại Color System để phù hợp với nhận diện thương hiệu Indigo & Mint đã được xác định trong Figma và báo cáo chính thức của nhóm.

Các yêu cầu về màu sắc trong prompt V4 này có mức độ ưu tiên cao hơn các bảng màu được đề xuất trong V1, V2 và V3.

Không thay đổi tên ứng dụng, logo, nghiệp vụ hoặc chức năng hiện tại.

Phong cách thiết kế chính thức:

*Expressive Editorial EdTech — Indigo & Mint Edition.*

## 2. Brand Identity Lock

Bắt buộc giữ nguyên các màu nhận diện gốc:

- Primary Indigo: #4F46E5
- Primary Light: #818CF8
- Primary Surface: #E8E7FF
- Accent Mint: #2DD4BF
- Accent Surface: #CCFBF1

Không thay đổi Primary Indigo thành #5141C9.

Không thay đổi Accent Mint thành một tông xanh khác làm mất nhận diện.

Không sử dụng Deep Indigo #211B48 làm màu chủ đạo trên toàn bộ giao diện.

Được phép tạo các sắc độ bổ sung từ bảng màu gốc để phục vụ thiết kế, nhưng phải duy trì nhận diện Indigo & Mint.

## 3. Final Design Tokens

### Brand

- primary: #4F46E5
- primaryLight: #818CF8
- primarySurface: #E8E7FF
- primaryPressed: #4338CA
- primaryStrong: #3730A3
- accent: #2DD4BF
- accentSurface: #CCFBF1
- accentStrong: #0F766E

### Neutral

- background: #F7F8FC
- surface: #FFFFFF
- surfaceSecondary: #F1F5F9
- textPrimary: #1E293B
- textSecondary: #64748B
- border: #E2E8F0

### Semantic

- success: #15803D
- successSurface: #DCFCE7
- warning: #B45309
- warningSurface: #FEF3C7
- error: #DC2626
- errorSurface: #FEE2E2
- info: #2563EB
- infoSurface: #DBEAFE

Tích hợp các token vào Design System hiện tại. Không tạo theme song song hoặc hardcode màu rải rác.

Kiểm tra độ tương phản của tất cả text, icons và interactive states. Không mặc định sử dụng chữ trắng trên nền Accent Mint hoặc Primary Light khi không đạt contrast.

## 4. Art Direction

Mục tiêu là tạo một ứng dụng học tiếng Anh hiện đại, trẻ trung, cao cấp, có sức sống nhưng không trẻ con.

Giữ lại các ưu điểm từ V2:

- Typography có hierarchy.
- Bố cục rõ ràng.
- Bảng IPA có phân nhóm.
- Flashcard tập trung vào nội dung.
- Navigation nhất quán.

Khắc phục các nhược điểm:

- Các khối Deep Indigo quá lớn.
- Giao diện quá nghiêm túc.
- Thiếu graphic identity.
- Lạm dụng uppercase labels.
- Danh sách từ vựng đơn điệu.
- Khoảng trắng thiếu chủ đích.
- Thiếu tính tương tác.

Không chỉ thay màu trên layout hiện tại.

Tiếp tục nâng cấp composition, graphic design, visual hierarchy, component quality và micro-interactions theo prompt V3.

## 5. Screen Art Direction

### Home

- Sử dụng Primary Indigo #4F46E5 cho featured learning area.
- Bổ sung graphic composition bằng letterforms, phonetic glyphs hoặc vector phù hợp với ngôn ngữ học tập.
- Kết hợp Accent Mint để tạo sự cân bằng thị giác.
- Featured area cần gọn, sinh động, có CTA rõ ràng.
- Các chỉ số học tập được trình bày trung thực.
- Vocabulary và IPA có visual identity riêng nhưng cân đối.
- Không tạo thêm tính năng hoặc số liệu giả.

### Vocabulary

- Ưu tiên White, Mint và Indigo.
- Thiết kế collection theo hướng learning library, không giống file manager.
- Sử dụng icon hoặc vector motif phù hợp với chủ đề thực tế.
- Không sử dụng một icon chung cho tất cả bộ từ.

### Flashcard

- Ưu tiên White hoặc Primary Surface.
- Từ vựng sử dụng typography lớn, màu Text Primary.
- Indigo dành cho audio controls, bookmark và progress.
- Không sử dụng Deep Indigo cho toàn bộ flashcard mặc định.
- Again, Hard, Good, Easy sử dụng semantic colors phù hợp.
- Giữ nguyên thuật toán và hành vi SRS.

### IPA

- Giữ cấu trúc phân nhóm tốt của phiên bản hiện tại.
- Ưu tiên bề mặt trắng, ký hiệu rõ ràng.
- Indigo dùng cho active state và interactive elements.
- Mint có thể dùng cho các trạng thái phù hợp với nghiệp vụ thực tế.
- Không thay đổi nội dung IPA, audio hoặc scoring.

### AI Conversation

- Kết hợp Indigo và Mint với illustration hiện có.
- Free Talk và Roleplay cần có bố cục hấp dẫn, nhất quán.
- Trạng thái chưa khả dụng phải được thể hiện trung thực.
- Không tạo CTA giả hoặc giả lập AI hoạt động.

### Profile, Authentication và Navigation

- Ưu tiên native mobile patterns.
- Dùng màu trắng và neutral làm nền.
- Primary Indigo dành cho hành động chính và active state.
- Không sử dụng hiệu ứng trang trí dư thừa.

## 6. Anti-AI Slop

Không sử dụng:

- Generic purple-blue gradients.
- Excessive glassmorphism.
- Random AI illustrations.
- Giant dark hero cards trên mọi màn hình.
- Excessive pastel cards.
- Decorative badges không cần thiết.
- Generic template layouts.
- Emoji thay cho functional icons.
- Fake statistics hoặc fake progress.
- Animation nặng gây mất tập trung.

Ưu tiên custom graphic language nhẹ, typography chất lượng cao, bố cục có chủ đích và sự nhất quán.

## 7. Implementation Gate

Thực hiện trước:

1. Cập nhật Design System với Final Color Tokens.
2. Nâng cấp Home Dashboard.
3. Nâng cấp Vocabulary.
4. Nâng cấp Flashcard.
5. Chuẩn hóa Bottom Navigation.

Chạy ứng dụng và cung cấp screenshot thật của từng màn hình.

Dừng tại bước duyệt art direction trước khi rollout toàn bộ frontend.

Sau khi Product Owner duyệt, áp dụng thống nhất cho các màn hình còn lại.

Không tự ý thay đổi tên ứng dụng, nhận diện thương hiệu, API contracts, business logic, SRS, IPA scoring hoặc backend.

Không tự ý commit hoặc push.

## 8. Acceptance Criteria

- Giao diện đẹp hơn rõ rệt so với V2.
- Giữ nguyên nhận diện Indigo & Mint theo báo cáo.
- Primary Indigo #4F46E5 được bảo toàn.
- Graphic language có bản sắc riêng.
- Giao diện sinh động nhưng không AI Slop.
- Không tạo thêm tính năng giả.
- Không thay đổi nghiệp vụ.
- Không có regression đã biết.
- Có screenshot before/after thực tế nếu môi trường hỗ trợ.
- Báo cáo trung thực kết quả kiểm thử và các giới hạn chưa xác minh.

Mục tiêu cuối cùng: ELA phải trông giống một sản phẩm được thiết kế chuyên nghiệp, có bản sắc riêng, đồng thời vẫn nhất quán với nhận diện thương hiệu đã được nhóm xác định trong Figma và báo cáo chính thức.


---

# ELA — FINAL PRODUCT POLISH V5

## 1. Objective

Ứng dụng đã hoàn thành nhiều vòng UI Redesign và hiện sử dụng phong cách Expressive Editorial EdTech — Indigo & Mint Edition.

Design System hiện tại đã tương đối tốt. Không tiếp tục thay đổi phong cách thiết kế hoặc xây dựng lại toàn bộ frontend.

Nhiệm vụ lần này là thực hiện Final Product Polish, nâng cao chất lượng thị giác, graphic identity, interaction design và hoàn thiện các chi tiết còn yếu trong screenshot được cung cấp.

Hướng đến chất lượng của một ứng dụng mobile EdTech thương mại, không AI Slop.

## 2. Brand & Design System Freeze

Giữ nguyên toàn bộ bảng màu gốc:

- Primary Indigo: #4F46E5
- Primary Light: #818CF8
- Primary Surface: #E8E7FF
- Accent Mint: #2DD4BF
- Accent Surface: #CCFBF1
- Background: #F7F8FC
- Surface: #FFFFFF
- Text Primary: #1E293B
- Text Secondary: #64748B
- Border: #E2E8F0

Giữ các semantic tokens hiện có nếu phù hợp với accessibility.

Không tạo Design System mới.

Không thay đổi tên dự án, tên ứng dụng, logo và nhận diện thương hiệu.

Không thay đổi backend, API contracts, authentication, business logic, SRS, IPA, pronunciation scoring hoặc AI Conversation availability.

## 3. Global Visual Polish

Rà soát toàn bộ mobile frontend:

- Chuẩn hóa screen padding, ưu tiên 20 dp/pt.
- Chuẩn hóa typography và line height.
- Cải thiện font rendering tiếng Việt, tiếng Anh và IPA.
- Chuẩn hóa icon size và stroke weight.
- Đồng bộ border radius giữa các component cùng loại.
- Loại bỏ spacing dư thừa.
- Cải thiện độ tương phản.
- Kiểm tra text wrapping.
- Kiểm tra trạng thái pressed, disabled, loading, empty và error.
- Kiểm tra safe area và bottom navigation.
- Kiểm tra keyboard behavior.
- Không sử dụng magic numbers để cố định layout theo một thiết bị.

Không thay đổi những màn hình đã tốt chỉ để tạo ra nhiều thay đổi trong code.

## 4. Custom Graphic Language

Xây dựng một hệ thống đồ họa vector nhỏ, có bản sắc riêng của ELA.

Ưu tiên tái sử dụng hoặc mở rộng graphic assets hiện tại.

Sử dụng các hình khối đơn giản, flat vector hoặc duotone SVG với bảng màu Indigo & Mint.

Tạo reusable graphic component hoặc một hệ thống assets thống nhất nếu phù hợp.

Yêu cầu:

- Học tập: sách, bút hoặc dụng cụ học tập.
- Thành phố và mua sắm: cửa hàng, túi mua sắm hoặc tòa nhà.
- Công việc và nghề nghiệp: cặp tài liệu hoặc biểu tượng nghề nghiệp.
- Giao tiếp và cảm xúc: speech bubbles.
- Vị trí và di chuyển: map hoặc location.
- Thời gian và tần suất: đồng hồ hoặc lịch.
- SRS: biểu tượng flashcard, review hoặc memory.
- IPA: phonetic glyph.
- AI Conversation: giữ robot hoặc speech illustration hiện tại.

Chỉ ánh xạ vào các chủ đề và module thực sự tồn tại.

Dùng stable topic identifier khi có thể, không phụ thuộc vào thứ tự danh sách. Có fallback graphic phù hợp cho chủ đề chưa được ánh xạ.

Không sử dụng emoji thay icon.

Không dùng hình ảnh AI ngẫu nhiên.

Không tạo mascot mới.

Không dùng cùng hình Aa cho mọi vocabulary collection.

Không sử dụng ký hiệu IPA làm graphic cho hoạt động SRS nếu điều đó gây nhầm lẫn.

Các graphic assets phải thống nhất về tỷ lệ, màu sắc, độ phức tạp và phong cách.

## 5. Screen-Specific Improvements

### 5.1 Onboarding

- Kiểm tra nguyên nhân nội dung và CTA sát mép màn hình trong screenshot.
- Bổ sung hoặc sửa screen padding nếu cần.
- Cân đối illustration, heading, description và primary button.
- Giữ nguyên tên English Learning App.
- Tái sử dụng illustration hiện tại nếu phù hợp.
- Không thêm slogan, onboarding steps hoặc chức năng mới.
- Bảo đảm bố cục đẹp trên thiết bị nhỏ và lớn.

### 5.2 Home Dashboard

- Giữ bố cục và nhận diện hiện tại.
- Tối ưu chiều cao featured learning card theo lượng nội dung.
- Thay graphic IPA trong SRS hero bằng graphic ôn tập phù hợp.
- Tạo bố cục hero cân đối giữa text và graphic.
- Kiểm tra contrast của CTA màu Mint.
- Thu gọn cụm learning statistics khi cần.
- Cân đối Vocabulary và IPA cards.
- Bảo đảm AI Conversation dễ tiếp cận và không bị bottom navigation che.
- Kiểm tra đầy đủ trường hợp có từ đến hạn và không có từ đến hạn.
- Không tạo số liệu giả.

### 5.3 SRS Review Overview

- Thu gọn vùng thống kê nếu đang quá lớn.
- Tổ chức số từ đến hạn, streak và CTA thành visual hierarchy rõ ràng.
- Giữ chính xác các số liệu Từ mới, Đang học và Đã thuộc.
- Cải thiện iconography.
- Xử lý trường hợp không có từ đến hạn.
- Không tự ý thay đổi thuật toán hoặc điều kiện ôn tập.

### 5.4 Vocabulary Library

Ưu tiên cao.

- Thay các graphic Aa lặp lại bằng graphic theo chủ đề.
- Tối ưu card height và content density.
- Cải thiện sự cân đối giữa graphic, level, title và navigation indicator.
- Chuẩn hóa search field.
- Cải thiện tab Tất cả và Chủ đề.
- Kiểm tra tên bộ từ dài, dữ liệu rỗng và danh sách lớn.
- Giữ nguyên các bộ từ và cấp độ thực tế.

### 5.5 Flashcard

Giữ lại bố cục tốt hiện tại.

- Tinh chỉnh card proportion trên nhiều kích thước màn hình.
- Tạo chiều sâu nhẹ bằng border, shadow hoặc layering có chủ đích.
- Kiểm tra cả mặt trước và mặt sau.
- Kiểm tra từ vựng dài và câu ví dụ nhiều dòng.
- Tối ưu bookmark và audio controls.
- Cải thiện flip animation nếu công nghệ hiện tại hỗ trợ.
- Tạo press feedback cho Again, Hard, Good, Easy.
- Không thay đổi thứ tự, ý nghĩa hoặc hành vi của các mức đánh giá SRS.
- Không thay đổi điều kiện được phép đánh giá thẻ.

### 5.6 IPA

Không redesign lại toàn bộ bảng IPA.

- Giữ nguyên phân nhóm và từ ví dụ.
- Kiểm tra toàn bộ ký hiệu Unicode IPA.
- Kiểm tra font hiển thị và dấu độ dài âm, dấu trọng âm.
- Không tự ý sửa dữ liệu phiên âm.
- Cải thiện pressed và selected states.
- Kiểm tra độ tương phản và đường phân cách giữa các ô.
- Bảo đảm hàng cuối có thể cuộn đến và tương tác đầy đủ.
- Kiểm tra màn hình chi tiết âm, phát audio và ghi âm.
- Giữ nguyên nguồn audio và scoring.

### 5.7 AI Conversation

- Giữ Indigo & Mint và illustration hiện tại.
- Cân đối Free Talk và Roleplay.
- Giảm thông báo unavailable bị lặp lại.
- Xác minh availability của từng chế độ từ logic thực tế.
- Phân biệt rõ hành động mở lịch sử và bắt đầu hội thoại.
- Không tạo cảm giác chức năng đang hoạt động khi thực tế chưa khả dụng.
- Không thêm CTA không có chức năng.

### 5.8 Profile

- Giữ native mobile layout.
- Chuẩn hóa editable, read-only và selection fields.
- Tinh chỉnh border và spacing.
- Kiểm tra email dài, tên dài và keyboard.
- Bảo đảm thao tác lưu, đổi mật khẩu và thay đổi ảnh vẫn hoạt động.

### 5.9 Bottom Navigation

- Giữ nguyên năm tab hiện tại.
- Giữ một hệ thống active state nhất quán.
- Loại bỏ active indicator dư thừa nếu icon background và label đã đủ rõ.
- Không sử dụng đồng thời quá nhiều tín hiệu màu cho cùng một trạng thái.
- Kiểm tra icon, label, touch target và safe area.
- Không để navigation che nội dung cuộn.

## 6. Interaction Polish

Bổ sung micro-interactions có chọn lọc:

- Button press feedback.
- Card press feedback.
- Flashcard flip.
- Bookmark transition.
- Audio playback state.
- Tab selection transition.
- SRS response feedback.

Animation nhẹ, nhanh và có mục đích.

Tôn trọng Reduce Motion.

Không thêm animation vô hạn, confetti không cần thiết hoặc hiệu ứng nặng.

Không thêm dependency nếu stack hiện tại đã đáp ứng.

## 7. Anti-AI Slop

Không sử dụng:

- Generic gradient.
- Glassmorphism quá mức.
- Neon glow.
- Random illustrations.
- Decorative badges.
- Excessive cards.
- Excessive uppercase labels.
- Giant hero cards trên mọi màn hình.
- Fake statistics.
- Fake progress.
- Fake waveform.
- Copy-paste illustration giữa các chủ đề.
- Generic template layouts.

Ưu tiên sự tinh tế, tính nhất quán và graphic identity thực sự.

## 8. Visual QA

Chụp before/after screenshots trong cùng điều kiện thiết bị.

Kiểm tra ít nhất:

- Onboarding.
- Home có từ đến hạn.
- Home không có từ đến hạn.
- SRS Overview.
- Vocabulary — Tất cả.
- Vocabulary — Chủ đề.
- Flashcard mặt trước.
- Flashcard mặt sau.
- IPA — Nguyên âm.
- IPA — Phụ âm.
- IPA detail.
- AI Conversation.
- Profile.

Kiểm tra các màn hình nhỏ và lớn nếu môi trường hỗ trợ.

Xác minh scroll đến cuối màn hình, font scaling, safe area và system navigation.

Ẩn thông tin tài khoản cá nhân trong ảnh nghiệm thu được chia sẻ công khai.

Không báo cáo Visual QA PASS nếu chỉ kiểm tra code mà chưa xác minh giao diện runtime.

## 9. Regression QA

Chạy các kiểm thử có sẵn:

- Typecheck.
- Lint.
- Unit tests.
- Component tests.
- Expo export hoặc build.
- Runtime smoke tests nếu khả dụng.

Kiểm tra hồi quy navigation, authentication, vocabulary, SRS, IPA, audio, AI Conversation và profile.

Không tự ý sửa backend.

Không ghi đè thay đổi chưa commit của thành viên khác.

Không tự ý commit hoặc push.

## 10. Definition of Done

Hoàn thành khi:

- Giữ nguyên nhận diện Indigo & Mint.
- Không đổi tên ứng dụng.
- Graphic assets có bản sắc riêng và nhất quán.
- Không còn các graphic Aa lặp lại không có chủ đích.
- Layout cân đối trên nhiều kích thước màn hình.
- Mọi trạng thái giao diện phản ánh dữ liệu thực tế.
- Các vấn đề từ screenshot được xử lý.
- Không làm mất chức năng.
- Không thay đổi nghiệp vụ.
- Không có regression đã biết.
- Cung cấp before/after screenshots, danh sách file thay đổi và kết quả kiểm thử.

Đây là giai đoạn hoàn thiện sản phẩm, không phải một vòng thay đổi phong cách mới.

Hãy trực tiếp triển khai các cải tiến có giá trị, kiểm tra kết quả thực tế và tránh refactor những phần không cần thiết.

---

## Phụ lục — V6 nguyên bản

# ELA — V6 Creative Design Breakthrough

**Master Prompt · Mobile UI/UX Redesign & Design System**

> Prompt độc lập dành cho Antigravity, Codex, Claude Code hoặc coding agent tương đương. Đây là phiên bản tổng hợp cuối cùng, thay thế các chỉ dẫn UI từ V1–V5 nếu có mâu thuẫn. Gửi kèm ảnh giao diện V5 hiện tại và cho Agent truy cập repository của dự án.

---

## 1. Role

Act as a Principal Mobile Product Designer, Creative Art Director, Interaction Designer and Senior React Native Engineer specializing in commercial EdTech products.

Your responsibility is not merely to produce functional and consistent UI. Your responsibility is to achieve outstanding visual design quality with a distinctive product identity, while preserving the existing application and its business behavior.

## 2. Context & objective

ELA (English Learning App) is an existing mobile English learning application built with React Native and Expo. The team already has working frontend screens, an established brand palette, a logo and existing learning flows.

The application has undergone five UI improvement iterations. V5 is cleaner and more consistent, but it still lacks a strong WOW factor:

- The composition is dominated by vertically stacked rectangular cards.
- The Home hero is largely a solid Indigo rectangle with text, a small graphic and a CTA.
- Illustrations are often enlarged icons instead of cohesive graphic compositions.
- The interface is visually flat and conservative.
- Vocabulary collections still feel like ordinary lists rather than a curated learning library.
- Flashcards have clear typography but resemble large empty white rectangles.
- The brand is recognizable through color, but not yet through a distinctive visual language.
- Some screens have excessive negative space or inconsistent content density.

Previous iterations concentrated too much on design tokens, spacing, border radius, reusable components and avoiding AI Slop. These changes improved consistency but did not create a sufficiently strong creative direction.

**This is a creative product design overhaul, not another superficial restyling pass.**

The desired result is a youthful, refined, approachable and memorable English learning product with the visual quality of a professionally designed commercial mobile application.

## 3. Scope and non-negotiable constraints

### Preserve

- Existing project name, application name (English Learning App / ELA), logo and brand identity.
- Existing features, learning modules, routes and navigation destinations.
- API contracts, authentication, user data and business logic.
- Vocabulary data, flashcard behavior and SRS algorithms, including Again, Hard, Good and Easy.
- IPA inventory, phonetic data, audio sources, recording behavior and pronunciation scoring.
- Actual AI Conversation availability, existing history and supported actions.
- Existing conditions for learning completion, unlocking, assessment and access.

### You may change

- Screen composition, layout, information hierarchy and visual presentation.
- Presentation components, shared UI components and design tokens within the mobile frontend.
- Typography, supporting colors, graphic assets, surface treatments, shadows and subtle gradients.
- Navigation presentation, buttons, input fields, cards, animation and interaction feedback.
- The arrangement of existing information, provided its meaning and functionality remain intact.

### Do not

- Modify backend, API contracts, database, business logic or unrelated repository modules.
- Introduce fake progress, achievements, statistics, learning data, AI responses or pronunciation scores.
- Enable functionality that is genuinely unavailable.
- Replace the project with a new app or rename its modules arbitrarily.
- Overwrite other team members' uncommitted changes.
- Add unnecessary dependencies or perform unrelated refactors.
- Commit or push without authorization.

Inspect the repository to identify the actual mobile frontend scope before making changes. Preserve existing coding conventions and reuse the existing theme where possible. Do not invent file paths or assume that every suggested screen exists.

## 4. Creative direction

**Expressive Premium EdTech — Indigo & Mint Edition**

Combine the following design principles:

- Premium native mobile design.
- Expressive editorial typography.
- Creative asymmetric composition.
- Custom, coherent vector illustration.
- Layered surfaces and selective visual depth.
- Intentional Bento layouts where appropriate.
- Delightful micro-interactions.
- Immersive, distraction-free learning experiences.

The product should feel playful without being childish, refined without being sterile, and distinctive without becoming cluttered.

Study the design principles of high-quality language learning and mobile products, but do not copy the layouts, logos, mascots or branding of Duolingo, ELSA Speak or other applications.

### Creative freedom

You are explicitly allowed to redesign the composition of screens, replace generic presentation components, create custom SVG illustrations, use asymmetry and overlapping graphical elements, and introduce subtle gradients, selective shadows and polished motion when justified.

Do not interpret anti-AI-slop requirements as a prohibition against creativity. Effects are acceptable when they serve a clear visual or interaction purpose. Do not make every screen use the same template.

## 5. Design System — Brand lock

The existing Figma and academic report identify the application as Indigo & Mint. Preserve this identity. The exact original primary and accent colors are locked.

### 5.1 Original palette (preserve)

| Token | HEX | Usage |
|---|---|---|
| `primary` | `#4F46E5` | Primary actions, brand identity, active tabs and progress |
| `primaryLight` | `#818CF8` | Supporting brand accents |
| `primarySurface` | `#E8E7FF` | Selected surfaces, light Lavender |
| `accent` | `#2DD4BF` | Mint brand accent |
| `accentSurface` | `#CCFBF1` | Light Mint surfaces |
| `background` | `#F7F8FC` | Default application canvas |
| `surface` | `#FFFFFF` | Cards, inputs and learning content |
| `textPrimary` | `#1E293B` | Primary text |
| `textSecondary` | `#64748B` | Supporting information |
| `border` | `#E2E8F0` | Borders and dividers |

### 5.2 Supporting tokens (suggested extension)

| Token | HEX | Usage |
|---|---|---|
| `primaryPressed` | `#4338CA` | Pressed primary action |
| `primaryStrong` | `#3730A3` | Strong Indigo emphasis |
| `accentStrong` | `#0F766E` | Dark Teal text or icons on light Mint |
| `surfaceSecondary` | `#F1F5F9` | Secondary neutral surface |
| `success` | `#15803D` | Successful action / appropriate learning feedback |
| `successSurface` | `#DCFCE7` | Light success background |
| `warning` | `#B45309` | Warning or appropriate learning feedback |
| `warningSurface` | `#FEF3C7` | Light warning background |
| `error` | `#DC2626` | Error or appropriate learning feedback |
| `errorSurface` | `#FEE2E2` | Light error background |
| `info` | `#2563EB` | Informational state |
| `infoSurface` | `#DBEAFE` | Light information background |

Additional supporting colors or derived shades are allowed when justified, but Indigo and Mint must remain recognizable. Do not replace `#4F46E5` or `#2DD4BF` with a different brand palette.

Color rules:

- Favor neutral surfaces for sustained learning activities.
- Use saturated Indigo selectively as a visual anchor, not as a giant hero on every screen.
- Use Mint to balance Indigo rather than to compete with the primary CTA.
- Preserve semantic colors for real functional states.
- Check contrast for the actual foreground/background pairs; do not assume every token pair passes accessibility requirements.
- Avoid white text on bright Mint or light Indigo unless verified to meet contrast requirements.
- Do not communicate correct, incorrect or disabled states using color alone.
- Keep tokens centralized; do not create a parallel theme or scatter hard-coded colors across screens.

### 5.3 Typography

Prefer the existing font if it is consistent and correctly renders Vietnamese, English and IPA. Be Vietnam Pro is a suggested alternative for general UI. Use an IPA-compatible font if necessary, after validating the existing font rendering.

| Role | Suggested size (logical units) | Weight | Suggested line height |
|---|---:|---:|---:|
| Display | 32–36 | 700 | 40–44 |
| Screen title | 26–30 | 700 | 34–38 |
| Section title | 20–24 | 600–700 | 28–32 |
| Component title | 16–18 | 600 | 22–26 |
| Body | 15–16 | 400 | 22–24 |
| Supporting text | 13–14 | 400–500 | 18–20 |
| Caption | 12–13 | 400–500 | 16–18 |
| Flashcard word | 38–48 | 600–700 | Adapt to word length |
| IPA grid | 26–32 | Font-dependent | Adapt to glyphs |
| IPA detail | 48–56 | Font-dependent | Adapt to glyphs |

Create a deliberate distinction between screen headings, learning content, supporting text and functional labels. Use expressive typography where appropriate, without making all headings oversized or all labels uppercase.

Check Vietnamese diacritics, IPA Unicode characters, length marks, stress marks, long English words and system font scaling. Do not silently change phonetic data.

### 5.4 Layout, spacing and shape

Use a 4-point spacing grid, with tokens `4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.

| Property | Suggested value |
|---|---|
| Screen horizontal padding | 16–20 |
| Section gap | 20–28 |
| Standard content padding | 16 |
| Featured surface padding | 20–24 |
| Standard card radius | 12–16 |
| Featured surface radius | 20–24 |
| Input radius | 12–14 |
| Button radius | 12–16 |
| Primary button height | 48–56, adaptable |
| Standard icon size | 22–24 |
| Touch target | At least 44 pt on iOS; aim for 48 dp on Android |

These are design targets, not hardcoded dimensions for every device. Support compact screens, long text, font scaling, keyboard, safe areas and scrolling.

Do not wrap every section in a card. Use visual rhythm, whitespace, alignment, typography and dividers to organize content. Use pill shapes selectively.

### 5.5 Surface and depth

Introduce depth through overlapping graphical elements, subtle shadows, layered surfaces and foreground/background contrast. Keep most learning surfaces clean. Reserve expressive treatments for high-impact screens and key interactions.

Use subtle gradients only when they strengthen the approved art direction. Avoid mechanically applying blur, gradients, glow or shadows everywhere.

### 5.6 Iconography and graphic language

Use one consistent functional icon family. Functional icons and decorative illustrations serve different purposes.

Create a cohesive educational graphic system using lightweight SVG or equivalent vector assets:

- Layered flashcards and review motifs for SRS.
- Letterforms and phonetic glyphs for language learning and IPA.
- Speech bubbles and the existing robot for AI Conversation.
- Topic-specific compositions for the actual vocabulary collections.

Suggested topic motifs (only when the topic exists):

| Topic | Graphic motif |
|---|---|
| Học tập | Books, pencil and learning materials |
| Thành phố và mua sắm | Shopfront, shopping bag and city forms |
| Công việc và nghề nghiệp | Briefcase, document and career forms |
| Giao tiếp và cảm xúc | Speech bubbles and expression motifs |
| Vị trí và di chuyển | Map, location and directional shapes |
| Thời gian và tần suất | Clock and calendar forms |

Illustrations must have an intentional composition, not merely a larger Lucide icon on a pastel square. Maintain a coherent style, geometry, stroke treatment and Indigo–Mint usage. Use stable topic identifiers with an appropriate fallback graphic.

Reuse existing assets when appropriate. No random stock images, inconsistent AI-generated illustrations, emoji as functional icons or unnecessary new mascots. Do not create a decorative waveform that users could mistake for real audio activity.

### 5.7 Motion and interaction

Suggested durations:

- Press feedback: 100–150 ms.
- Selection and component transition: 150–250 ms.
- Screen transition: 250–350 ms.
- Learning feedback: 200–400 ms, where appropriate.

Improve tactile feedback for buttons, cards, flashcard flips, bookmarks, audio controls, tab selection, SRS ratings and recording states where supported.

Animations must represent real interaction states. Respect reduced motion and accessibility preferences. Prefer existing dependencies.

### 5.8 Shared components and states

Audit and improve existing components rather than duplicating them. Standardize applicable buttons, icon buttons, inputs, section headers, tabs, navigation, cards, progress indicators, audio and recording controls, flashcards, vocabulary collections, IPA cells and system feedback.

Support relevant default, pressed, focused, selected, disabled, loading, empty, error and success states. Preserve handlers and business behavior. Use meaningful accessibility labels for icon-only controls.

## 6. Screen-specific art direction

Only apply these instructions to screens and features actually present in the project.

### 6.1 Home Dashboard — primary visual reference

Home must establish the product's identity. Redesign its composition instead of recoloring the current hero.

- Compact greeting and profile entry with clear typography.
- One expressive featured learning area integrating text, CTA and custom educational graphics.
- Use a layered flashcard/review composition for SRS, not an unrelated IPA glyph.
- The CTA must be clear and visually balanced. Consider white or another high-contrast surface instead of a large saturated Mint button if it creates competition.
- Display the actual SRS availability and due count. When no words are due, present the appropriate existing alternative action.
- Organize the existing learning statistics into a compact group. Do not fabricate progress or streaks.
- Use an intentional, asymmetric but balanced arrangement for Vocabulary and IPA, with distinctive visual identities.
- Keep AI Conversation accessible without content being obstructed by bottom navigation.
- Remove redundant slogans and excessive spacing.

For a reference viewport around 390 logical units wide, consider screen padding near 20, a compact header around 56, and a featured section around 160–190 where content allows. Adapt these dimensions for actual text, device size and accessibility settings. Avoid fixed heights that cause clipping.

### 6.2 Vocabulary Library — curated learning experience

- Redesign the collection experience to feel like a curated educational library rather than a file manager.
- Improve search, personal vocabulary entry, topic filters and the hierarchy of collection information.
- Integrate topic-specific illustrations into the composition, not merely as decorative leading icons.
- Avoid repeating the same Aa or book graphic for every topic.
- Balance collection size and information density. Handle long titles and lists gracefully.
- Keep actual vocabulary data, level labels, counts and existing actions. No fabricated lesson counts or categories.
- Verify All/Topics filters, searching, loading, empty and error states.

### 6.3 Flashcard & SRS — immersive study experience

- Make the English word and pronunciation the strongest visual focal point.
- Consider a subtle stacked-card treatment, refined edges and a light, high-contrast learning surface.
- Improve card proportions on different devices and the layout of both card faces.
- Improve audio and bookmark controls, progress indication, context sentence presentation and flip feedback.
- Preserve enough negative space for concentration. Do not fill it with decoration.
- Improve the visual quality and press feedback of Again, Hard, Good and Easy.
- Preserve SRS meaning, ordering, algorithms, rating eligibility and interaction behavior.
- Test long words, multiline examples, bookmarks, audio, both card faces and reduced motion.

### 6.4 SRS Review Overview

- Present the actual due count, streak, CTA and New/Learning/Mastered information with clear hierarchy.
- Keep the summary compact relative to its content.
- Handle zero due words and other empty states accurately.
- Do not change review scheduling, calculations or eligibility.

### 6.5 IPA Chart & Pronunciation Detail

- Preserve the improved grouping of monophthongs, diphthongs and consonants and their existing example words.
- Use professional phonetics-focused typography, clear cell separation and accessible interactive states.
- Keep the grid compact enough for learning without sacrificing readability or touch targets.
- Verify IPA glyphs, length marks, stress marks and Unicode rendering across platforms.
- Ensure the last row can be reached and interacted with when scrolling.
- For sound detail screens, prioritize the symbol, pronunciation guidance, example audio and recording controls that already exist.
- Do not change IPA data, audio sources, scoring or availability logic. Do not fabricate waveform, feedback or scores.

### 6.6 AI Conversation

- Create visually distinct but balanced Free Talk and Roleplay experiences.
- Use the existing robot illustration and coherent conversation graphics where appropriate.
- Distinguish starting a new conversation from browsing scenarios or viewing saved history according to actual capabilities.
- Clearly communicate unavailable states without duplicating notices.
- Do not imply the service is working when it is unavailable; do not create non-functional CTAs.
- Maintain actual navigation and supported actions.

### 6.7 Onboarding & Authentication

- Make onboarding a strong brand experience with a deliberate illustration/text/CTA composition.
- Preserve the existing English Learning App name, logo, supported sign-in methods and onboarding flow.
- Fix any content or CTA positioned too close to screen edges.
- Ensure appropriate screen padding, safe areas, keyboard handling, form validation and readability on small screens.
- Do not add fictitious steps or features.

### 6.8 Profile & Settings

- Use refined native settings patterns rather than forcing dramatic visuals.
- Organize avatar, personal details, account options and saving actions clearly.
- Distinguish editable, read-only and selection fields.
- Support long names, email addresses, keyboard and scrolling.
- Preserve avatar changes, profile updates, password changes and other real account functionality.

### 6.9 Bottom Navigation & App Shell

- Preserve the five existing tabs: Trang chủ, Từ vựng, IPA, AI chat and Cá nhân.
- Standardize icon size, stroke, labels, active treatment and interaction feedback.
- Use a distinctive but restrained selected state. Avoid multiple redundant indicators.
- Keep native safe-area behavior and ensure navigation does not cover scrollable content.
- Standardize screen headers and back buttons without changing navigation destinations.

## 7. Anti-AI-slop quality rules

Avoid:

- Generic purple-blue gradients as an automatic default.
- Excessive Glassmorphism, neon glow and meaningless visual effects.
- Generic SaaS dashboards copied into mobile.
- Uniform vertical stacks of cards on every screen, nested cards and excessive pills or badges.
- Enlarged functional icons masquerading as illustrations.
- Random images, inconsistent graphical styles and stock mascots.
- Unnecessary slogans, uppercase labels and decorative text.
- Fake statistics, achievements, progress, scoring, availability or audio visualization.
- Excessive animation or decoration that distracts from learning.

These rules do not prohibit thoughtful gradients, layering, asymmetry, motion or graphic experimentation. Evaluate each choice by its visual purpose, usability and consistency with the approved design.

## 8. Mandatory design-first workflow

**Do not immediately redesign the production frontend.** Previous iterations failed to deliver a strong visual result because implementation proceeded before a concrete visual target was approved.

### Stage A — Visual audit

1. Inspect the repository, `package.json`, actual route/screen inventory, existing theme, presentation components, assets and coding conventions.
2. Inspect Git status and protect other contributors' uncommitted changes.
3. Analyze current V5 screenshots for composition, visual hierarchy, contrast, typography, graphical identity, content density and interaction affordances.
4. Identify what to retain, what to redesign and any limitations of the current stack.
5. Record baseline tests/build status where supported without changing production UI.

### Stage B — Three visual concepts (current assignment)

Produce **three meaningfully different Home Dashboard concepts**, all preserving Indigo and Mint and using only existing learning features.

Suggested exploration directions:

- **Concept A — Expressive editorial:** strong typography, asymmetrical text/illustration composition and compact learning information.
- **Concept B — Illustrative Bento:** intentional modular layout, distinctive educational vector graphics and balanced module prominence.
- **Concept C — Layered premium:** refined surface layering, carefully controlled visual depth and a compact, native-mobile composition.

These are starting points. Concepts must genuinely differ in layout, composition, illustration treatment and visual rhythm, not merely color or radius.

For each concept, deliver:

- A concrete visual preview/mockup at the same reference mobile viewport, preferably around 390 logical units wide.
- A short rationale explaining visual hierarchy, illustration approach, brand usage and why the composition improves V5.
- A clear distinction between conceptual mockups and actual runtime screenshots.
- A summary of how existing data and actions map into the design.

Provide previews in a reviewable format available to the environment (for example Figma, static SVG/HTML or another visual mockup). A textual description alone is not sufficient. Do not present a mockup as an implemented feature. Label illustrative sample data clearly if actual data is unavailable; never add fabricated data to production.

**Approval Gate 1:** Stop after Stage A and Stage B. Present all three visual concepts to the Product Owner for selection. Do not modify production screens or proceed to Stage C until the design direction has been approved.

### Stage C — Reference implementation (only after approval)

Implement only the following reference screens/components first:

1. Home Dashboard.
2. Vocabulary Library.
3. Flashcard.
4. Shared Bottom Navigation.

Integrate the approved art direction into the existing Design System. Do not create an unnecessary parallel theme.

Run the app and capture real screenshots on the same viewport/device used for the V5 baseline, where possible. Compare the implementation with the approved mockup and V5. Refine discrepancies in layout, typography, illustration, spacing, density and hierarchy.

**Approval Gate 2:** Present the real before/after screenshots and test results. Obtain Product Owner approval before rolling out the design to the rest of the application.

### Stage D — Complete rollout (only after approval)

Apply the approved visual language to the remaining actual screens, including SRS overview, IPA chart/detail, AI Conversation, onboarding/authentication, profile and settings.

Use a composition appropriate to each learning task. Do not blindly copy the Home layout into every screen. Preserve good parts of V5 where redesign would not add value.

### Stage E — Visual and regression QA

Perform the checks in Section 9. If an existing `/code-review` command is available, use it after implementation and before final acceptance. Do not invent command availability.

## 9. Acceptance & quality assurance

### Visual QA

- Compare V5 and redesigned screens at the same viewport and comparable data state.
- Confirm the approved composition is actually implemented, not simply described in a report.
- Confirm Indigo and Mint identity is preserved.
- Check visual hierarchy, typography, graphic consistency, alignment, contrast and content density.
- Verify safe areas, scrolling to the last item, keyboard behavior, screen sizes, font scaling and text wrapping.
- Check touch targets and accessibility labels. Aim for WCAG AA contrast for applicable text and functional UI, including 4.5:1 for normal text and 3:1 for large text.
- Validate relevant pressed, selected, loading, empty, unavailable and error states.
- Check real audio and recording interaction states where supported.
- Verify Home with and without due words, Vocabulary All/Topics, both flashcard faces, IPA vowels/consonants/detail, AI Conversation availability and profile editing.
- Remove or mask personal account details from screenshots intended for public sharing.

### Regression QA

Run the available project checks:

- TypeScript typecheck.
- Lint.
- Unit and component tests.
- Expo export or build.
- Runtime smoke tests on emulator/simulator or real devices when available.

Check authentication, navigation, vocabulary, SRS, IPA, audio, recording, AI Conversation and profile against existing behavior. Do not change business rules to make tests pass.

Successful compilation is not evidence of visual quality. Do not claim PASS for checks not performed. If runtime screenshots or device tests cannot be obtained, explicitly report `VISUAL QA NOT VERIFIED` or the appropriate unverified status and the blocker.

### Definition of done

- The product name, logo, core Indigo–Mint colors and learning behavior are preserved.
- The approved reference design is implemented faithfully.
- Home demonstrates a recognizable graphic identity beyond color alone.
- The interface is not V5 with different colors or corner radii.
- Illustrations are coherent, meaningful compositions rather than merely enlarged icons.
- Screens have distinct compositions suitable for their tasks while using a consistent Design System.
- Learning surfaces remain legible and focused; decoration does not overpower content.
- Actual functionality, availability, data and learning feedback are represented honestly.
- There are no known introduced regressions; unresolved checks are reported.

## 10. Deliverables

### At the first approval gate

- Brief V5 visual audit.
- Three distinct Home visual concepts with previews and rationale.
- Recommended direction, with trade-offs.
- Proposed refinements to the existing Design System, if needed.
- Explicit confirmation that production UI has not been changed.

### After approved implementation and rollout

- Final Design System and key design decisions.
- Before/after runtime screenshots and comparison with approved references.
- List of redesigned screens, shared components and graphic assets.
- List of changed files and scope confirmation.
- Test, lint, typecheck, build and runtime verification results.
- Known limitations, blockers and unverified checks.
- Confirmation that name, branding, API contracts, business logic and learning behavior are preserved.

## Final instruction

Prioritize art direction over superficial consistency. Prioritize visual composition over the number of components changed. Prioritize the approved visual reference over generic design conventions.

The goal is not another clean student-project interface. The goal is a distinctive, refined, memorable mobile English learning product that retains the original ELA brand and every existing feature.

**Start with Stage A and Stage B only. Deliver three distinct Home visual concepts for approval before changing the production interface.**


<!-- V6.1 ORIGINAL PRODUCT OWNER SPEC -->

# ELA — V6.1 PREMIUM FINISHING & FULL APP ROLLOUT

## 1. PRODUCT OWNER APPROVAL

Tôi chính thức duyệt Approval Gate 2 của Master Prompt V6.

Qua đánh giá các screenshot before/after của Stage C:

- V5 baseline: 8.0/10.
- V6 Stage C: 8.9/10.
- V6.1 target: 9.2/10.
- V6.1 stretch goal: 9.5/10.

V6 đã có sự cải thiện rõ rệt về composition, graphic identity, illustration, visual hierarchy và chiều sâu thị giác.

Concept B — Bento, kết hợp Editorial Typography và Layered Surfaces, được phê duyệt làm Art Direction chính thức.

Tiếp tục Stage D và hoàn thiện V6.1 theo các yêu cầu dưới đây.

Không thay đổi concept một lần nữa.

## 2. ROLE

Act as a Principal Mobile Product Designer, Senior Art Director, Interaction Designer and Senior React Native Engineer.

Focus on premium product finishing, visual craftsmanship, interaction quality and consistency across the entire application.

Do not approach this task as another superficial UI redesign.

## 3. DESIGN DIRECTION FREEZE

Phong cách chính thức:

*Expressive Premium Bento EdTech — Indigo & Mint Edition.*

Giữ nguyên tên ứng dụng, logo, nhận diện thương hiệu và Design System V6.

### Brand tokens

- Primary Indigo: #4F46E5
- Primary Light: #818CF8
- Primary Surface: #E8E7FF
- Accent Mint: #2DD4BF
- Accent Surface: #CCFBF1
- Background: #F7F8FC
- Surface: #FFFFFF
- Text Primary: #1E293B
- Text Secondary: #64748B
- Border: #E2E8F0

Không thay đổi màu nhận diện chính.

Được phép sử dụng các sắc độ bổ trợ, subtle gradients, shadow, layering và animation khi có mục đích thiết kế rõ ràng.

Không tạo Design System song song.

## 4. NON-NEGOTIABLE CONSTRAINTS

Bảo toàn toàn bộ:

- Tên dự án và ứng dụng.
- Logo.
- Business logic.
- API contracts.
- Authentication.
- Navigation routes.
- User data.
- SRS algorithms.
- Flashcard behavior.
- IPA content.
- Audio sources.
- Pronunciation scoring.
- AI Conversation availability.
- Validation rules.

Không sửa backend.

Không thêm tính năng hoặc dữ liệu giả để phục vụ thiết kế.

Không ghi đè thay đổi chưa commit của thành viên khác.

Không tự ý commit hoặc push.

Đọc AGENTS.md, các project rules, Master Prompt V6 và Design System hiện có trước khi triển khai.

## 5. PHASE 1 — STAGE C FINISHING PASS

Tinh chỉnh các màn hình Stage C đã được duyệt trước khi rollout.

### 5.1 Home Dashboard

Giữ composition Bento bất đối xứng của V6.

Cải thiện:

- Cột learning statistics bên phải cần có hierarchy tinh tế hơn.
- Chuẩn hóa alignment giữa số liệu, nhãn và divider.
- Kiểm tra số liệu đến hạn ôn bị lặp giữa hero và stats; cải thiện cách trình bày nếu gây dư thừa, không làm mất thông tin nghiệp vụ.
- Xử lý trạng thái 0-0-0 tự nhiên, không làm nổi bật các số 0 quá mức.
- Tinh chỉnh tỷ lệ giữa illustration, nội dung và CTA trong featured card.
- Cải thiện cách bố trí khi tên người dùng dài.
- Kiểm tra trạng thái có từ đến hạn và không có từ đến hạn.
- Tránh hai CTA từ vựng gây cảm giác trùng lặp trong empty state.
- Nâng chất lượng visual composition của IPA và Vocabulary modules.
- Làm AI Conversation entry có nhận diện tốt hơn, nhưng không cạnh tranh với hành động học tập chính.

Không quay lại giant hero card của V5.

Không biến toàn bộ Home thành các card đối xứng.

### 5.2 Vocabulary Library

Giữ cấu trúc illustrated collection và Bento layout của V6.

Cải thiện:

- Search field cần tinh tế hơn, tránh viền quá đậm giống input mặc định.
- Chuẩn hóa default, focused, searching và clear states.
- Làm Bộ từ vựng của tôi nổi bật vừa đủ như một utility entry.
- Nâng chất lượng typography trên collection cards.
- Tinh chỉnh illustration placement và image-to-text ratio.
- Tối ưu tên chủ đề dài trên các card hai cột.
- Không cắt mất nội dung hoặc CTA.
- Kiểm tra danh sách dài, số lượng bộ từ chẵn/lẻ và dữ liệu rỗng.
- Không áp dụng featured layout dựa trên thứ tự ngẫu nhiên nếu gây thiếu ổn định khi dữ liệu thay đổi.
- Bảo đảm tất cả collection cards có thể cuộn đến và tương tác đầy đủ.

Giữ minh họa riêng cho từng chủ đề.

Không quay lại generic folder icons hoặc danh sách quản lý dữ liệu của V5.

### 5.3 Flashcard

Giữ layered card treatment của V6.

Tinh chỉnh:

- Độ nghiêng và độ lệch của các lớp thẻ phía sau.
- Shadow mềm và tinh tế.
- Typography của từ tiếng Anh và nghĩa tiếng Việt.
- Khoảng cách giữa từ, phiên âm và hướng dẫn lật thẻ.
- Cân bằng card height trên thiết bị nhỏ và lớn.
- Không để khoảng trắng quá lớn hoặc bố cục mất cân đối.
- Cải thiện phần Trong ngữ cảnh bằng typography, spacing và accent treatment có chủ đích.
- Kiểm tra câu ví dụ dài và bản dịch nhiều dòng.
- Kiểm tra bookmark, audio playback và trạng thái lật thẻ.
- Tinh chỉnh Again, Hard, Good và Easy để có press feedback tốt.

Không tự ý thay đổi thời điểm xuất hiện các nút đánh giá.

Không thay đổi cơ chế SRS.

Không thêm thời gian ôn tập dự đoán nếu dữ liệu thực tế không hỗ trợ.

### 5.4 Bottom Navigation

Giữ nguyên năm tab.

- Chuẩn hóa icon size, stroke weight và label.
- Tạo active state rõ ràng.
- Bổ sung selection transition tinh tế nếu phù hợp.
- Kiểm tra safe area trên Android và iOS.
- Không để navigation che nội dung.
- Không tăng chiều cao navigation một cách không cần thiết.
- Không tạo floating navigation chỉ vì mục đích trang trí.

## 6. PHASE 2 — STAGE D FULL APP ROLLOUT

Sau khi hoàn thiện Stage C finishing pass, tiếp tục rollout ngôn ngữ thiết kế V6 cho tất cả màn hình thực sự tồn tại trong source code.

Không giới hạn ở các screenshot Product Owner đã cung cấp.

### 6.1 Onboarding — High Priority

Onboarding phải tạo ấn tượng đầu tiên mạnh mẽ.

Định hướng:

- Expressive branded illustration.
- Strong typography.
- Intentional negative space.
- Clear primary action.
- Refined entrance animation.

Tái sử dụng hoặc cải tiến illustration hiện có để phù hợp với ngôn ngữ đồ họa V6.

Có thể kết hợp letterforms, flashcard motifs, speech bubbles và phonetic shapes.

Không tạo mascot mới nếu không cần thiết.

Giữ nguyên tên English Learning App.

Không thêm onboarding steps hoặc chức năng mới.

Không để heading, illustration hoặc button sát mép màn hình.

### 6.2 Authentication

Nâng cấp các màn hình đăng nhập, đăng ký và khôi phục tài khoản nếu tồn tại.

- Premium mobile form design.
- Consistent typography.
- Refined input fields.
- Clear validation feedback.
- Keyboard-aware layout.
- Loading và error states.
- Native interaction patterns.

Không lạm dụng illustration trên form.

Giữ nguyên toàn bộ authentication flow.

### 6.3 IPA Chart

Giữ cấu trúc phân nhóm IPA hiện tại.

Cải thiện:

- Header composition.
- Segmented control.
- Phonetic typography.
- Grid spacing.
- Cell dividers.
- Pressed và selected states.
- Visual distinction giữa các nhóm âm.

Bảng IPA phải có cảm giác của một công cụ học phát âm chuyên nghiệp.

Không biến mỗi ký hiệu thành một card trang trí.

Kiểm tra toàn bộ 44 âm và khả năng hiển thị Unicode IPA.

Không tự ý sửa dữ liệu phiên âm.

### 6.4 IPA Detail & Pronunciation Practice — High Priority

Đây phải là một signature learning experience của ELA.

Thiết kế theo hướng professional phonetics workspace.

Ưu tiên:

- Ký hiệu IPA lớn và chính xác.
- Từ ví dụ dễ đọc.
- Audio controls có chất lượng tương tác cao.
- Hướng dẫn phát âm rõ ràng nếu đã có nội dung.
- Recording button có trạng thái trực quan.
- Recording và playback feedback.
- Kết quả phát âm được tổ chức rõ ràng khi có dữ liệu thực tế.

Không thêm nhãn trang trí không cần thiết vào nút loa.

Không tạo fake waveform.

Không tạo điểm phát âm giả.

Không thay đổi nguồn audio hoặc scoring engine.

Nếu scoring chưa khả dụng, thiết kế unavailable state trung thực.

### 6.5 AI Conversation — High Priority

Nâng cấp Free Talk và Roleplay thành một conversational learning workspace.

Hai chế độ cần có composition và graphic identity riêng, nhưng thống nhất với Indigo & Mint.

- Cải thiện chất lượng illustration hiện tại.
- Tái sử dụng robot nếu phù hợp.
- Phân biệt Free Talk và Roleplay bằng visual treatment.
- Nâng cấp màn hình danh sách tình huống nếu tồn tại.
- Nâng cấp chat bubbles, message spacing, input composer và loading states nếu tồn tại.
- Cải thiện conversation history.
- Thiết kế feedback rõ ràng và dễ đọc nếu nghiệp vụ hỗ trợ.

Không giả lập AI đang hoạt động.

Phân biệt chính xác:

- Bắt đầu hội thoại mới.
- Xem tình huống.
- Xem lịch sử đã lưu.
- Dịch vụ chưa khả dụng.

Không tạo CTA không hoạt động.

### 6.6 SRS Review & Learning Results

Cải thiện tất cả màn hình SRS, review overview và learning results hiện có.

- Trình bày số liệu bằng hierarchy rõ ràng.
- Tạo feedback tích cực nhưng trung thực.
- Tối ưu empty state.
- Sử dụng graphic motifs liên quan đến flashcards và ghi nhớ.
- Không tạo streak, achievement, progress hoặc biểu đồ giả.

Không thay đổi cách tính điểm và điều kiện hoàn thành.

### 6.7 Personal Vocabulary & Saved Flashcards

Áp dụng cùng visual language với Vocabulary Library.

- Cải thiện collection management.
- Chuẩn hóa list, search và filter.
- Tinh chỉnh saved state.
- Xử lý empty và error states.
- Kiểm tra các thao tác thêm, sửa, xóa hiện có.

Giữ nguyên dữ liệu và hành vi nghiệp vụ.

### 6.8 Profile & Settings

Giữ phong cách Premium Native Mobile.

- Profile header tinh tế.
- Avatar có chất lượng hiển thị tốt.
- Form và settings rows nhất quán.
- Editable, read-only và selectable fields rõ ràng.
- Email dài và tên dài được xử lý phù hợp.
- Keyboard và scrolling hoạt động đúng.

Không ép Bento Grid hoặc thêm trang trí vào màn hình cài đặt.

### 6.9 Remaining Screens

Audit toàn bộ route inventory và screen components.

Tìm các màn hình còn sót lại đang sử dụng giao diện V5 hoặc cũ hơn.

Áp dụng Design System V6 có chọn lọc.

Không để ứng dụng tồn tại hai ngôn ngữ thiết kế khác nhau.

## 7. PHASE 3 — SIGNATURE GRAPHIC SYSTEM

Hoàn thiện custom illustration system đã được thiết lập ở Stage C.

Yêu cầu:

- Consistent geometry.
- Consistent stroke weight.
- Consistent palette.
- Consistent corner treatment.
- Consistent illustration complexity.
- Appropriate optical alignment.

Các graphic assets phải liên quan đến nội dung học tập.

Ưu tiên reusable vector assets.

Minh họa của Home, Vocabulary, SRS, IPA và Onboarding phải có cảm giác thuộc cùng một bộ nhận diện.

Không chỉ thay màu trên cùng một icon.

Không tải các hình ảnh ngẫu nhiên từ Internet.

Không lạm dụng hình minh họa để lấp đầy khoảng trắng.

Không sử dụng AI-generated assets thiếu nhất quán.

## 8. PHASE 4 — MICRO-INTERACTION FINISHING

Kiểm tra và hoàn thiện các interaction có giá trị:

- Button press and release.
- Module card feedback.
- Tab selection.
- Flashcard flip.
- Bookmark transition.
- Audio playback.
- Recording state.
- SRS rating.
- Loading transition.
- Modal và bottom sheet transition.

Đề xuất motion tokens:

- Press feedback: 100–150 ms.
- Selection transition: 150–220 ms.
- Component transition: 180–250 ms.
- Flashcard flip: 250–350 ms.
- Screen transition: 250–350 ms.

Điều chỉnh theo interaction thực tế.

Tôn trọng Reduce Motion.

Không dùng animation gây chậm thao tác học tập.

Không thêm dependency không cần thiết.

## 9. PHASE 5 — PREMIUM VISUAL QA

Visual QA phải dựa trên screenshot runtime thực tế, không chỉ source code hoặc mockup.

Kiểm tra:

- Composition.
- Visual hierarchy.
- Illustration quality.
- Typography.
- Optical alignment.
- Spacing.
- Contrast.
- Surface depth.
- Icon consistency.
- Graphic identity.
- Interaction states.
- Accessibility.
- Safe areas.
- Keyboard behavior.
- Scroll boundaries.
- Font scaling.
- Responsive layouts.

Kiểm tra các viewport đại diện, ví dụ:

- 320 logical units.
- 360 logical units.
- 390 logical units.
- 430 logical units.

Đây là kích thước tham chiếu, không phải yêu cầu hardcode layout.

Chú trọng runtime trên Android và iOS nếu môi trường cho phép.

Web preview không được xem là bằng chứng thay thế hoàn toàn cho native runtime.

So sánh screenshot trong cùng viewport, trạng thái dữ liệu và điều kiện hiển thị.

Kiểm tra các phần nội dung nằm dưới màn hình bằng cách cuộn đến cuối.

Không kết luận lỗi clipping chỉ vì nội dung nằm dưới fold; phải kiểm tra khả năng truy cập thực tế.

## 10. ANTI-AI SLOP REVIEW

Loại bỏ:

- Generic template layouts.
- Unnecessary gradient.
- Excessive glassmorphism.
- Excessive shadows.
- Random illustrations.
- Decorative badges.
- Card inside card.
- Excessive pill shapes.
- Fake statistics.
- Fake progress.
- Fake waveform.
- Redundant labels.
- Meaningless animations.
- Repetitive layouts.

Không biến Anti-AI Slop thành lý do hạn chế mọi sáng tạo.

Các hiệu ứng thị giác được chấp nhận khi có mục đích rõ ràng và không ảnh hưởng khả năng sử dụng.

## 11. PHASE 6 — REGRESSION & CODE REVIEW

So sánh với baseline Stage C và baseline V5 đã ghi nhận.

Thực hiện:

- Git diff review.
- Typecheck.
- Lint.
- Unit tests.
- Component tests.
- Web smoke tests.
- Native runtime smoke tests nếu khả dụng.
- Expo export hoặc build.

Kiểm tra các luồng:

- Authentication.
- Navigation.
- Vocabulary.
- Personal vocabulary.
- Flashcard.
- SRS.
- IPA.
- Audio playback.
- Recording.
- Pronunciation feedback.
- AI Conversation.
- Profile.

Không xóa test hoặc nới lỏng assertion chỉ để CI pass.

Chạy project code-review workflow nếu có.

Phân biệt lỗi mới, lỗi baseline và các kiểm thử chưa thể thực hiện.

Không báo cáo PASS khi chưa chạy.

## 12. VISUAL ACCEPTANCE RUBRIC

Tự đánh giá theo các tiêu chí:

| Criteria | Weight |
|---|---:|
| Composition and layout | 20% |
| Typography and hierarchy | 15% |
| Brand identity | 15% |
| Illustration quality | 15% |
| Visual depth and craftsmanship | 10% |
| Cross-screen consistency | 10% |
| Interaction and usability | 10% |
| Anti-AI-slop discipline | 5% |

Target: 9.2/10.

Stretch goal: 9.5/10.

Điểm tự đánh giá chỉ phục vụ refinement nội bộ, không thay thế Product Owner approval.

Không tự tuyên bố đạt mục tiêu nếu thiếu bằng chứng runtime.

## 13. FINAL DELIVERABLES

Cung cấp:

1. Tóm tắt Stage C finishing pass.
2. Danh sách toàn bộ màn hình Stage D đã nâng cấp.
3. Design System cuối cùng.
4. Before/after screenshot gallery.
5. Graphic asset inventory.
6. Các interaction đã hoàn thiện.
7. Danh sách file thay đổi.
8. Kết quả test, lint, typecheck và build.
9. Các vấn đề còn tồn tại.
10. Các phần chưa thể xác minh trên thiết bị thật.
11. Xác nhận bảo toàn nghiệp vụ và phạm vi frontend.

Che thông tin tài khoản cá nhân trong screenshot dùng để chia sẻ.

Không tự ý commit hoặc push.

## FINAL EXECUTION INSTRUCTION

Approval Gate 2 has been granted.

Proceed with V6.1 finishing pass, Stage D full application rollout, visual QA and regression QA.

Do not restart the design exploration process.

Do not revert to V5 layouts.

Do not introduce another design concept.

Preserve the successful V6 visual direction and elevate its craftsmanship across the entire application.

The goal is not simply a clean interface. The goal is a refined, memorable, distinctive and commercially credible English learning product.

Stop at final Product Owner acceptance after providing complete visual and technical evidence.


<!-- V6.1 TARGETED ORIGINAL PRODUCT OWNER SPEC -->

# ELA — V6.1 FINAL ACCEPTANCE & TARGETED PREMIUM POLISH

## 1. Product Owner Review

Product Owner đã đánh giá toàn bộ screenshot V6.1.

- V5 baseline: 8.0/10.
- V6 Stage C: 8.9/10.
- V6.1 toàn ứng dụng: 8.4/10.
- Mục tiêu cuối: 9.2/10.

Stage C vẫn đạt chất lượng tốt. Tuy nhiên, một số màn hình Stage D chưa đạt chất lượng thị giác tương đương.

Chưa cấp Final Product Acceptance.

Đây là nhiệm vụ targeted design improvement và bug fixing, không phải full application redesign.

## 2. Design Freeze

Giữ nguyên:

- Tên ứng dụng ELA / English Learning App.
- Logo.
- Expressive Premium Bento EdTech.
- Design System V6.
- Primary Indigo #4F46E5.
- Accent Mint #2DD4BF.
- Toàn bộ bảng màu nhận diện hiện có.
- Custom illustration system.
- Business logic, API contracts, routes và dữ liệu.

Không thay đổi backend, authentication, SRS algorithms, IPA content, audio sources, pronunciation scoring hoặc AI availability.

Không redesign lại Home, Vocabulary và Flashcard nếu không có vấn đề cụ thể.

## 3. Priority 0 — Runtime Defects

### BUG-01: Unexpected text node

Screenshot AI Conversation xuất hiện lỗi:

```text
Unexpected text node: . A text no...
```

Tái hiện lỗi và kiểm tra stack trace.

Rà soát:

- Raw text bên trong View.
- Dấu câu hoặc whitespace được render sai.
- Conditional rendering trả về string hoặc number.
- Shared components.
- Conversation history rendering.
- React Native Web rendering.

Xác định nguyên nhân thực tế trước khi sửa.

Không sử dụng LogBox, suppression hoặc try/catch để che giấu lỗi.

Bổ sung regression test phù hợp.

### BUG-02: Double focus outline

Screenshot Vocabulary Search xuất hiện viền đen bên trong và viền tím bên ngoài.

Kiểm tra TextInput trên web và native.

Chuẩn hóa focus indicator.

Không loại bỏ toàn bộ keyboard focus indication.

### BUG-03: Keyboard and chat scrolling

Kiểm tra chat screen khi keyboard mở, đóng, gửi tin nhắn và khi dịch vụ lỗi.

Kiểm tra thông báo bị cắt, message visibility, composer positioning và safe area.

Xử lý đúng trạng thái pending, failed, sent và unavailable theo logic hiện có.

Không tự ý gửi lại hoặc tạo duplicate messages.

### BUG-04: Bottom navigation and scroll boundaries

Kiểm tra khả năng cuộn đến nội dung cuối trên:

- Home.
- Vocabulary.
- IPA vowels.
- IPA consonants.
- Profile.
- Personal vocabulary.

Không kết luận PASS chỉ bằng screenshot ở vị trí đầu danh sách.

## 4. Priority 1 — Signature Pronunciation Experience

IPA Detail và Pronunciation Practice đang là hai màn hình có chất lượng thị giác thấp nhất so với kỳ vọng.

Thiết kế lại presentation layer theo hướng Professional Pronunciation Studio.

### IPA Detail

- Tạo focal point mạnh cho ký hiệu IPA.
- Bố trí loại âm và âm mục tiêu hợp lý.
- Trình bày hướng dẫn phát âm rõ ràng.
- Cải thiện example rows, audio controls và practice actions.
- Sử dụng graphic treatment đồng bộ với ELA.
- Không tự tạo nội dung ngữ âm hoặc minh họa khẩu hình thiếu căn cứ.

### Pronunciation Practice

- Thiết kế lại composition để tránh phần lớn màn hình trở thành khoảng trống không có chủ đích.
- Làm nổi bật từ đang luyện và âm mục tiêu.
- Tối ưu vị trí nghe mẫu và ghi âm.
- Nút ghi âm phải có cảm giác tương tác cao cấp.
- Thiết kế các trạng thái idle, recording, processing, error, unavailable và result theo khả năng thực tế.
- Chỉ hiển thị duration hoặc audio visualization khi có dữ liệu thật.
- Không fake waveform.
- Không fake pronunciation scores.
- Không thay đổi scoring engine.
- Không thay đổi điều kiện hoàn thành bài học.

Đây phải là một signature experience của ELA, có chất lượng thị giác tương đương Flashcard.

## 5. Priority 2 — Quiz Result

Thiết kế lại màn hình kết quả Quiz.

- Sử dụng visual hierarchy rõ ràng.
- Có thể sử dụng progress ring dựa trên điểm số thực tế.
- Hiển thị số câu đúng, sai nếu xác định được chính xác từ dữ liệu hiện có.
- Feedback tích cực, trung thực.
- Hạn chế sử dụng từ FAIL như headline lớn.
- Giữ trạng thái Chưa đạt hoặc Đạt rõ ràng.
- Primary CTA phù hợp với nghiệp vụ.

Không thay đổi pass threshold, số lượt thử, scoring hoặc điều kiện mở lượt thi tiếp theo.

Kiểm tra cả PASS và FAIL states.

## 6. Priority 3 — AI Conversation

Giữ lại Free Talk và Roleplay hiện tại, nhưng cải thiện chat experience.

- Refine message bubbles.
- Improve message typography and spacing.
- Refine chat composer.
- Improve failed-message feedback.
- Improve service-unavailable state.
- Keep history accessible.
- Clarify available and unavailable actions.
- Improve keyboard behavior.

Không giả lập AI responses.

Không mở khóa tính năng đang unavailable.

Không sửa backend để phục vụ UI.

## 7. Priority 4 — Empty State System

Tạo hoặc chuẩn hóa reusable EmptyState component.

Áp dụng có chọn lọc cho:

- Vocabulary search — no results.
- Saved vocabulary — empty.
- Conversation history — empty.
- SRS — no due words.
- Các danh sách rỗng thực sự tồn tại.

Sử dụng graphic motifs từ illustration system hiện tại.

Mỗi Empty State cần:

- Tiêu đề rõ ràng.
- Mô tả ngắn.
- Illustration nhẹ nếu phù hợp.
- Recovery action thực sự hoạt động nếu nghiệp vụ hỗ trợ.

Phân biệt empty, loading, error và unavailable.

Không tạo dữ liệu giả.

## 8. Priority 5 — Secondary Screen Polish

Tinh chỉnh nhẹ:

- Onboarding composition.
- Authentication form spacing.
- Input border consistency.
- Google và Apple sign-in icon assets.
- Saved vocabulary layouts.
- Profile.
- Change password.

Không ép Bento Grid vào form hoặc settings screen.

Không thêm trang trí chỉ để lấp khoảng trống.

## 9. Protected Screens

Home, Vocabulary Library, Flashcard và Bottom Navigation đã được duyệt về Art Direction.

Chỉ thay đổi khi cần:

- Sửa lỗi.
- Cải thiện responsiveness.
- Tối ưu text wrapping.
- Cải thiện accessibility.
- Xử lý regression.
- Sửa những điểm thiếu nhất quán cụ thể.

Không phá bỏ composition và illustration system V6 đã đạt được.

## 10. Execution Workflow

Bước 1: Đọc AGENTS.md, project rules, Design System và Git status.

Bước 2: Tái hiện và xử lý các lỗi runtime.

Bước 3: Tạo visual reference cho ba nhóm màn hình:

- IPA Detail và Pronunciation Practice.
- Quiz Result.
- AI Chat và Empty States.

Bước 4: Triển khai các reference designs trong presentation layer.

Bước 5: Chạy visual QA và regression QA.

Bước 6: Cung cấp before/after screenshots, kết quả test và danh sách file thay đổi.

Không đổi concept.

Không rollout một Design System mới.

Không tự ý commit hoặc push.

## 11. Final Acceptance Criteria

- Không còn Unexpected text node trong các luồng kiểm thử liên quan.
- Không còn focus outline bị lặp.
- Không có nội dung hoặc nút thao tác bị che khi cuộn.
- Chat composer xử lý keyboard đúng.
- IPA Practice có chất lượng thiết kế tương đương các màn hình học tập chính.
- Quiz Result được trình bày chuyên nghiệp.
- Empty States rõ ràng và có chủ đích.
- Indigo & Mint được bảo toàn.
- Không AI Slop.
- Không tạo tính năng, điểm số hoặc dữ liệu giả.
- Không phát sinh regression đã biết.
- Không thay đổi nghiệp vụ.

Chạy lint, typecheck, unit tests, component tests, build/export và runtime smoke tests theo khả năng môi trường.

Phân biệt rõ Android native, iOS native và web verification.

Không báo cáo PASS cho kiểm thử chưa thực hiện.

Chạy /code-review nếu workflow này đã được cấu hình.

Dừng tại Final Product Owner Acceptance.

Mục tiêu cuối cùng là nâng chất lượng toàn bộ ứng dụng lên mức tương xứng với Home, Vocabulary và Flashcard hiện tại, thay vì tiếp tục redesign những màn hình đã tốt.

