# Báo cáo UI/UX redesign ELA

Ngày thực hiện: 11/12/2026. Yêu cầu thiết kế: `D:\Downloads\# MASTER PROMPT - MOBILE UIUX REDES.md`.

## 1. Audit và phạm vi

Đã rà soát 22 route màn hình, hai layout Router, 16 file screen, theme và các component authentication, profile, vocabulary, IPA, AI. Dự án dùng Expo SDK 58, React Native 0.88, React 19, TypeScript và Expo Router. Backend Spring Boot/PostgreSQL đang có được dùng để kiểm tra hồi quy.

Những điểm được điều chỉnh:

- Cỡ chữ nhỏ, spacing/radius và màu trạng thái thiếu nhất quán giữa các module.
- Icon ký tự, vùng chạm nhỏ và trường nhập thiếu phản hồi focus rõ ràng.
- Home có nhiều khoảng trang trí, thứ bậc nội dung và hành động học chính chưa rõ.
- Một số màn hình lồng nhiều card; profile và danh sách cần bố cục phẳng hơn.
- Review có cung tròn trang trí cố định không thể hiện tiến độ thực; Welcome có chỉ báo ba trang dù chỉ có một trang thực tế. Đã bỏ các dấu hiệu gây hiểu nhầm này.
- Cần bổ sung dấu hiệu bằng chữ/icon cho đáp án, chuẩn hóa modal và tôn trọng Reduce Motion.

Đã kiểm tra Git trước khi sửa. Các thay đổi môi trường có sẵn ở `.vscode/settings.json`, `app.json`, `package.json`, `package-lock.json`, `scripts/start-local.ps1`, `docs/WINDOWS_LOCAL_SETUP.md` và hai crash log được giữ nguyên trong lượt redesign; chúng không phải thay đổi thiết kế mới.

## 2. Design System cuối cùng

Mở rộng theme hiện có tại `src/theme/tokens.ts`, giữ tên, logo, màu chàm `#4F46E5` và bộ font Inter. Không thêm thư viện UI hoặc font mới.

| Nhóm | Giá trị chính |
|---|---|
| Primary / pressed / selected surface | `#4F46E5` / `#4338CA` / `#EEEDFF` |
| Background / surface / secondary | `#F8F9FC` / `#FFFFFF` / `#F0F2F7` |
| Text / secondary / muted | `#191C2B` / `#596174` / `#5F6B7C` |
| Border | `#DFE3EC` |
| Success / error / warning | `#166534` / `#B91C1C` / `#854D0E` |
| Accent nền | Lavender, mint, peach, blue, rose; ánh xạ vào nội dung đang tồn tại |
| Chữ | Display 32/40, heading 28/36–20/28, title 18/26, body 16/24–14/20, caption 12/18 |
| IPA | System font fallback, 48/60 hoặc 32/44 để hỗ trợ ký hiệu phiên âm |
| Spacing | Lưới 4 điểm: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 |
| Radius | Input 12, button 14, card 16, featured 20–24, badge 6–8 |
| Elevation | Flat, raised nhẹ, overlay; ưu tiên màu nền và border |
| Vùng chạm | Component tương tác chuẩn ưu tiên tối thiểu 48 × 48 |
| Layout | Padding ngang 20, nội dung tối đa 560, safe area và vùng cuộn |
| Motion | Token 120/200/300/280 ms; animation hiện có giảm khi OS bật Reduce Motion |

Đã kiểm tra tự động 16 cặp màu chữ/nền được liệt kê trong test đạt ít nhất 4.5:1. Đây không phải chứng nhận accessibility toàn ứng dụng. Nút icon có nhãn; phản hồi quiz kết hợp màu, icon và nội dung. Các SVG nhỏ được bundle thành asset tĩnh tương thích expo-image Android; không dùng emoji làm icon chức năng.

## 3. Màn hình đã cải thiện

| Nhóm | Route hiện có | Điều chỉnh |
|---|---|---|
| Bắt đầu và tài khoản | `/`, `/login`, `/register` | Logo hiện có, form có label, eye control, loading/error, bố cục gọn |
| Khôi phục mật khẩu | `/forgot-password`, `/verify-reset-otp`, `/reset-password` | Component recovery thống nhất; giữ guard, timer và callback |
| Trang chủ | `/home` | Số liệu thật, tiếp tục ôn tập, Bento có chọn lọc cho vocabulary/IPA, lối vào AI |
| Từ vựng | `/vocabulary`, `/flashcard` | Search, empty/error, danh sách, flashcard, bookmark, audio control |
| Bộ từ đã lưu | `/my-vocabulary`, `/my-vocabulary/[groupId]`, `/saved-flashcards` | Nhóm trình độ, count thật, folder FlatList, flashcard và empty state |
| Quiz | `/quiz` | Selected/correct/incorrect rõ ràng, kết quả và điểm thật |
| Ôn tập | `/review`, `/review-session` | Số từ đến hạn thật, reveal trước khi rating, giữ nguyên FSRS |
| IPA | `/ipa`, `/ipa-detail`, `/ipa-practice`, `/ipa-result` | Ký hiệu lớn, ví dụ rõ, audio/recording state, panel kết quả/modal thống nhất |
| AI | `/ai` | Sáu view hiện có, danh sách/lịch sử/composer, thông báo khi chưa có dịch vụ |
| Hồ sơ | `/profile`, `/change-password` | Section phẳng, form thống nhất, lưu/đổi mật khẩu/đăng xuất rõ |

Bottom navigation giữ nguyên năm tab, thứ tự và route. Không thêm module, màn onboarding hoặc phương thức đăng nhập mới. Những phương thức demo vốn có vẫn giữ trạng thái demo.

## 4. Component chuẩn hóa

Tái sử dụng và mở rộng `Screen`, `AppText`, `AppHeader`, `Button`/`PrimaryButton` (primary, secondary, outline, ghost, destructive), `IconButton`, `AppTextInput`, `AppCard`/`ActivityCard`, `Badge`, `SectionHeading`, `FeedbackMessage`, `AppModal`, `SegmentedControl`, `ProgressBar` và `BottomNavigation`.

Thêm `Icon` dùng chung và hook `useReducedMotion`; cải thiện các component recovery, profile, bookmark, flashcard, vocabulary sources. Giữ nguyên callback nghiệp vụ và các nguồn audio. Không dựng thêm bottom sheet/skeleton/offline flow khi ứng dụng không có nhu cầu tương ứng.

## 5. File thay đổi trong lượt redesign

- Theme: `src/theme/tokens.ts`.
- Shared: `src/components/ui.tsx`, `bottom-navigation.tsx`, `demo-notice.tsx`; thêm `icon.tsx`.
- Accessibility: thêm `src/hooks/use-reduced-motion.ts`.
- Auth: `src/features/auth/components/password-recovery-screen.tsx`.
- Profile: `src/features/profile/components/change-password-form.tsx`, `profile-header.tsx`, `success-dialog.tsx`.
- Vocabulary: `src/features/vocabulary/components/bookmark-word.tsx`, `study-flashcard.tsx`, `vocabulary-sources.tsx`.
- Screens: `ai-screen.tsx`, `change-password-screen.tsx`, `flashcard-screen.tsx`, `home-screen.tsx`, `ipa-lesson-screen.tsx`, `ipa-screen.tsx`, `login-screen.tsx`, `my-vocabulary-folder-screen.tsx`, `my-vocabulary-screen.tsx`, `profile-screen.tsx`, `quiz-screen.tsx`, `review-screen.tsx`, `review-session-screen.tsx`, `saved-flashcards-screen.tsx`, `vocabulary-screen.tsx`, `welcome-screen.tsx` trong `src/screens/`.
- Icon assets mới trong `assets/icons/`: `alert.svg`, `arrow-right.svg`, `arrow-up-right.svg`, `bookmark.svg`, `bookmark-filled.svg`, `chevron-left.svg`, `close.svg`, `eye.svg`, `eye-off.svg`, `info.svg`, `logout.svg`, `refresh.svg`, `send.svg`, `stop.svg`.
- QA: `scripts/test-design-tokens.mjs`, `scripts/test-ui-redesign.cjs`.
- Tài liệu: `docs/UI_REDESIGN_REPORT.md`.

Log, bundle export, ảnh và helper kiểm thử cục bộ nằm trong `.artifacts/ui-redesign/` được Git ignore. Không đưa mật khẩu/token/API key vào source hay báo cáo. Tài khoản QA được tạo qua API thật và giữ trong database cục bộ; không xóa dữ liệu cũ.

## 6. Kết quả kiểm tra

| Kiểm tra | Kết quả và phạm vi |
|---|---|
| Baseline trước sửa | Lint và TypeScript đạt |
| `npx expo lint` | PASS |
| `npx tsc --noEmit` | PASS |
| Node tests | PASS 25, fail 0, skip 0: 23 regression hiện có và 2 test design tokens |
| Browser UI với API thật | PASS 10 nhóm, 51 ảnh, không có uncaught JavaScript error |
| Responsive web | 320×568, 390×844, 430×932; kiểm tra bounds và ảnh runtime |
| Android native Expo Go | PASS 11 ca trên AVD Medium_Phone API 35: login, validation, tìm kiếm, flip, bookmark, danh sách đã lưu, bỏ lưu |
| Android font scaling | Đã đặt font hệ thống 150%, chụp và xem Home/bảng IPA/detail; chữ xuống dòng, navigation vẫn thao tác được; đã khôi phục mức gốc |
| Android audio/recorder | Đã phát mẫu IPA với telemetry player, không hiện lỗi; recorder thực vào recording rồi về idle khi dừng. Emulator trả cảnh báo âm quá nhỏ, giữ đúng quality gate; không gửi chấm điểm |
| Expo export tất cả platform | PASS Android, iOS, web; đây là JS/assets export, không phải native build hoặc chứng nhận chạy iOS |
| Git diff whitespace | PASS |

Browser kiểm tra: đăng ký thực; Home có metric 0 thật của tài khoản mới; search rỗng/phục hồi; flip/bookmark; học đủ 15 từ của bộ và trả lời quiz 5 câu; bộ từ đã lưu; bảng/detail/practice IPA; view AI unavailable; lưu tên hồ sơ thật; đổi mật khẩu thật; đăng xuất; login rỗng/sai/đúng bằng mật khẩu mới; FSRS thật với rating bị khóa trước reveal rồi gửi EASY thành công. HTTP 401 trong bài kiểm tra sai mật khẩu là kết quả mong đợi.

Log: [lint](../.artifacts/ui-redesign/lint-final.log), [typecheck](../.artifacts/ui-redesign/typecheck-final.log), [unit tests](../.artifacts/ui-redesign/unit-tests-final.log), [UI results](../.artifacts/ui-redesign/ui-results.json), [Android results](../.artifacts/week5-android-20261211-015310/results.json), [export](../.artifacts/ui-redesign/export-final.log).

Kiểm tra font/audio/recorder bổ sung: [kết quả](../.artifacts/ui-redesign/native-polish-results.json), [log audio](../.artifacts/ui-redesign/native-audio-final.log), [telemetry chỉ của app](../.artifacts/ui-redesign/audio-telemetry.json). Sau khi đổi font, Expo Go khởi tạo lại màn hình; helper được điều chỉnh để mở lại route trước bài kiểm tra audio. Không sửa app để đáp ứng giả định của helper.

Các lỗi kỹ thuật đã xử lý: điều chỉnh các cặp màu chưa đủ tương phản; dùng SVG bundle tĩnh thay data URI không phù hợp bộ giải mã Android; khởi động lại Metro với cache sạch khi HMR giữ module ID cũ sau nhiều thay đổi. Export cuối cùng đã chạy lại thành công với một worker. Không nâng cấp dependency để xử lý các lỗi này.

Lượt mở Android qua LAN ban đầu bị đứt kết nối khi tải bundle, chưa vào màn hình app nên không tính là test PASS. Đã dùng ADB reverse cho Metro và mở lại Expo Go; 11 ca native sau đó chạy thành công. Không sửa code/contract kết nối API vì vấn đề truyền bundle này.

### Chạy lại kiểm thử

```powershell
npx expo lint
npx tsc --noEmit
node --experimental-strip-types --test scripts/test-design-tokens.mjs scripts/test-home-greeting.mjs scripts/test-ipa.mjs scripts/ipa/test-learning-content.mjs scripts/ipa/test-chivox-policy.mjs scripts/ipa/test-recording-store.mjs scripts/ipa/test-metro-config.mjs scripts/conversation/test-contracts.mjs

# Dùng Playwright đã có trên máy; không thêm dependency runtime vào app.
$env:ELA_PLAYWRIGHT_MODULE='D:/ELA-week5-testing/.artifacts/quiz-tools/node_modules/playwright-core'
node scripts/test-ui-redesign.cjs

$env:NODE_OPTIONS='--max-old-space-size=2048'
$env:EXPO_OFFLINE='1'
npx expo export --platform all --max-workers 1 --output-dir .artifacts/ui-redesign/export-final
```

UI script yêu cầu backend và Metro đang chạy, Chrome và Playwright có sẵn. Script chỉ cho phép URL localhost để tránh tạo fixture ngoài môi trường local. Mỗi lần chạy tạo tài khoản QA mới, không ghi thông tin xác thực vào log.

## 7. Ảnh trước và sau

Ảnh trước lấy từ runtime của cùng source giao diện trước redesign trong lượt chuẩn bị môi trường. Tài khoản QA/thời điểm khác nhau, vì vậy số từ/tiến độ không dùng làm so sánh thành tích. Ảnh Home trước đang ở trạng thái tải. Ảnh sau được chụp khi chạy app thật với API cục bộ.

| Màn hình | Trước | Sau |
|---|---|---|
| Home web | [Ảnh trước](../.artifacts/ui-redesign/before/web-home.png) | [Ảnh sau](../.artifacts/ui-redesign/after/home-390.png) |
| Vocabulary web | [Ảnh trước](../.artifacts/ui-redesign/before/web-vocabulary.png) | [Ảnh sau](../.artifacts/ui-redesign/after/vocabulary-390.png) |
| Saved web | [Ảnh trước](../.artifacts/ui-redesign/before/web-saved.png) | [Ảnh sau](../.artifacts/ui-redesign/after/saved-390.png) |
| Saved Android native | [Ảnh trước](../.artifacts/ui-redesign/before/android-saved-list.png) | [Ảnh sau](../.artifacts/ui-redesign/after/android-saved-list.png) |

Các ảnh khác: [Login](../.artifacts/ui-redesign/after/login-390.png), [Quiz feedback](../.artifacts/ui-redesign/after/quiz-feedback-390.png), [IPA màn nhỏ](../.artifacts/ui-redesign/after/ipa-320.png), [Profile](../.artifacts/ui-redesign/after/profile-390.png).

Ảnh Android tăng chữ hệ thống: [Home 150%](../.artifacts/ui-redesign/after/android-home-font150.png), [IPA 150%](../.artifacts/ui-redesign/after/android-ipa-font150.png), [Chi tiết IPA 150%](../.artifacts/ui-redesign/after/android-ipa-detail-font150.png). Nút Tools nổi trong ảnh là giao diện developer của Expo Go.

Ghi âm Android thực: [Đang ghi](../.artifacts/ui-redesign/after/android-ipa-recording.png), [Sau khi dừng, cảnh báo âm quá nhỏ](../.artifacts/ui-redesign/after/android-ipa-recorded.png).

Ảnh và log `.artifacts` hiện có trên máy này; chúng không tự đi kèm một bản clone Git khác.

## 8. Giới hạn xác minh

- Ba kích thước browser là kiểm tra responsive, không thay thế kiểm thử native iPhone. Chưa chạy trên iPhone/iOS simulator hoặc thiết bị vật lý.
- Đã kiểm tra phát mẫu IPA và vòng đời recorder native. Chưa nghe độc lập đầu ra audio hoặc đánh giá bản ghi giọng nói thực trên microphone thiết bị vật lý; bản ghi emulator có âm quá nhỏ. Chất lượng âm thanh và chấm phát âm trực tiếp cần kiểm tra bổ sung theo thiết bị.
- Chưa có Gemini/Chivox/SMTP credentials trong môi trường: không xác nhận hội thoại AI, điểm chấm phát âm hoặc OTP email trực tiếp. Không tạo dữ liệu/điểm giả để bù.
- Recovery OTP/reset và các kết quả IPA phụ thuộc provider đã được restyle qua component/source hiện có; chưa xác nhận toàn bộ nhánh thành công end-to-end.
- Có accessibility label, font scaling và Reduce Motion; chưa thực hiện đầy đủ phiên TalkBack/VoiceOver hay chứng nhận accessibility.

## 9. Bảo toàn nghiệp vụ và mở ứng dụng

Không sửa backend, schema/database migration, API contracts, service/repository, model/view-model, thuật toán FSRS, cách chấm điểm, điều kiện hoàn thành bài học hoặc các file route. Không thay đổi nguồn audio, không thêm dependency/nâng framework trong lượt redesign, không commit/push. Các thao tác kiểm thử có tạo/sửa dữ liệu riêng của tài khoản QA qua API thật như sử dụng ứng dụng thông thường.

Frontend: <http://localhost:8081/login>. API health: <http://127.0.0.1:8080/api/v1/health>. Android Expo Go dùng `exp://192.168.1.33:8081` khi máy giữ địa chỉ LAN hiện tại.

Emulator hiện dùng `exp://127.0.0.1:8081` qua ADB reverse để ổn định truyền bundle. Nếu LAN gặp lỗi tương tự, có thể dùng đường truyền này khi emulator đã kết nối:

```powershell
& "$env:LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe" -s emulator-5554 reverse tcp:8081 tcp:8081
& "$env:LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe" -s emulator-5554 shell am start -a android.intent.action.VIEW -d exp://127.0.0.1:8081
```

Các lệnh khởi động lại dùng script môi trường đã chuẩn bị ở lượt trước:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1 -Mode All
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1 -Mode Android
# Chờ AVD khởi động xong, chạy trong terminal khác:
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1 -Mode OpenAndroid
```

Xem chi tiết môi trường tại [WINDOWS_LOCAL_SETUP.md](WINDOWS_LOCAL_SETUP.md). Tài liệu API đã đối chiếu trước khi sửa: [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), [expo-image SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/image/), [React Native 0.88 accessibility](https://reactnative.dev/docs/0.88/accessibility).
