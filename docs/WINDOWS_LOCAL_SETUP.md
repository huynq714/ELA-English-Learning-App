# ELA trên Windows — kiểm tra và thiết lập ngày 11/12/2026

Workspace: `D:\ELA-English-Learning-App`. Đây là kết quả kiểm tra máy hiện tại; các báo cáo Week 3–5 và IPA PoC mô tả những thời điểm khác nhau, không đại diện toàn bộ cấu hình đang chạy.

## Kiến trúc và chức năng

Frontend dùng Expo SDK **58.0.22**, React Native **0.88.1**, React **19.3.0**, Expo Router **58.0.29**, TypeScript **6.0.3**. Route nằm trong `src/app`, màn hình trong `src/screens`, nghiệp vụ frontend trong `src/features`, tài nguyên trong `assets`. Luồng chính: screen → hook/view model → feature repository → `src/services/api-client.ts` → REST API. JWT lưu bằng SecureStore trên mobile; phiên web nằm trong bộ nhớ, tải lại trang sẽ cần đăng nhập lại.

Frontend gửi JSON/Bearer JWT và multipart audio tới Backend, không kết nối database trực tiếp và không gọi Gemini/Chivox bằng key phía client. Flashcard phát URL audio khi có, hoặc dùng TTS thiết bị theo nội dung; IPA có audio đóng gói. Backend gọi Gemini, Chivox và Gmail SMTP. Tải audio URL ngoài vẫn phụ thuộc mạng/nguồn lưu trữ.

Backend là Maven/Spring Boot **4.1.2**, Java **21**, Spring MVC, Spring Security OAuth2 Resource Server/JWT HS256, BCrypt, Validation, JPA/Hibernate và JDBC. Các module chính: `auth`, `profile`, `vocabulary`, `quiz`, `fsrs`, `ipa`, `conversation`, `health`. Controller xử lý HTTP/DTO, Service xử lý nghiệp vụ và transaction, Repository truy cập PostgreSQL.

PostgreSQL **18.6** có 23 bảng, khóa ngoại, CHECK, index và trigger bảo vệ lịch sử. Schema baseline `database/week3/schema.sql`; migration thủ công V1_2 đến V1_7, không có Flyway; Hibernate dùng `ddl-auto=validate`. Seed hiện tại có **6 deck, 90 từ, 90 liên kết**; tài khoản A1/A2 thấy 3 deck tương ứng trình độ. FSRS có review cards/logs/sessions/items/idempotency/streak. Hội thoại dùng các bảng `conversation_*` trong baseline.

Chức năng đã triển khai trong source:

- Đăng ký/đăng nhập JWT, hồ sơ, avatar, đổi mật khẩu, chọn trình độ; Google/Apple sign-in hiện là nút demo.
- Quên mật khẩu bằng Gmail SMTP/OTP, cần credentials thật.
- Từ vựng A1/A2 theo chủ đề, tìm kiếm, flashcard, audio, đánh dấu đã học.
- Quiz 5 câu sau khi học hết deck, khóa đáp án đã chấm, kết quả/lịch sử và điều kiện ôn lại.
- Lưu/bỏ lưu từ, nhóm từ cá nhân, tìm tiếng Việt, lọc và ôn tập.
- FSRS Again/Hard/Good/Easy, lịch đến hạn, tiếp tục phiên, chống ghi lặp và streak.
- IPA 44 âm, hướng dẫn tiếng Việt, ví dụ/audio, thu và nghe lại; Chivox chấm tham khảo trong chế độ dev, cần key. Điểm demo >=85 đạt, không cập nhật hoàn thành/streak.
- AI Free Talk/Roleplay, hội thoại chữ/âm thanh, feedback, tổng kết, lưu/mở lịch sử; cần Gemini thật. TTS dùng thiết bị; FFmpeg chuẩn hóa audio phía backend.

Luồng audio/AI hiện hành không cần chạy Python, Kokoro, OpenPronounce hoặc E2E-GOP. Các script/model PoC trong tài liệu IPA là nghiên cứu; không cài toàn bộ môi trường nghiên cứu để chạy app.

## Công cụ thực tế

| Công cụ | Trạng thái |
| --- | --- |
| Node.js / npm | Có sẵn, **22.19.0 / 10.9.3**, tái sử dụng |
| Java | Có sẵn, Temurin **21.0.7+6**, tái sử dụng |
| Maven | Có sẵn, **3.9.16**, tái sử dụng |
| Android Studio/SDK | Có sẵn tại `%LOCALAPPDATA%\Android\Sdk` |
| ADB | Có sẵn **1.0.41**, platform-tools **37.0.1** |
| Android Emulator | Có sẵn **37.1.11.0**, AVD `Medium_Phone`, Android API 35 x86_64; WHPX dùng được |
| PostgreSQL 17 | Service sẵn có trên 5432, giữ nguyên, không dùng credentials hoặc dữ liệu của service này |
| PostgreSQL 18.6 | Bổ sung riêng trong `.artifacts/windows-setup/postgresql18`, không thay service PostgreSQL 17 |
| FFmpeg / ffprobe | Bổ sung bản **9.1 essentials**, `.artifacts/windows-setup/ffmpeg/bin` |
| Expo Go | Bổ sung APK **58.0.6** cho AVD, nguồn release chính thức Expo |
| Docker / Compose | Không có trên PATH và không có Docker service; không cần cài để chạy theo cấu hình native hiện tại |
| Frontend dependencies | `npm ci --no-audit --no-fund`: 805 package theo lockfile |
| Expo Doctor | Công cụ **1.21.9** được npx lấy vào npm cache, không thêm vào dependencies app |
| Backend dependencies | Maven resolve/build JAR thành công |
| Playwright | Dùng lại playwright-core tại `D:\ELA-week5-testing\.artifacts\quiz-tools` và Chrome sẵn có, không thêm vào dependencies app |

Bộ cài PostgreSQL đã đối chiếu SHA-256 `A98074954015F3D733DBB92315BD06E01A381778F0A8AE4CEBF9CB199D73AAB0` với manifest phát hành. FFmpeg đối chiếu checksum nhà phát hành; Expo Go đối chiếu digest release GitHub. Các bộ cài và log nằm trong `.artifacts/windows-setup` (Git-ignore).

## Cấu hình local

| Thành phần | Địa chỉ/cấu hình |
| --- | --- |
| PostgreSQL ELA | `127.0.0.1:55436`, DB `english_learning_fsrs_test`, role `ela_week5` |
| Dữ liệu ELA | `.artifacts/windows-local/pgdata` |
| Backend | `http://127.0.0.1:8080`, bind `0.0.0.0` để dùng LAN |
| Health | `http://127.0.0.1:8080/api/v1/health` |
| Expo/Metro + Web | `http://localhost:8081/login` |
| LAN hiện tại | `192.168.1.33`; API `http://192.168.1.33:8080`, Expo `exp://192.168.1.33:8081` |

Mật khẩu database và JWT secret mới là các giá trị ngẫu nhiên mật mã thật, dùng cho cluster mới được tạo. Chỉ lưu ciphertext Windows DPAPI trong `.artifacts/windows-local/secrets.clixml`, không in ra console hay lưu vào Git. Phải giữ file này cùng cluster và dùng cùng tài khoản Windows. Không sao chép database đang chạy để làm backup; dùng `pg_dump` nếu cần sao lưu.

`.env.local` chỉ chứa ba biến frontend công khai: URL API, cờ demo IPA và provider Chivox. Không chứa API key hoặc mật khẩu. Backend không tự đọc `.env`; launcher truyền biến vào process. `scripts/start-local.ps1` đặt CORS cho `localhost`, `127.0.0.1` và LAN hiện tại trên port 8081, dùng profile `dev`, bật endpoint Chivox nhưng không bật engine PoC hay endpoint quản trị profile `local`.

`5432`, `1433`, `3306` đang có dịch vụ khác; giữ nguyên. Cổng 55436/8080/8081 được kiểm tra trước khi chạy. Launcher backend giới hạn heap 384 MB và metaspace 256 MB. Expo chạy một Metro worker.

## Khởi động lại

Từ PowerShell ở workspace:

```powershell
Set-Location 'D:\ELA-English-Learning-App'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-local.ps1 -Mode All
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-local.ps1 -Mode Status
```

`All` dùng lại cluster, kiểm tra schema, không nạp lại baseline/seed vào schema đã có; khởi động Backend và Expo nền nếu cổng còn trống. Log có timestamp trong `.artifacts/windows-local`. Chờ Backend trả UP và Metro sẵn sàng; sau đó mở `http://localhost:8081/login`. Có thể đăng ký tài khoản của chính bạn qua giao diện; tài khoản kiểm thử đã tạo không có mật khẩu mặc định công khai.

Khởi động emulator trong terminal riêng, giữ terminal đó mở:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-local.ps1 -Mode Android
```

Sau khi Android boot xong, mở ELA trong Expo Go từ terminal khác:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-local.ps1 -Mode OpenAndroid
```

Lệnh `OpenAndroid` kiểm tra boot, tải manifest và tạo bundle Android trên Windows trước khi mở Expo Go. Lượt tải đầu trên máy này từng báo `Failed to download remote update`; sau khi tạo bundle và mở lại, ứng dụng vào được màn hình chào. Nếu gặp màn hình hướng dẫn Expo Go lần đầu, chọn Continue rồi đóng menu phát triển để dùng app. Không cần xóa dữ liệu Expo Go hoặc AVD.

Chạy từng server ở foreground để xem log trực tiếp nếu cần:

```powershell
# Terminal Backend, sau khi Database đã chạy
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-local.ps1 -Mode Backend
# Terminal Expo khác
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-local.ps1 -Mode Expo
```

Không khởi động server foreground trùng server nền đã chạy. Kiểm tra `-Mode Status` và PID trước khi dừng/restart process. Dừng foreground bằng Ctrl+C. PostgreSQL ELA có thể dừng an toàn khi không còn dùng:

```powershell
& '.\.artifacts\windows-setup\postgresql18\bin\pg_ctl.exe' -D '.\.artifacts\windows-local\pgdata' -w stop
```

Khi đổi Wi-Fi/IP, khởi động lại Backend và Expo với `-LanIp '<IPv4 thực tế>'`, hoặc để launcher tự xác định mạng có default gateway. Không dùng IP cũ trong `.env.local` khi chạy `npm start` trực tiếp; launcher luôn truyền URL hiện tại vào process. Điện thoại thật cần cùng Wi-Fi, Expo Go tương thích SDK 58 và truy cập được `/api/v1/health` qua LAN. Chưa xác nhận trên thiết bị thật. Wi-Fi hiện được Windows đánh dấu Public; không thay profile hoặc mở firewall toàn cục trong lần thiết lập này.

## Credentials ngoài hệ thống

Chưa tìm thấy Gemini, Chivox hoặc Gmail SMTP trong biến môi trường process/user hay thư mục cấu hình của workspace này. Không tạo API key giả; không gọi live AI và không gửi email khi thiếu credentials.

- `GEMINI_API_KEY`: nhập ẩn bằng `scripts/conversation/configure-gemini-key.ps1`; script lưu DPAPI tại `.artifacts/gemini-local/api-key.dpapi`. Model mặc định của source là `gemini-3.1-flash-lite`.
- `CHIVOX_API_KEY`: cấu hình riêng trong môi trường terminal, sau đó dùng `scripts/ipa/configure-chivox-key.ps1` để lưu DPAPI tại `.artifacts/chivox-local/api-key.dpapi`.
- `MAIL_USERNAME` và `MAIL_APP_PASSWORD`: Gmail gửi OTP và App Password thật; truyền cho terminal khởi động Backend. Không phải OAuth Google sign-in.

Launcher mới tự nạp hai file key DPAPI ở trên nếu tồn tại, rồi cần restart Backend để nhận thay đổi. Không gửi key vào chat hoặc biến `EXPO_PUBLIC_*`.

## Kiểm tra và lỗi

Kết quả chi tiết và bằng chứng lưu trong `.artifacts/windows-setup`. Các ảnh chỉ chụp sau đăng nhập, không chụp giá trị password/JWT.

- TypeScript `npx tsc --noEmit`: exit 0.
- `npx expo lint`: exit 0.
- Maven package: thành công; không sửa business logic.
- JUnit: tổng hợp XML có **162 tests, 160 pass, 0 failure/error, 2 skip**. Lượt toàn bộ ban đầu có 14 skip; sau khi bổ sung FFmpeg và chạy script Conversation trên cluster riêng, 12 ca đó đã đạt. Hai skip còn lại là Chivox live/cataloque live do chưa có key/flag. Test dùng fake provider chỉ chứng minh logic/persistence, không chứng minh Gemini live.
- 18 frontend tests IPA/catalogue/audio policy/recording/Metro/home greeting đạt; 5 Conversation contract tests đạt.
- Smoke API: **55 kiểm tra đạt**, gồm auth, profile, học 15 từ, Quiz đủ 5 câu/chấm/lưu kết quả, bookmark/tìm tiếng Việt, FSRS rating và replay không ghi trùng, CORS và đổi mật khẩu. PostgreSQL xác nhận có Quiz COMPLETED và review log thật.
- Gemini health trả `configured=false`, đúng với trạng thái thiếu key.
- Web đã xác nhận đăng nhập → Home → Vocabulary → My Vocabulary, API trả 200 và không có uncaught JavaScript error trong các bước đó. Kiểm tra mở thêm IPA bằng browser automation gặp timeout khi tải route; không tính các màn hình mở rộng đó là PASS. App web dùng async routes và lượt tải đầu có thể chậm trên máy này.
- Android API 35/Expo Go 58.0.6: **7 kiểm tra cơ bản đạt** (mở login, email trống, mật khẩu sai, đăng nhập đúng, 3 deck A1, tìm không có kết quả, khôi phục tìm kiếm) trong `.artifacts/week5-android-20261211-003207/results.json`. Script gốc dừng ở bước flashcard vì lỗi thao tác ADB/UiAutomator; không tính lần dừng đó là PASS. Kiểm tra tiếp bằng driver local dùng hierarchy mới, chế độ compressed và retry: **3 bước đạt** — lật thẻ, bookmark, danh sách từ đã lưu; bằng chứng `.artifacts/windows-setup/native-followup-results.json` và ảnh `android-*.png`. Không sửa logic app để làm test đạt.
- Khi chạy kiểm thử Android, giữ app ở trạng thái bắt đầu sạch, không chạy hai `uiautomator dump` hoặc thao tác giao diện đồng thời. Form từ lượt kiểm thử cũ và UI đang chuyển màn hình có thể làm script gốc báo lỗi giả. Các lượt lỗi được giữ nguyên trong artifacts; kết luận dùng bằng chứng xác nhận tiếp theo.

Các vấn đề đã xử lý:

1. PostgreSQL 17 thiếu `pg_unicode_fast`, My Vocabulary có thể HTTP 500: dùng PostgreSQL 18 riêng, giữ nguyên PG17 và mọi dữ liệu cũ.
2. Chưa có dependency frontend/backend/config/schema: cài theo lockfile, build Java 21, bootstrap đủ V1_7 trên database mới.
3. Thiếu peer dependency trực tiếp `expo-asset`: dùng `expo install expo-asset@58.0.19`, đúng version transitive đã có, không nâng dependency nào khác. CLI thêm plugin `expo-asset` vào `app.json`.
4. Thiếu FFmpeg: bổ sung portable FFmpeg/ffprobe, thêm vào PATH riêng của Backend và kiểm thử codec thật.
5. Đường dẫn launcher Android cũ cố định `D:\Android\Sdk`/AVD API34 không đúng máy này: launcher mới dùng SDK/AVD thực tế.
6. Chưa có biến API/CORS/JWT: cấu hình local/launcher, JWT DPAPI dùng lại qua restart; API key không vào bundle.
7. Log JVM cũ cho thấy VS Code Java Language Server `-Xmx2G` hết native memory: giảm heap/metaspace và giới hạn CPU trong `.vscode/settings.json`, khai báo JDK21 cho project; giữ các thiết lập người dùng đã sửa. Thay đổi có hiệu lực khi Java Language Server được restart/reload VS Code. Không tự reload editor trong phiên làm việc.
8. Emulator và trình duyệt cùng Metro gây áp lực RAM, Android Launcher xuất hiện ANR: chuyển sang kiểm thử tuần tự, không đóng các ứng dụng khác của người dùng hay xóa AVD data.

Các giới hạn còn lại:

- `expo install --check` đề nghị cập nhật 18 package so với bộ Expo Go hiện hành. Giữ nguyên phiên bản theo yêu cầu; không chạy `--fix`, không che cảnh báo bằng exclude.
- Expo Doctor online ban đầu gặp DNS `exp.host` và cảnh báo peer dependency; peer dependency đã sửa. Lượt offline sau đó **19/20** đạt, một kiểm tra React Native Directory thất bại do phản hồi dịch vụ ngoài. Offline không chứng minh các cảnh báo version online đã biến mất.
- Không có quyền truy cập trực tiếp panel Problems của VS Code qua tool hiện tại. Compiler/lint/build đã được chạy thực tế; deprecation Java, eslint hết vòng hỗ trợ và CRLF là cảnh báo, không phải lỗi biên dịch. Không tuyên bố đã xóa mọi cảnh báo trong editor.
- Compose chưa tự áp dụng V1_7/chưa đầy đủ AI và image backend chưa có FFmpeg; không dùng Compose cho môi trường hiện tại, không sửa Docker/kiến trúc khi native đã đủ.
- Chưa xác nhận gửi OTP thật, Gemini live, Chivox live, microphone/âm thanh trên điện thoại thật hoặc chất lượng giọng đọc bằng tai người.

## File thay đổi

- Thêm `scripts/start-local.ps1`: launcher dành cho máy hiện tại, có kiểm tra cổng và dùng lại SQL bootstrap đã có.
- Thêm tài liệu này.
- Sửa `package.json`, `package-lock.json`, `app.json`: khai báo trực tiếp expo-asset phiên bản hiện có và plugin tương ứng.
- Bổ sung `.vscode/settings.json`: giới hạn JVM và JDK21, giữ các thay đổi có sẵn.
- Tạo `.env.local` và `.artifacts/*`, đều Git-ignore. Có database/credentials ciphertext, installer, log, test evidence local; không thêm Git.

Git ban đầu đã có `.vscode/settings.json` sửa và hai file `hs_err_pid10912.log`, `replay_pid10912.log` chưa tracked. Giữ nguyên hai log, không reset/clean/delete, không commit/push hoặc xóa volume/database.

## Nguồn đối chiếu

- [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), [Expo environment variables](https://docs.expo.dev/guides/environment-variables/), [Expo Asset SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/asset/).
- [PostgreSQL Windows distributions](https://www.postgresql.org/download/windows/), [manifest PostgreSQL 18.6-4](https://raw.githubusercontent.com/microsoft/winget-pkgs/master/manifests/p/PostgreSQL/PostgreSQL/18/18.6-4/PostgreSQL.PostgreSQL.18.installer.yaml).
- [FFmpeg Windows binaries](https://ffmpeg.org/download.html), [Expo Go 58.0.6 release](https://github.com/expo/expo-go-releases/releases/tag/Expo-Go-58.0.6).
