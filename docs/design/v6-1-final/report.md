# ELA V6.1 — Targeted Premium Polish & Service Integration

Ngày 11/12/2026. PO đánh giá V6 Stage C 8.9/10 và V6.1 toàn ứng dụng **8.4/10**, chưa cấp Final Product Acceptance. Lượt này sửa lỗi và nâng các vùng được chỉ định, giữ nguyên **Expressive Premium Bento EdTech — Indigo & Mint Edition**. Không tự tuyên bố đạt 9.2 hoặc tự nghiệm thu.

[Gallery runtime](index.html) · [Mở gallery local](http://127.0.0.1:8766/docs/design/v6-1-final/index.html) · [Ba nhóm visual references](references.html) · [Design System](../../../designsytem.md) · [Cấu hình dịch vụ](../../LOCAL_SERVICES.md).

## Runtime defects

| Vấn đề | Nguyên nhân và thay đổi | Bằng chứng |
|---|---|---|
| BUG-01 Unexpected text node | Khi có outgoing message, `vm.error && <AppText>` trả chuỗi rỗng khi `vm.error === ''`; React Native Web phát console error từ `View`. Dùng ternary trả `null`; shared input label/error cũng trả `null` rõ ràng. | [Baseline + stack trace](../../../.artifacts/ui-targeted-v61/baseline-defects.json), [baseline runtime](../../../.artifacts/ui-targeted-v61/targeted-before.json), [regression sau sửa](../../../.artifacts/ui-targeted-v61/targeted-results.json) |
| BUG-02 Double focus outline | Baseline có outline đen `auto 1px` của input bên trong border Indigo. Chỉ trên web, bỏ inner outline; giữ outer border Indigo khi focus. Native không nhận rule web. | Baseline inner outline `1px`; after `0px`, outer `rgb(79,70,229)`; ảnh focus ở bốn width |
| BUG-03 Chat scrolling/keyboard | Đưa error + retry tới composer, giữ nội dung failed message; chỉ theo cuối khi đang ở cuối hoặc tự gửi. Layout đổi không kéo người đang xem lịch sử xuống. Giữ keyboard-overlap logic, request ID và manual retry hiện hữu. | Web pending/failed/retry/sent, lịch sử 5 lượt và resize; [Android lỗi thật/retry thật](../../../.artifacts/ui-targeted-v61/native-chat-results.json) |
| BUG-04 Scroll boundaries | Kiểm tra phần tử cuối của Home, Library, IPA vowels/consonants, Profile và Personal Vocabulary nằm trên navigation sau khi cuộn. | Sáu ảnh `*-bottom-390.png` và assertions trong [targeted-results.json](../../../.artifacts/ui-targeted-v61/targeted-results.json) |

Bộ QA trước chỉ theo dõi `pageerror`, nên đã bỏ sót lỗi text node phát qua `console.error`. Test mới bắt cả console error liên quan và luồng pending/failed/retry; không dùng LogBox suppression hoặc bỏ assertion. Baseline có đúng lỗi và toast cản thao tác; bản sau không còn lỗi đó trong các luồng đã chạy.

## Presentation đã hoàn thiện

**IPA Detail/Practice:** Phonetic Folio dùng glyph từ catalogue, White/Indigo/Mint, paper depth nhẹ. Guidance mở và example rows có thứ bậc; nút nghe/practice có vùng chạm rõ. Practice có word paper, âm mục tiêu, recording well và mic/stop/loading state thật. Bổ sung lại guidance hiện hữu vào practice, không tạo nội dung ngữ âm hoặc khẩu hình. Result dùng cùng word treatment và giữ mọi guard của engine. Không thêm waveform, duration hoặc score giả.

**Quiz Result:** thay headline FAIL bằng “Chưa đạt”; giữ “Đạt yêu cầu” rõ ràng. Số đúng/tổng, tỷ lệ và số chưa đúng lấy/tính trực tiếp từ kết quả backend. Progress bar theo số đúng thực tế, scene phù hợp học/ôn. CTA, threshold và điều kiện mở lần tiếp theo không đổi. Kiểm thử cả **5/5 PASS và 0/5 FAIL** qua quiz thật.

**Chat/Empty States:** bubble 16/24, khoảng cách và composer ổn định, error gần thao tác retry. EmptyState dùng scene có sẵn, title/description/recovery action thật; áp dụng có chọn lọc cho library search, personal/folder/saved flashcards, SRS chưa có thẻ và history rỗng. Không trộn loading/error/unavailable thành empty.

**Secondary polish:** cân bằng tên onboarding ở chiều rộng chữ hẹp/font lớn; change-password gap 20; input focus thống nhất. Thay chữ G và icon quả táo bằng asset chính thức Google/Apple local. Các nút social vẫn dùng DemoNotice hiện hữu; không bổ sung hoặc giả lập OAuth.

Visual references có ba nhóm: IPA Detail/Practice, Quiz Result, Chat/Empty States. Đây là mockup định hướng, được gắn nhãn riêng; chỉ screenshot app runtime được dùng làm bằng chứng nghiệm thu. Home, Flashcard và Bottom Navigation không bị redesign.

## OTP, Chivox và Gemini đã cấu hình

Yêu cầu tích hợp API là phần bổ sung trực tiếp của người dùng. Đã dùng provider/backend hiện hữu, không sửa backend source, contracts hoặc scoring. `scripts/start-local.ps1` nạp thêm SMTP settings và tiếp tục nạp Gemini/Chivox từ Windows DPAPI. Có secure-prompt script để cập nhật cấu hình sau này. Không ghi giá trị khóa/email cá nhân vào source, Markdown, ảnh hoặc log.

| Dịch vụ/luồng | Kết quả thực tế | Bằng chứng |
|---|---|---|
| Gemini authentication/model | HTTP 200, model đang dùng khả dụng | [service-probes.json](../../../.artifacts/ui-targeted-v61/service-probes.json) |
| Gemini text/feedback/report | 5 lượt thật và final report qua backend; UI cũng đi qua 5 lượt và report thật | [live-service-results.json](../../../.artifacts/ui-targeted-v61/live-service-results.json), [targeted-results.json](../../../.artifacts/ui-targeted-v61/targeted-results.json) |
| Gemini audio | HTTP 200, transcript/reply thật và 1 valid turn | [voice-results.json](../../../.artifacts/ui-targeted-v61/voice-results.json); input là câu tiếng Anh tổng hợp từ Windows cho QA, không phải chứng nhận giọng người thật/microphone |
| Chivox | Initialize HTTP 200; backend assessment HTTP 200, `CHIVOX/REFERENCE` | Probe và live-service results; input là audio tham chiếu bundled được ghi nhãn QA, không tính là người dùng hoàn thành bài |
| Gmail SMTP/TLS | Authentication 235 | [service-probes.json](../../../.artifacts/ui-targeted-v61/service-probes.json) |
| OTP delivery/verify/reset/login | Email gửi thật tới QA alias của hộp thư được cung cấp; verify 200, reset 204, login bằng mật khẩu QA mới 200 | [otp-delivery-results.json](../../../.artifacts/ui-targeted-v61/otp-delivery-results.json) |

Tài khoản chính và mật khẩu chính của người dùng không bị thay đổi. Chỉ tài khoản QA alias local được reset. Helper IMAP ban đầu hết thời gian polling nên `live-service-results.json` giữ trạng thái FAIL cho bước đọc thư ban đầu; kiểm tra đọc thư và verify/reset/login tiếp theo đã PASS, ghi riêng trong `otp-delivery-results.json`, không sửa ngược log lịch sử. Một số lượt Gemini trước trả 502; lượt xác minh cuối đã thành công. UI vẫn hiển thị lỗi thật và cho retry bằng tay, không tự gửi lại.

Chivox giữ đúng dev/availability guards có sẵn. Không đưa khóa vào `EXPO_PUBLIC_*`, không thêm API/frontend bypass hoặc sửa engine. Cấu hình được giữ trên tài khoản Windows hiện tại, không phải deployment cloud/production.

## Visual QA và regression

| Kiểm tra của lượt này | Kết quả |
|---|---|
| Lint | PASS — [lint.log](../../../.artifacts/ui-targeted-v61/lint.log) |
| Typecheck | PASS — [typecheck.log](../../../.artifacts/ui-targeted-v61/typecheck.log) |
| Frontend unit suite | **30/30 PASS** — [unit.log](../../../.artifacts/ui-targeted-v61/unit.log) |
| Backend Maven suite | **129 PASS, 33 skipped**, 0 failure/error — [backend-tests.log](../../../.artifacts/ui-targeted-v61/backend-tests.log); các live/conditional test chưa chạy trong Maven không được tính PASS |
| Expo export Android/iOS/web | PASS trên source cuối — [export-final.log](../../../.artifacts/ui-targeted-v61/export-final.log) |
| Full web regression | **10/10 nhóm PASS** — [ui-results.json](../../../.artifacts/ui-targeted-v61/main/ui-results.json); auth, nav, 15 từ/quiz, saved, IPA, AI modes, profile/password, SRS reveal/rating/resume |
| Targeted web/component runtime | **5/5 nhóm PASS** — [targeted-results.json](../../../.artifacts/ui-targeted-v61/targeted-results.json); focus, six scroll boundaries, empty recovery, IPA Studio, pass/fail quiz, failed/retry/request ID, 5 real turns/history/report; 0 page error và 0 Unexpected text node |
| Edge states/Reduce Motion | **4/4 nhóm PASS** — [ui-states-results.json](../../../.artifacts/ui-targeted-v61/ui-states-results.json) |
| Stress/round trips | **5/5 nhóm PASS** — [polish-results.json](../../../.artifacts/ui-targeted-v61/polish-results.json); A2, avatar JPEG save, unavailable health fixture, 120 collections và từ/IPA/ví dụ dài |
| 44 IPA glyphs/detail | PASS — [glyph-results.json](../../../.artifacts/ui-targeted-v61/glyph-results.json); cả 20 vowels + 24 consonants, visible ink bounds trong 320 |
| Android API 35 smoke | **11/11 PASS** — [results.json](../../../.artifacts/targeted-android-20261211-221456/results.json) |
| Android font 150% | PASS, khôi phục 1.0 — [native-polish-results.json](../../../.artifacts/ui-targeted-v61/native-polish-results.json) |
| Android IPA audio/recording | **2/2 PASS** — [native-audio-results.json](../../../.artifacts/ui-targeted-v61/native-audio-results.json); nghe mẫu không báo playback error, recorder start/stop và quality gate thật |
| Android chat/keyboard/offline/retry | **2/2 PASS** — [native-chat-results.json](../../../.artifacts/ui-targeted-v61/native-chat-results.json); ngắt backend do phiên này sở hữu sau web tests, error thực tế trên composer, khôi phục backend và retry Gemini thật tạo đúng 1 lượt |
| Gallery/assets/local links | PASS ở bốn width — [gallery-checks.json](../../../.artifacts/ui-targeted-v61/gallery-checks.json) |
| Secret boundary | PASS, 1.100 file được quét, không chứa bốn cấu hình nhạy cảm — [secret-boundary.json](../../../.artifacts/ui-targeted-v61/secret-boundary.json) |

Không có suite component-test độc lập trong project; các component được kiểm tra qua runtime interactions và unit logic hiện có. Unavailable/error fixture chỉ intercept trong browser QA; không tạo successful AI response. Những test cũ bám copy empty state được cập nhật sang heading và recovery action thực tế mới; không bỏ hoặc nới assertion để che regression.

Gallery có **23 trạng thái web / 68 cặp ảnh cùng viewport**, **8 cặp Android**, cùng 6 trạng thái bổ sung chỉ After. Chọn 320/360/390/430 để xem cùng kích thước; các state chỉ có 390 được ghi rõ. Đã xem ảnh runtime IPA, recording, Quiz, focus, chat failure/keyboard và Empty States. Native quay ở cùng emulator, font scale tương ứng. Giờ hệ thống/tên QA có thể khác. Không có thông tin tài khoản cá nhân, khóa hoặc OTP trong ảnh.

## Phạm vi và file thay đổi

[Source scope](../../../.artifacts/ui-targeted-v61/source-scope.json) · [Diff so với snapshot V6.1](../../../.artifacts/ui-targeted-v61/frontend-review.diff).

**197 file được bảo vệ không thay đổi**, gồm backend/database, routes/layouts, hooks/models/repositories/view-model, package/config và token/theme. `home-screen.tsx`, `flashcard-screen.tsx`, `bottom-navigation.tsx` và toàn bộ `tokens.ts` giữ nguyên byte. Vocabulary chỉ nhận fix focus từ shared input và EmptyState/recovery cho no-results; collection composition không bị sửa. Giữ toàn bộ thay đổi chưa commit có trước lượt này.

- Components mới: `src/components/phonetic-folio.tsx`, `empty-state.tsx`.
- Components sửa: `src/components/ui.tsx`, `src/features/profile/components/change-password-form.tsx`.
- Screens: `ai-screen.tsx`, `ipa-lesson-screen.tsx`, `quiz-screen.tsx`, `review-screen.tsx`, `vocabulary-screen.tsx`, `my-vocabulary-screen.tsx`, `my-vocabulary-folder-screen.tsx`, `saved-flashcards-screen.tsx`, `login-screen.tsx`, `welcome-screen.tsx`.
- Brand assets: `assets/brands/google-g.png`, `apple-signin.png`. Nguồn: [Google branding](https://developers.google.com/identity/branding-guidelines), [Apple logo button](https://developer.apple.com/documentation/signinwithapplerestapi/get-a-sign-in-with-apple-button-that-contains-just-the-apple-logo.). Không thay logo ELA hoặc custom scene system.
- Local integration: `scripts/start-local.ps1`, `scripts/set-local-service.ps1`; bí mật DPAPI nằm ngoài source và được Git ignore.
- QA/documentation: `scripts/test-ui-targeted.cjs`, expectation EmptyState trong `scripts/test-ui-redesign.cjs`, `designsytem.md`, `docs/LOCAL_SERVICES.md`, `docs/design/v6-1-final/`. Helpers/logs/captures ở `.artifacts/ui-targeted-v61/`.

Không tìm thấy `/code-review` workflow được cấu hình trong project. Đã review diff thủ công, kiểm tra hash phạm vi và `git diff --check`. Không commit/push.

## Giới hạn và nghiệm thu

Chưa có native iOS runtime hoặc thiết bị vật lý; export iOS không thay smoke iOS. Chưa đánh giá đầy đủ screen reader, chất lượng nghe bằng tai, độ chính xác chấm giọng người thật hoặc SLA/provider quota dài hạn. Gemini audio dùng input tổng hợp QA; Android mic dùng emulator với quality gate thật. Không dùng chúng để chứng nhận giọng người học hoặc thay đổi completion/scoring.

Backend và Metro đã được chạy lại, native Android ở Home, font scale 1.0; cấu hình dịch vụ vẫn được giữ để người dùng sử dụng. Các lỗi mạng/quota/provider vẫn là error/unavailable thật. **Dừng tại Final Product Owner Acceptance; chưa tự cấp nghiệm thu hoặc điểm 9.2.**
