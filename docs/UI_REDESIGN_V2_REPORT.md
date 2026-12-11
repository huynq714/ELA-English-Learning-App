# ELA — Mobile Frontend Redesign V2

Ngày thực hiện: 11/12/2026. Đặc tả: `D:\Downloads\# MOBILE FRONTEND REDESIGN V2 - PRO.md`.

## Phạm vi và hướng thiết kế

Modern Editorial EdTech: nền giấy ấm, chữ lớn, đường phân cách và một điểm nhấn chàm đậm cho mỗi màn hình. V2 tiếp nối source chưa commit của lượt trước. Báo cáo V1 tại [UI_REDESIGN_REPORT.md](UI_REDESIGN_REPORT.md) chỉ phản ánh lần thiết kế trước; kết quả và ảnh của V1 không thay thế bằng chứng V2.

Đã kiểm tra 22 route, hai Router layout, 16 file screen, các presentation component, theme, assets và Git status. Các ảnh trước V2 được giữ tại `.artifacts/ui-redesign-v2/before/`; nhóm Home/Vocabulary/Flashcard đã có vòng kiểm tra riêng tại `.artifacts/ui-redesign-v2/slice/`.

## Design System V2

Nguồn duy nhất: [tokens.ts](../src/theme/tokens.ts). Giữ bộ font Inter hiện có, logo và illustration của ELA; không thêm dependency.

| Nhóm | Giá trị |
|---|---|
| Primary / pressed / soft | `#5141C9` / `#4032AC` / `#EAE6FF` |
| Deep indigo / chữ trên nền đậm | `#211B48` / `#FFFFFF` / secondary `#C9C5DD` |
| Background / surface / secondary | `#F8F7F4` / `#FFFFFF` / `#F0EFEC` |
| Text primary / secondary / border | `#191923` / `#656572` / `#E5E3DF` |
| Success / soft | `#18794E` / `#DDF3E7` |
| Error / soft | `#C43242` / `#FCE7E9` |
| Warning / soft | `#946200` / `#FFF0CB` |
| Accent lavender / mint / amber | `#E4DFFF` / `#D7EFE4` / `#FBE6B8` |
| Display / screen / section / card | 36/44 bold; 30/38 bold; 24/32 semibold; 18/26 semibold |
| Body / label / caption | 15/22 hoặc 16/24; 14/20 semibold; 12/18 |
| Flashcard / IPA hero / IPA grid | 44/54 bold; 56/72; 32/44 |
| Font IPA | System fallback để giữ các ký hiệu `ɪ`, `iː`, `ə`, `ɜː`, `θ`, `ð` |
| Spacing | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64; padding màn hình 20 |
| Radius | Card 16; featured 24; input 12; button 14 |
| Tương tác | Button ≥52; icon target ≥48; feedback lật thẻ 280 ms; Reduce Motion |
| Layout | Nội dung tối đa 560; safe area; nội dung dài cuộn được |

Test màu kiểm tra 27 cặp foreground/background được dùng, bao gồm chữ trên deep indigo. Đây là kiểm tra các cặp màu cụ thể, không phải chứng nhận accessibility toàn ứng dụng.

## Bố cục và màn hình

| Nhóm / route | Thay đổi thiết kế |
|---|---|
| Home `/home` | Header gọn; hành động học đặt trước thống kê; featured area chàm đậm có CTA; cụm số liệu thật; vocabulary mint, IPA mở và hội thoại dạng hàng. Không có từ đến hạn thì CTA mở thư viện. |
| Vocabulary `/vocabulary` | Header, search, thư viện cá nhân chàm đậm, bộ lọc dạng tab gạch chân và collection row có cấp độ/tên/mô tả. Icon theo chủ đề; giữ search/loading/error/empty. |
| Flashcard `/flashcard` | Từ và IPA là trọng tâm; audio/bookmark ở toolbar; ngữ cảnh tách khỏi thẻ; tiến độ mảnh; cụm Again/Hard/Good/Easy có icon, nhãn và màu. Header vẫn hiện khi loading/error/empty. |
| SRS `/review`, `/review-session` | Tổng số đến hạn thật, nhóm trạng thái bằng divider, thẻ dùng chung và rating bị khóa trước reveal. Không thêm dự đoán lịch ôn. |
| Từ đã lưu `/my-vocabulary`, `/my-vocabulary/[groupId]`, `/saved-flashcards` | Tổng số từ thật, bộ lọc trình độ, collection/word rows phẳng, giữ FlatList ở màn chi tiết; thẻ học dùng chung. |
| IPA `/ipa` | Tách nguyên âm đơn/đôi theo catalogue có sẵn; ký hiệu + từ ví dụ; trạng thái chọn rõ; số cột tự giảm từ 4 xuống 3/2 theo chiều rộng và font hệ thống. |
| IPA `/ipa-detail`, `/ipa-practice`, `/ipa-result` | Âm mục tiêu lớn, hướng dẫn và ví dụ chia section, nút nghe không thêm badge trang trí; ghi âm và kết quả dùng dữ liệu/cơ chế cũ. |
| AI `/ai` | Free Talk có vùng chàm và robot hiện có; Roleplay là hàng nội dung riêng. Hiển thị unavailable khi chưa cấu hình; giữ lịch sử, các view chat/voice/feedback/summary và điều kiện sử dụng. |
| Profile `/profile`, `/change-password` | Identity header, form và settings rows có divider; email chỉ đọc được xuống dòng; thay ảnh, chọn trình độ, lưu, đổi mật khẩu và đăng xuất giữ nguyên. Identity chuyển dọc khi chữ lớn. |
| Auth `/`, `/login`, `/register` | Logo/illustration cũ, tiêu đề editorial, form label/focus/error rõ, CTA chính nhất quán. |
| Recovery `/forgot-password`, `/verify-reset-otp`, `/reset-password` | Dùng presentation recovery chung; giữ validation, OTP timer, guard và callback cũ. |
| Navigation | Giữ đúng năm tab/route; icon 24, active indicator sát mép trên, không nổi khỏi app shell. Back button dùng AppHeader cho các luồng học, IPA, hồ sơ và chi tiết bộ từ. |

Các quyết định chính: dùng typography/divider thay card lồng nhau; dùng nền đậm để neo tác vụ chính; giữ pastel ở vai trò hỗ trợ; duy trì nguồn số liệu thật và các trạng thái chưa có dữ liệu. Bố cục IPA và rating ưu tiên đọc được khi tăng font, không thu nhỏ chữ để ép vừa màn hình.

## Shared components và file thay đổi

Shared: `Screen`, `AppText`, `AppHeader`, `Button`/`PrimaryButton`, `IconButton`, `AppTextInput`, `AppCard`, `ActivityCard`, `SegmentedControl`, `ProgressBar`, `Badge`, `FeedbackMessage`, `AppModal`, `BottomNavigation`, `Icon`, `LearningRatings`, `StudyFlashcard`, `BookmarkWord`, `ProfileHeader` và `useReducedMotion`.

Các file của V2, gồm phần tiếp nối từ phiên trước:

- `src/theme/tokens.ts`.
- `src/components/ui.tsx`, `bottom-navigation.tsx`, `icon.tsx`, `learning-ratings.tsx`.
- `src/features/auth/components/password-recovery-screen.tsx`.
- `src/features/vocabulary/components/study-flashcard.tsx`, `bookmark-word.tsx`.
- `src/features/profile/components/profile-header.tsx`.
- `src/screens/home-screen.tsx`, `vocabulary-screen.tsx`, `flashcard-screen.tsx`, `saved-flashcards-screen.tsx`, `my-vocabulary-screen.tsx`, `my-vocabulary-folder-screen.tsx`, `review-screen.tsx`, `review-session-screen.tsx`, `quiz-screen.tsx`, `ipa-screen.tsx`, `ipa-lesson-screen.tsx`, `ai-screen.tsx`, `profile-screen.tsx`, `change-password-screen.tsx`, `login-screen.tsx`, `welcome-screen.tsx`.
- Các icon vector đồng nhất `assets/icons/v2-*.svg`, giữ nguyên logo/illustration.
- `scripts/test-design-tokens.mjs`, `scripts/test-ui-redesign.cjs` và báo cáo này.

Đã so sánh với snapshot source trước V2 tại `.artifacts/ui-redesign-v2/baseline/`: 24 file source cũ thay đổi và thêm `LearningRatings`; không có thay đổi trong route, hook nghiệp vụ, model, repository hoặc service. Các file profile presentation và hook accessibility khác đã được chuẩn hóa ở lượt V1 và được tái sử dụng trong V2. Git vẫn bao gồm các thay đổi chưa commit của lượt chuẩn bị môi trường/V1. Không ghi đè các file cấu hình môi trường, crash log, package hoặc công việc ngoài presentation.

## Kiểm tra và bằng chứng

Đã hoàn tất các kiểm tra dưới đây trên source V2 cuối. Artifact riêng của V2 nằm trong `.artifacts/ui-redesign-v2/`, được Git ignore. Đã xem ảnh runtime web và Android; không suy ra chất lượng giao diện từ kết quả export đơn thuần.

| Kiểm tra | Kết quả |
|---|---|
| `npx expo lint` | PASS trên source cuối |
| `npx tsc --noEmit` | PASS trên source cuối |
| Frontend Node tests | PASS 25/25, không skip; gồm contrast/spacing và regression IPA/conversation/greeting |
| Web với API thật | PASS 10 nhóm trên source cuối, 51 ảnh ở 320×568 / 390×844 / 430×932; không có uncaught JavaScript error |
| UI edge states | PASS 4 nhóm: email thật dài ở 320 px; back control khi flashcard loading/error và retry; catalogue error/retry; summary lỗi không hiện metric giả |
| Android native | PASS 11/11 ca trên Expo Go / AVD Medium_Phone API 35: login rỗng/sai/đúng, catalogue, search rỗng/phục hồi, flip, lưu/xem/bỏ lưu từ |
| Android font scaling | PASS ở font hệ thống 150%: Home, IPA chart/detail, Profile và Flashcard; năm tab thao tác được; đã khôi phục 100% |
| Android audio / recorder | PASS nút phát mẫu không báo lỗi; recorder vào recording rồi idle sau dừng; giữ cảnh báo chất lượng của emulator. Không gửi chấm điểm, không nghe đánh giá độc lập đầu ra |
| Expo export Android/iOS/web | PASS; JS/assets export, không phải native binary build hoặc kiểm chứng iOS runtime |
| `git diff --check` | PASS |

Lệnh chạy lại:

```powershell
npx expo lint
npx tsc --noEmit
node --experimental-strip-types --test scripts/test-design-tokens.mjs scripts/test-home-greeting.mjs scripts/test-ipa.mjs scripts/ipa/test-learning-content.mjs scripts/ipa/test-chivox-policy.mjs scripts/ipa/test-recording-store.mjs scripts/ipa/test-metro-config.mjs scripts/conversation/test-contracts.mjs
$env:ELA_PLAYWRIGHT_MODULE='D:/ELA-week5-testing/.artifacts/quiz-tools/node_modules/playwright-core'
$env:ELA_UI_ARTIFACT_ROOT='.artifacts/ui-redesign-v2'
node scripts/test-ui-redesign.cjs
$env:NODE_OPTIONS='--max-old-space-size=2048'
$env:EXPO_OFFLINE='1'
npx expo export --platform all --max-workers 1 --output-dir .artifacts/ui-redesign-v2/export-final
```

UI script yêu cầu backend/Metro và Chrome có sẵn; tạo tài khoản QA riêng qua API local, không ghi mật khẩu/token vào log. Chạy export và Metro lần lượt trên máy này để giảm tải file handles; một lượt Metro gặp `EMFILE` khi export và native tải đồng thời, nên vòng bị ngắt không được tính PASS.

Web regression kiểm tra đăng ký/đăng nhập thật; Home không có lịch ôn; tìm kiếm/empty; lật/lưu từ; học hết 15 từ; quiz 5 câu với kết quả backend; từ đã lưu; IPA chart/detail/practice; AI unavailable; lưu hồ sơ; đổi mật khẩu rồi đăng nhập bằng mật khẩu mới; FSRS khóa rating trước reveal và gửi rating thật thành công. Các lỗi 401 trong bài kiểm tra mật khẩu sai là kết quả mong đợi.

Edge-state helper chỉ mô phỏng HTTP 503/chậm ở browser để kiểm tra giao diện lỗi; sau đó gỡ interception và xác nhận retry dùng API thật. Không sửa dữ liệu học tập hoặc thêm kết quả giả vào sản phẩm. Helper tại `.artifacts/ui-redesign-v2/verify-states.cjs`.

Bằng chứng: [lint](../.artifacts/ui-redesign-v2/lint-final.log), [typecheck](../.artifacts/ui-redesign-v2/typecheck-final.log), [unit tests](../.artifacts/ui-redesign-v2/unit-tests-resumed.log), [web results](../.artifacts/ui-redesign-v2/ui-results.json), [edge-state results](../.artifacts/ui-redesign-v2/ui-states-results.json), [export](../.artifacts/ui-redesign-v2/export-final.log).

Android smoke: [kết quả 11 ca](../.artifacts/v2-android-20261211-100658/results.json), [log](../.artifacts/ui-redesign-v2/native-smoke-final.log), [Home](../.artifacts/v2-android-20261211-100658/AND-04-valid-login.png), [Flashcard đã lật](../.artifacts/v2-android-20261211-100658/AND-08-flip-card.png), [Từ đã lưu](../.artifacts/v2-android-20261211-100658/AND-10-saved-list.png). Các lượt helper thất bại trước đó do nhận diện bàn phím/nhãn tiếng Việt/field còn dữ liệu không được tính PASS. Helper cuối kiểm tra input view đang hiện trước khi ẩn bàn phím, xóa input trước ca validation và cuộn danh sách theo nội dung; không sửa nghiệp vụ app để phù hợp helper.

Font scaling dùng setting hệ thống thật trên AVD 1080×2400. Đã xem ảnh xác nhận IPA giảm xuống ba cột, profile chuyển identity dọc, rating chia hai hàng, chữ và nhãn tab được xuống dòng. Expo Go khởi tạo lại activity khi đổi setting; helper mở lại project sau thay đổi cấu hình. Không thay đổi source để xử lý vòng đời của Expo Go. [Kết quả](../.artifacts/ui-redesign-v2/native-polish-results.json).

Lượt kiểm tra recorder đầu bị bộ giới hạn 8 giây dừng tự động trước khi helper quét lại nút dừng. Đã dùng bounds từ trạng thái recording vừa đọc để dừng ngay, không quét lặp trong khoảng ghi ngắn; [lượt recorder cuối PASS](../.artifacts/ui-redesign-v2/native-recorder.log). Không thay đổi giới hạn ghi âm hoặc quality gate của app.

## Ảnh trước / sau

Ảnh trước là bản V1; ảnh sau là runtime V2. Cùng kích thước viewport cho từng cặp. Tài khoản/thời điểm khác nhau, vì vậy số liệu tài khoản không dùng để suy ra cải thiện thành tích học tập.

| Màn hình (390 × 844) | Trước | Sau |
|---|---|---|
| Home | [Trước](../.artifacts/ui-redesign-v2/before/home-390.png) | [Sau](../.artifacts/ui-redesign-v2/after/home-390.png) |
| Vocabulary | [Trước](../.artifacts/ui-redesign-v2/before/vocabulary-390.png) | [Sau](../.artifacts/ui-redesign-v2/after/vocabulary-390.png) |
| Flashcard | [Trước](../.artifacts/ui-redesign-v2/before/flashcard-front-390.png) | [Sau](../.artifacts/ui-redesign-v2/after/flashcard-front-390.png) |
| IPA | [Trước](../.artifacts/ui-redesign-v2/before/ipa-390.png) | [Sau](../.artifacts/ui-redesign-v2/after/ipa-390.png) |
| AI | [Trước](../.artifacts/ui-redesign-v2/before/ai-390.png) | [Sau](../.artifacts/ui-redesign-v2/after/ai-390.png) |
| Profile | [Trước](../.artifacts/ui-redesign-v2/before/profile-390.png) | [Sau](../.artifacts/ui-redesign-v2/after/profile-390.png) |

Ảnh nhỏ hơn: [Home 320](../.artifacts/ui-redesign-v2/after/home-320.png), [IPA 320](../.artifacts/ui-redesign-v2/after/ipa-320.png), [Profile 320](../.artifacts/ui-redesign-v2/after/profile-320.png). Các artifact cục bộ không tự đi kèm clone Git mới.

Ảnh trạng thái: [Email dài](../.artifacts/ui-redesign-v2/after/profile-long-email-320.png), [Flashcard loading](../.artifacts/ui-redesign-v2/after/flashcard-loading-320.png), [Flashcard error](../.artifacts/ui-redesign-v2/after/flashcard-error-320.png), [Vocabulary error](../.artifacts/ui-redesign-v2/after/vocabulary-error-320.png), [Home error](../.artifacts/ui-redesign-v2/after/home-error-320.png).

Ảnh Android font 150%: [Home](../.artifacts/ui-redesign-v2/after/android-home-font150.png), [IPA](../.artifacts/ui-redesign-v2/after/android-ipa-font150.png), [Chi tiết IPA](../.artifacts/ui-redesign-v2/after/android-ipa-detail-font150.png), [Profile](../.artifacts/ui-redesign-v2/after/android-profile-font150.png), [Flashcard](../.artifacts/ui-redesign-v2/after/android-flashcard-font150.png). Nút Tools/biểu tượng bánh răng nổi là developer overlay của Expo Go.

Recorder native: [Đang ghi](../.artifacts/ui-redesign-v2/after/android-ipa-recording.png), [Sau dừng](../.artifacts/ui-redesign-v2/after/android-ipa-recorded.png).

## Giới hạn và bảo toàn nghiệp vụ

Chưa xác minh native iPhone/iOS hoặc thiết bị vật lý, TalkBack/VoiceOver đầy đủ, chất lượng microphone/loa thực tế, gửi OTP email thành công, hội thoại Gemini live và điểm Chivox live. Những chức năng phụ thuộc provider được giữ đúng trạng thái có sẵn, không tạo điểm/thành tích/hội thoại giả và không mở khóa điều kiện học.

Giữ tên English Learning App/ELA, logo, tài nguyên nhận diện, 22 route, năm tab, authentication, API contracts, business logic, thuật toán FSRS/SRS, nguồn audio, cơ chế chấm phát âm và dữ liệu người dùng. Không sửa backend/database/model/repository/view-model hoặc thêm/nâng dependencies trong V2. Kiểm thử chỉ tạo/sửa dữ liệu của tài khoản QA như thao tác ứng dụng bình thường. Không commit hoặc push.

Tổng hợp QA: [final-checks.json](../.artifacts/ui-redesign-v2/final-checks.json). Mở bản local tại <http://localhost:8081/login>; API health tại <http://127.0.0.1:8080/api/v1/health>. Sau QA đã trả Metro về chế độ development có watch/HMR và khôi phục font hệ thống 100%.

Tài liệu API đã đối chiếu: [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), [Expo Router SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/router/), [React Native 0.88 useWindowDimensions](https://reactnative.dev/docs/0.88/usewindowdimensions), [React Native 0.88 accessibility](https://reactnative.dev/docs/0.88/accessibility).
