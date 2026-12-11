# ELA V6.1 — Premium Finishing & Full App Rollout

Ngày 11/12/2026. Gate 2 đã được Product Owner duyệt trong brief V6.1; V6 Stage C được PO đánh giá 8.9/10. Đã triển khai finishing và Stage D theo **Expressive Premium Bento EdTech — Indigo & Mint Edition**. Đang chờ **nghiệm thu cuối**, không mở lại lựa chọn concept.

[Gallery runtime](index.html) · [Mở gallery local](http://127.0.0.1:8766/docs/design/v6-1/index.html) · [Design System](../../../designsytem.md) · [Mốc V5 → V6 Stage C](../v6/stage-c/index.html).

## Stage C finishing

Home giữ composition bất đối xứng, giảm nhấn số 0 và due metric khi hero đã có số đến hạn. Khi chưa có lịch ôn, bỏ utility Vocabulary trùng CTA chính và cho IPA một hàng ngang rõ ràng. Tên dài tự wrap, không mất metrics hoặc dữ liệu SRS.

Library có search nhẹ, focus Indigo, clear target 48 và collection typography tinh chỉnh. Featured collection chọn bằng topic/id ổn định thay vì chẵn/lẻ hay thứ tự ngẫu nhiên; không sort/mutate dữ liệu. Danh sách 120 collection và tên dài vẫn cuộn tới cuối.

Flashcard có lớp sau nghiêng 1.25°/−0.75°, shadow mềm, từ dài dùng 38/48, nghĩa dài giảm về 24, ví dụ 17/26. Chiều cao tối thiểu thích ứng màn hình/font scale; các bản dịch nhiều dòng vẫn đến được phía trên ratings. Navigation giữ năm tab, safe area và chiều cao hiện có; active state và ARIA web được bảo toàn.

## Route inventory và Stage D

Đã audit **22 screen route và hai layout**, không thêm hoặc đổi route. 20 route được đi qua ở web runtime; OTP/reset được cập nhật qua component chung nhưng giữ guard và chưa thể mở flow thành công khi SMTP trả 503. Bảng dưới phân biệt coverage source và runtime.

| Route | Rollout | Bằng chứng runtime |
|---|---|---|
| `/` | Composition onboarding với illustration gốc, folio/Mint/letterform; entrance một lần | Web 320/360/390/430 |
| `/login` | Form native, hierarchy và press feedback | Web bốn width; Android validation/login |
| `/register` | Cùng AuthScreen, input/level/validation | Web đăng ký thật |
| `/forgot-password` | Form recovery, validation/error/loading | Web bốn width; backend 503 thực tế |
| `/verify-reset-otp` | Component recovery chung được đồng bộ | Source review; guard giữ nguyên, chưa có OTP thật |
| `/reset-password` | Component recovery và shared controls | Source review; chưa có reset token hợp lệ |
| `/home` | Stage C finishing | Web zero/due/resume/error/tên dài; Android 100%/150% |
| `/vocabulary` | Stable illustrated collections/search | Web bốn width, A1/A2/120 items/empty; Android |
| `/flashcard` | Layered card và context refinement | Web hai mặt/bốn width và audio controls; Android flip/bookmark/font lớn |
| `/my-vocabulary` | Scenes theo topic, summary/list/empty | Web bốn width; Android saved list |
| `/my-vocabulary/[groupId]` | Library scene, word typography và divider | Web folder/search/saved navigation |
| `/saved-flashcards` | Shared Bento flashcard | Web; Android review và unbookmark |
| `/quiz` | Prompt workspace, intro scene, semantic feedback và kết quả thật | Web quiz năm câu, feedback bốn width và result |
| `/review` | Review scene, hierarchy số liệu và các hàng mở | Web empty/due/bốn width |
| `/review-session` | Shared layered card/ratings, completion scene | Web reveal gate/rating/resume; completion/waiting thật bốn width |
| `/ipa` | Phonetics workspace, segmented control và grid/divider | Web tất cả 44 âm; Android 100%/150% |
| `/ipa-detail` | Glyph lớn, guidance mở, example typography/audio controls | Web 44 detail/guidance; Android audio/font lớn |
| `/ipa-practice` | Workspace và mic/loading/recording state thật | Web controls; Android recorder start/stop |
| `/ipa-result` | Word/result/panel/control treatment chung cho các engine | Web invalid/unavailable bốn width; không tạo điểm |
| `/ai` | Free Talk/Roleplay scenes, scenario list, bubbles/composer/history | Web modes/scenarios/chat/history/lỗi; Android keyboard/send thật |
| `/profile` | Native settings, read-only email well, focus/press rows | Web lưu tên/avatar JPEG/level/password; Android 100%/150% |
| `/change-password` | Form spacing và controls đồng bộ | Web thay mật khẩu thật, đăng nhập lại bằng mật khẩu mới |

Các view nội bộ AI voice, feedback và report được đồng bộ qua styles/components dùng chung và source review; chưa chứng nhận generated feedback/report/voice khi provider chưa cấu hình. Các nhánh result IPA giữ nguyên mọi predicate reliability/provider/word binding. Không dựng dữ liệu để mở những nhánh này.

## Graphic assets và interaction

| Asset/component | Sử dụng |
|---|---|
| `assets/graphics/bento/study.svg` | Home học từ, Education, Quiz |
| `review.svg` | Home SRS, review overview và completion |
| `library.svg` | Vocabulary utility, personal library/folder |
| `time.svg`, `location.svg`, `chat.svg` | Ba chủ đề A1 và Roleplay |
| `work.svg`, `city.svg` | Chủ đề A2 và tình huống tương ứng |
| **`food.svg` mới** | Composition menu/cốc cho Ordering Food |
| `WelcomeComposition` mới | Kết hợp illustration người học gốc với folio, Mint arc và speech shape |
| Robot/logo/functional icons hiện có | Giữ nhận diện và nghĩa của controls |

Chín SVG cùng palette và nét 2.5; geometry giấy, mép gấp và đường cong có cấu trúc. Không ảnh Internet, mascot mới, gradient/glassmorphism, fake waveform, fake progress hoặc badge trang trí. Ký hiệu IPA là nội dung công cụ; scene trang trí ẩn khỏi accessibility tree.

Shared button/module/rating press 140 ms; entrance/component 200 ms, bookmark fade 200 ms sau saved state thật, flip 280 ms. Navigation active rõ, không thêm floating bar. Audio hiển thị loading/playing/stop thật, mic hiển thị preparing/recording/idle thật; modal dùng Reduce Motion hiện có. Không thêm dependency.

Đã sửa lỗi presentation baseline ở AI: toolbar trước đây ẩn khi focus rồi hiện khi blur, làm nút Gửi dịch chuyển giữa thao tác pointer down/up. Toolbar mới giữ chiều cao. Web test không cần workaround baseline; Android có kiểm chứng nút trên bàn phím và một lần bấm đi tới lỗi provider thật. Không đổi handler, availability hoặc API.

## Kết quả QA sau rollout

Tất cả đường dẫn dưới đây là bằng chứng của lượt V6.1, không tái dùng PASS lịch sử làm kết quả mới.

| Kiểm tra | Kết quả |
|---|---|
| `npx expo lint` | PASS — [lint.log](../../../.artifacts/ui-premium-v61/lint.log) |
| `npx tsc --noEmit` | PASS — [typecheck.log](../../../.artifacts/ui-premium-v61/typecheck.log) |
| `git diff --check` | PASS, exit 0; Git chỉ nhắc chuẩn hóa LF/CRLF trên một số file |
| Unit suite | **30/30 PASS** — [unit.log](../../../.artifacts/ui-premium-v61/unit.log); gồm hai test stable featured selection mới |
| Expo export Android/iOS/web, một worker | PASS — [export.log](../../../.artifacts/ui-premium-v61/export.log) |
| Web regression, motion bật | **10/10 nhóm PASS**, 88 capture được suite ghi nhận và ảnh scroll cuối bổ sung — [ui-results.json](../../../.artifacts/ui-premium-v61/ui-results.json) |
| Edge states, Reduce Motion | **4/4 nhóm PASS** — [ui-states-results.json](../../../.artifacts/ui-premium-v61/ui-states-results.json) |
| Stress/round trips | **5/5 nhóm PASS** — [polish-results.json](../../../.artifacts/ui-premium-v61/polish-results.json); A2, avatar thật, history offline, 120 collections, từ/IPA/ví dụ dài |
| V6.1 component/flow runtime | **6/6 nhóm PASS**, 29 capture — [premium-results.json](../../../.artifacts/ui-premium-v61/extra/premium-results.json); clear search, 44 glyph/detail/guidance, recovery validation/503, tên dài, chat/history/503, invalid result |
| SRS result states thật | **2/2 PASS** — [review-results.json](../../../.artifacts/ui-premium-v61/review-results.json); một thẻ EASY hoàn tất, một thẻ AGAIN chờ; mỗi state bốn width |
| Android API 35 smoke | **11/11 PASS** — [results.json](../../../.artifacts/v61-android-20261211-173744/results.json) |
| Android font 150% | PASS — [native-polish-results.json](../../../.artifacts/ui-premium-v61/native-polish-results.json); Home, IPA/detail, Profile, Flashcard; khôi phục 1.0 |
| Android audio/recording | **2/2 PASS** — [native-audio-results.json](../../../.artifacts/ui-premium-v61/native-audio-results.json); playback không báo runtime error, recorder start/stop và quality gate thật |
| Android AI keyboard/composer | PASS — [native-conversation-results.json](../../../.artifacts/ui-premium-v61/native-conversation-results.json); stored session, keyboard, send và unavailable error thật |
| Gallery và các liên kết | PASS ở bốn width; **273 asset references** hợp lệ — [gallery-checks.json](../../../.artifacts/ui-premium-v61/gallery-checks.json) |

Không có suite component test độc lập trong project. Các component được kiểm tra qua unit logic thích hợp và runtime interactions: button/segmented control, reveal/rating, bookmark, search, input composer, dialogs và audio/mic. Không xóa test hoặc nới assertion. Lượt helper 44 glyph đầu gặp locator trùng giữa glyph hero và phiên âm ví dụ; đã chọn đúng glyph đầu trong detail, giữ nguyên kiểm tra đủ 44 âm. Đây là lỗi locator QA, không phải lỗi nội dung IPA.

Gallery có **38 cặp trạng thái web**, **119 cặp ảnh cùng viewport** ở 320/360/390/430, cùng các cặp Android 100%/150% và audio. Các trạng thái chỉ chụp 390 được ghi rõ và không giả thành viewport khác. SRS completion/waiting và Android AI bổ sung được gắn nhãn chỉ After. Mốc V5 vẫn liên kết riêng; không gọi mockup concept là runtime. Ảnh sử dụng tài khoản `example.test` riêng và asset QA, không có thông tin tài khoản cá nhân.

## Review phạm vi và file thay đổi

[Source scope](../../../.artifacts/ui-premium-v61/source-scope.json) · [Diff so với snapshot V6 Stage C](../../../.artifacts/ui-premium-v61/frontend-review.diff).

Đã đối chiếu snapshot trước sửa, review diff và các predicate/handler. **208 file được bảo vệ không đổi**, gồm backend/database, routes/layouts, hook/view-model/model/repository và package/config. Toàn bộ object `colors` giữ nguyên. Không thay tên/logo, auth, user data, SRS, IPA data/audio/scoring hoặc availability. Fixture chỉ tạo tài khoản QA local và dùng API thật; payload stress/error được intercept trong browser QA, không vào source production. Không tìm thấy command/code-review workflow riêng trong project; đã review diff thủ công.

File production chỉnh trong lượt V6.1:

- `src/theme/tokens.ts`.
- `src/components/{ui,learning-ratings,learning-scene}.tsx`, `learning-motifs.ts`.
- Mới: `src/components/entrance.tsx`, `welcome-composition.tsx`.
- `src/features/auth/components/password-recovery-screen.tsx`.
- `src/features/vocabulary/components/study-flashcard.tsx`; mới `presentation/collection-layout.ts`.
- `src/screens/{home,vocabulary,welcome,login,ipa,ipa-lesson,ai,review,review-session,my-vocabulary,my-vocabulary-folder,quiz,profile,change-password}-screen.tsx`.
- Mới: `assets/graphics/bento/food.svg`.

Saved Flashcards và Bottom Navigation nhận finishing qua shared card/token/control; file screen/nav không cần sửa thêm trong lượt này. Các thay đổi Git có trước lượt V6.1 vẫn được giữ nguyên. Documentation/QA: `designsytem.md`, `docs/design/v6-1/{index.html,evidence.json,report.md}`, `scripts/test-ui-redesign.cjs`, `scripts/test-ui-premium.cjs`, `scripts/test-collection-layout.mjs`; helper/log/screenshot bổ sung ở `.artifacts/ui-premium-v61/`.

## Visual rubric nội bộ và giới hạn nghiệm thu

| Tiêu chí | Weight | Điểm nội bộ | Cơ sở runtime |
|---|---:|---:|---|
| Composition/layout | 20% | 9.2 | Home due/empty/resume, Library, onboarding; reflow 320 và font lớn |
| Typography/hierarchy | 15% | 9.2 | Long names/words/examples, IPA fallback, native font 150% |
| Brand identity | 15% | 9.4 | Object màu giữ nguyên, logo/robot/learner giữ lại, motif Indigo/Mint xuyên màn |
| Illustration quality | 15% | 9.2 | Topic scenes, Roleplay food, onboarding folio; đúng nội dung học |
| Depth/craftsmanship | 10% | 9.1 | Flashcard layering/shadow nhẹ; không shadow/glass toàn ứng dụng |
| Cross-screen consistency | 10% | 9.3 | Shared card/ratings/buttons, native form/settings, workspace IPA/chat |
| Interaction/usability | 10% | 9.0 | Runtime regression và Android keyboard/recording; còn giới hạn iOS/provider |
| Anti-slop discipline | 5% | 9.4 | Không dữ liệu/điểm/AI giả; không ép Bento vào grid/form |

Weighted score nội bộ **9.22/10, làm tròn 9.2** trên phạm vi runtime đã kiểm tra. Đây là nhận định refinement, **không phải Product Owner acceptance hoặc chứng nhận toàn nền tảng**. Stretch 9.5 chưa được tự tuyên bố đạt.

Chưa có native iOS runtime, thiết bị thật, screen reader đầy đủ hoặc đánh giá chất lượng nghe bằng tai. Export iOS không thay smoke iOS. SMTP local trả `RESET_UNAVAILABLE`/503 nên chưa xác minh OTP delivery/verify/reset thành công. AI turns trả 503; chưa xác minh AI-generated replies/feedback/report hoặc voice provider. IPA đã kiểm tra guard invalid/unavailable và recorder, chưa chứng nhận scoring thành công từ Chivox hoặc các engine khác. Không bypass các guard này để tạo screenshot đẹp.

Không ghi nhận regression mới trong các luồng đã chạy. Các giới hạn dịch vụ trên là điều kiện môi trường/baseline, không được ghi PASS. Ứng dụng được chạy qua Metro và Expo Go Android; font scale cuối 1.0. **Không commit hoặc push. Dừng tại nghiệm thu cuối của Product Owner theo brief V6.1.**
