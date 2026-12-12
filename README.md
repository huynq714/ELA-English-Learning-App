# ELA — English Learning App

Ứng dụng học tiếng Anh trên **React Native + Expo**, sử dụng **Spring Boot**, **JWT** và **PostgreSQL**. ELA kết hợp học từ vựng, ôn tập FSRS, luyện phát âm IPA và hội thoại AI trong cùng một ứng dụng.

README mô tả mã nguồn hiện tại; nhánh `feature/ui-redesign` bổ sung giao diện mới và cách chạy demo bằng Docker. Các báo cáo theo tuần và PoC cũ là bằng chứng theo từng thời điểm; không phải toàn bộ tính năng trong các thử nghiệm đó đều đang được bật.

### Chạy nhanh trên máy Windows mới có Docker

Cần Git, Node.js LTS, Docker Desktop (Linux containers) và Expo Go. Tại thư mục gốc repo:

```powershell
# Terminal 1: tự chuẩn bị PostgreSQL + Backend; lần đầu nhập cấu hình Gmail/Gemini/Chivox
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-demo.ps1 -Mode Backend

# Terminal 2, sau khi Backend UP: tự cài dependencies nếu cần và mở Expo
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-demo.ps1 -Mode Expo
```

Không cần cài PostgreSQL/Java/Maven/FFmpeg/Python ngoài Docker. Cấu hình được lưu mã hóa local; database trong volume riêng, không reset khi khởi động lại. Xem [hướng dẫn hai terminal](docs/DEMO_DOCKER_HAI_TERMINAL.md) để lấy code, nhập key và demo trên iPhone.

## 1. Chức năng

| Nhóm | Chức năng hiện có | Phạm vi và giới hạn |
| --- | --- | --- |
| Tài khoản | Đăng ký, đăng nhập email/JWT, đăng xuất, chỉnh sửa hồ sơ, trình độ | Google/Apple hiện là nút demo, chưa tích hợp OAuth |
| Khôi phục mật khẩu | Gửi OTP qua Gmail SMTP, xác minh và đặt mật khẩu mới | Cần cấu hình tài khoản SMTP; mã có thời hạn |
| Từ vựng | Sáu bộ chủ đề A1/A2, tìm kiếm, flashcard, nghe từ và ví dụ | Học liệu, phiên âm và nguồn được quản lý trong dữ liệu dự án |
| Quiz | Điều kiện mở bài, câu hỏi, đáp án đúng/sai, kết quả và lịch sử | Tách biệt với điểm phát âm IPA |
| Bộ từ của tôi | Lưu/bỏ lưu từ, lọc trình độ, ôn theo thư mục hoặc toàn bộ | Dữ liệu theo tài khoản |
| Ôn tập FSRS | Again/Hard/Good/Easy, lịch ôn, thẻ đến hạn và nhật ký | Cần migration FSRS; tiến độ lưu PostgreSQL |
| IPA | 44 âm British English, cách phát âm tiếng Việt, 88 ví dụ có audio, thu/nghe lại, nhận xét và điểm Chivox | Demo: điểm hợp lệ **≥85 đạt**, dưới 85 không đạt; không dùng để lưu hoàn thành/streak |
| AI Conversation | Free Talk, Roleplay, chat chữ/giọng nói, góp ý, tổng kết và mở lại lịch sử | Phản hồi thật từ Gemini; cần key/quota và mạng |

IPA có minh họa âm **qua từ ví dụ**; không có đủ 44 bản thu âm thuần độc lập. Audio V2 gồm bản thu người thật và Kokoro Neural UK, đã đóng gói thành file; việc có file không đồng nghĩa đã nghe duyệt toàn bộ accent/chất lượng.

## 2. Kiến trúc

```text
Expo Go / React Native
        │ HTTP + JWT / multipart audio
        ▼
Spring Boot :8080
        ├── PostgreSQL: tài khoản, từ vựng, Quiz, FSRS, hội thoại
        ├── Chivox: nhận xét và điểm phát âm từ
        └── Gemini: hội thoại, xử lý giọng nói và góp ý
```

- API key chỉ nằm phía Backend, không đưa vào bundle Expo.
- FFmpeg phía Backend giải mã/chuẩn hóa và kiểm tra audio trước khi gửi dịch vụ.
- Luồng Chivox/Gemini hiện tại **không cần chạy Python, OpenPronounce, E2E-GOP hoặc Kokoro runtime**.
- Mô hình/dataset và môi trường nghiên cứu trong `.artifacts` không phải thành phần cần phát hành ứng dụng.

## 3. Công nghệ và yêu cầu

| Thành phần | Phiên bản/công cụ của dự án |
| --- | --- |
| Frontend | Expo SDK 58, React Native 0.88.1, React 19.3, Expo Router, TypeScript |
| Backend | Java 21, Spring Boot 4.1.2, Maven 3.9+ |
| Database | PostgreSQL 18; pgAdmin hoặc `psql` để thiết lập schema |
| Audio server | FFmpeg có trong `PATH` của terminal chạy Backend |
| Thiết bị | Expo Go tương thích SDK của dự án; iPhone thật hoặc Android Emulator |
| Công cụ | Git, Node.js/npm tương thích Expo SDK 58; Node hỗ trợ `--experimental-strip-types` để chạy các test script |

Ví dụ dưới đây dùng **PowerShell trên Windows**, chạy tại thư mục gốc repo. Android cần Android SDK/ADB và một máy ảo đã khởi động. Chạy native iOS bằng Xcode cần macOS; Windows có thể dùng Expo Go trên iPhone qua LAN.

## 4. Lấy mã nguồn và cài Frontend

```powershell
git clone https://github.com/huynq714/ELA-English-Learning-App.git
Set-Location ELA-English-Learning-App
npm ci
```

Nếu đã có repo và nhánh `master` đồng bộ lịch sử hiện tại:

```powershell
git status
git switch master
git pull --ff-only origin master
```

Giữ/sao lưu code đang sửa trước khi cập nhật. Nếu Git báo lịch sử phân kỳ, dừng và kiểm tra; không tự merge lịch sử cũ hoặc reset làm mất thay đổi. Mỗi thành viên dùng DB và credentials local của mình; Git không đồng bộ dữ liệu tài khoản hay API key.

## 5. Chuẩn bị PostgreSQL

### Database đã có dữ liệu

Dùng lại database hiện có. Kiểm tra schema và chỉ áp dụng những migration còn thiếu sau khi sao lưu. **Không chạy lại baseline, không drop database và không reset volume** để cập nhật app.

Backend dùng `spring.jpa.hibernate.ddl-auto=validate`, không tự tạo/cập nhật schema. Dự án chưa dùng Flyway; các SQL dưới đây được áp dụng thủ công hoặc qua bootstrap hiện có.

### Database mới, trống

Tạo database UTF-8 tên `english_learning_db` bằng role PostgreSQL mà bạn quản lý. Trong Query Tool/`psql`, chạy tuần tự:

| Thứ tự | File |
| --- | --- |
| 1 | [`database/week3/schema.sql`](database/week3/schema.sql) |
| 2 | [`V1_2__source_vocabulary_fields.sql`](database/week4/migrations/V1_2__source_vocabulary_fields.sql) |
| 3 | [`V1_3__quiz_question_snapshot.sql`](database/week4/migrations/V1_3__quiz_question_snapshot.sql) |
| 4 | [`V1_4__topic_deck_catalog.sql`](database/week4/migrations/V1_4__topic_deck_catalog.sql) |
| 5 | [`apply_topic_decks.sql`](database/week4/import/data/apply_topic_decks.sql) |
| 6 | [`V1_5__password_reset.sql`](database/week4/migrations/V1_5__password_reset.sql) |
| 7 | [`apply_pronunciations.sql`](database/week4/import/data/apply_pronunciations.sql) |
| 8 | [`apply_topic_examples.sql`](database/week4/import/data/apply_topic_examples.sql) |
| 9 | [`V1_6__user_saved_words.sql`](database/week5/migrations/V1_6__user_saved_words.sql) |
| 10 | [`V1_7__fsrs_persistence.sql`](database/week5/migrations/V1_7__fsrs_persistence.sql) |

Bộ import chủ đề cung cấp 6 Deck, 90 từ và 90 liên kết Deck–Word. Không cần nạp thêm bộ A1 Core cũ. AI Conversation tận dụng các bảng `conversation_*` trong baseline, không cần migration mới.

Kiểm tra đang kết nối đúng database trước khi chạy SQL:

```sql
SELECT current_database(), current_user;
SELECT to_regclass('public.users'),
       to_regclass('public.review_sessions'),
       to_regclass('public.conversation_sessions');
```

### Lưu ý Docker Compose

[`compose.yaml`](compose.yaml) khởi tạo volume rỗng với schema, học liệu và migration đến **V1_7 FSRS**; Backend image có FFmpeg, health check và nhận cấu hình Gmail/Chivox/Gemini. Dùng launcher hai terminal ở đầu README cho máy mới. Volume đã có dữ liệu không tự được migration khi chạy lại; không dùng `docker compose down -v` để chữa lỗi. Phần bên dưới là lựa chọn PostgreSQL native cho máy đã có môi trường local.

## 6. Cấu hình môi trường local

| Biến | Mục đích |
| --- | --- |
| `DB_USERNAME`, `DB_PASSWORD` | Role và mật khẩu PostgreSQL thật; launcher hỏi nếu chưa có |
| `AUTH_JWT_SECRET` | Secret JWT dạng Base64, ít nhất 32 byte ngẫu nhiên; dùng lại giá trị local hiện có |
| `SPRING_DATASOURCE_URL` | JDBC URL khi chạy Maven trực tiếp; launcher đặt về `127.0.0.1:5432/<Database>` |
| `MAIL_USERNAME`, `MAIL_APP_PASSWORD` | Gmail SMTP và App Password cho OTP; không phải Google OAuth |
| `CHIVOX_API_KEY` | Key Chivox, chỉ phía Backend |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Key Gemini và model; launcher mặc định `gemini-3.1-flash-lite` |
| `EXPO_PUBLIC_API_BASE_URL` | URL Backend mà thiết bị truy cập được; Expo launcher tự đặt theo LAN IP |

Tên secret Backend là **`AUTH_JWT_SECRET`**, không phải `JWT_SECRET`. Spring không tự đọc file `.env` chỉ vì file nằm trong repo. `.env.example` chủ yếu dành cho Compose; không đưa key thật vào file example hoặc biến `EXPO_PUBLIC_*`.

### Key dịch vụ

- Gemini: lấy key tại [Google AI Studio](https://aistudio.google.com/apikey), sau đó chạy script nhập ẩn:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File '.\scripts\conversation\configure-gemini-key.ps1'
```

- Chivox: dùng key tài khoản của bạn. Backend launcher có thể hỏi key ẩn nếu chưa cấu hình. Để lưu mã hóa cho các lần chạy sau:

```powershell
$elaChivoxKey = Read-Host 'Chivox API key' -AsSecureString
try {
    $env:CHIVOX_API_KEY = [Net.NetworkCredential]::new('', $elaChivoxKey).Password
    powershell -NoProfile -ExecutionPolicy Bypass -File '.\scripts\ipa\configure-chivox-key.ps1'
} finally {
    $elaChivoxKey.Dispose()
    Remove-Item Env:CHIVOX_API_KEY -ErrorAction SilentlyContinue
}
```

Các helper lưu ciphertext Windows DPAPI trong `.artifacts` đã Git-ignore, gắn với tài khoản Windows hiện tại. Không gửi key vào chat, không sao chép ciphertext để chia sẻ credentials; script không tự ghi đè key khác đã có.

Chivox/Gemini là dịch vụ bên ngoài có quota. Credits dùng thử và free tier phụ thuộc tài khoản/chính sách nhà cung cấp, **không phải cam kết miễn phí vô hạn**. Khi hết quota hoặc dịch vụ lỗi, ứng dụng báo lỗi, không tự thay bằng điểm/phản hồi giả và không tự mua gói trả phí.

## 7. Chạy đầy đủ Backend + Expo

### Terminal 1 — Backend, IPA Chivox và AI Conversation

Dùng lại DB/JWT hiện có. Nếu cần OTP, cấu hình thêm SMTP trong chính terminal này:

```powershell
$env:DB_USERNAME = Read-Host 'PostgreSQL username hiện có'
# DB_PASSWORD sẽ được launcher hỏi bằng ô nhập ẩn nếu chưa có.

# Chỉ cần hai dòng này khi muốn gửi OTP thật:
$env:MAIL_USERNAME = Read-Host 'Địa chỉ Gmail gửi OTP'
$elaMailPassword = Read-Host 'Gmail App Password' -AsSecureString
try {
    $env:MAIL_APP_PASSWORD = [Net.NetworkCredential]::new('', $elaMailPassword).Password
} finally { $elaMailPassword.Dispose() }

powershell -NoProfile -ExecutionPolicy Bypass -File '.\scripts\start-ai-conversation.ps1' -Mode Backend -Chivox
```

Launcher dùng database `english_learning_db`; truyền `-Database 'ten_database_hien_co'` nếu tên khác. Launcher không tạo DB, tài khoản hay chạy migration. Nó có thể khởi động PostgreSQL service hiện có khi xác định được một service phù hợp.

Nếu thiếu `AUTH_JWT_SECRET`, launcher tạo secret ngẫu nhiên cho phiên chạy đó. Khởi động lại với secret khác sẽ cần đăng nhập lại; dữ liệu PostgreSQL vẫn giữ nguyên. Để duy trì phiên giữa các lần chạy, cấu hình và tái sử dụng secret local hiện có. Backend launcher mở địa chỉ `0.0.0.0:8080` để thiết bị trong LAN truy cập.

Kiểm tra trong terminal khác:

```powershell
Invoke-RestMethod 'http://127.0.0.1:8080/api/v1/health'
```

Kết quả mong đợi: `status: UP`. Health UP chưa chứng minh DB, JWT, Chivox hoặc Gemini đã vượt kiểm thử E2E.

### Terminal 2 — Một Expo cho iPhone và Android

Xem IPv4 Wi-Fi bằng `ipconfig`. Thay IP minh họa dưới đây bằng IP thật của máy:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File '.\scripts\start-ai-conversation.ps1' -Mode Expo -Chivox -LanIp '192.168.1.100'
```

- **iPhone:** cùng Wi-Fi với máy tính; Safari mở `http://<LAN-IP>:8080/api/v1/health`, sau đó quét QR bằng Camera và mở trong Expo Go.
- **Android Emulator:** mở máy ảo, kiểm tra `adb devices`, nhấn `a` trong terminal Expo. Cả hai thiết bị có thể dùng cùng Metro/API LAN.
- Giữ terminal Backend và Expo mở. Nếu có Metro cũ ở 8081, dừng đúng terminal cũ bằng `Ctrl+C` trước; không mở nhiều server khác cấu hình.
- iPhone không dùng `localhost` hoặc `10.0.2.2` làm Backend URL. Đổi Wi-Fi/IP thì chạy lại Expo launcher và mở lại QR mới.
- Nếu dùng Firewall, chỉ cho phép cổng phát triển cần thiết trên mạng riêng; không mở PostgreSQL ra LAN.

Chỉ muốn chạy IPA, không cần Gemini: dùng `scripts/start-ipa-demo.ps1` với cùng `-Mode Backend/Expo -Chivox`. Không cần bật `-Mode Engine` cho Chivox.

## 8. Luồng demo

### Từ vựng và ôn tập

Đăng ký/đăng nhập → chọn trình độ → mở Deck → học/lật thẻ → nghe audio → đánh giá Again/Hard/Good/Easy → thực hiện Quiz khi đủ điều kiện. Lưu từ vào bộ cá nhân và kiểm tra chế độ ôn theo thư mục/trình độ.

### IPA

Chọn âm → xem **Cách phát âm** → nghe từ mẫu → chọn từ luyện → cấp quyền microphone → thu âm → nghe lại → gửi phân tích → xem điểm/nhận xét hoặc thu lại khi không đánh giá được.

- Nút ⓘ hiển thị nguồn và thông tin chẩn đoán cần thiết.
- Điểm lấy từ Chivox, không suy ra từ độ giống waveform hay confidence ASR.
- Phân loại demo dùng điểm gốc: **≥85 đạt**, dưới 85 không đạt; không làm tròn để đổi kết quả.
- Audio không hợp lệ/không đánh giá được không có điểm. Điểm demo không ghi vào `pronunciation_attempts`, không tăng streak hay hoàn thành bài.
- Ngưỡng demo là quy tắc hiển thị, không chứng minh engine phát hiện đúng mọi lỗi minimal pair; nhận xét/điểm vẫn có thể nhầm.

### AI Conversation

Mở AI chat → chọn Free Talk/Roleplay → chat chữ hoặc thu âm → nhận trả lời thật và góp ý → xem tổng kết → mở lại lịch sử.

- Chat liên tục, có dấu “…” khi chờ, không bắt xác nhận tiếp tục sau từng tin.
- Thoát/kết thúc có xác nhận; phiên chưa kết thúc có thể mở lại.
- Từ 5 lượt hợp lệ mới đủ điều kiện tổng kết hoàn thành; ít hơn hiển thị chưa hoàn thành.
- Chat/góp ý/lịch sử lưu PostgreSQL theo người dùng; raw audio không lưu vào DB. Audio gửi tới Gemini để xử lý.
- Loa đọc trả lời dùng `expo-speech`; trên iPhone cần tắt Silent Mode. Đây là TTS hội thoại, khác audio file IPA V2.

## 9. Kiểm thử

Chạy tại root repo sau `npm ci`:

```powershell
npx tsc --noEmit
npm run lint
node --experimental-strip-types --test scripts/test-ipa.mjs scripts/ipa/test-chivox-policy.mjs scripts/ipa/test-request-policy.mjs scripts/ipa/test-recording-store.mjs scripts/ipa/test-learning-content.mjs scripts/ipa/test-demo-audio.mjs
node --experimental-strip-types --test scripts/conversation/test-contracts.mjs
npx expo export --platform ios --output-dir .artifacts/readme-ios-export
Push-Location backend
try { mvn test } finally { Pop-Location }
```

Test AI Conversation với PostgreSQL **cô lập**, không trỏ vào DB phát triển:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File '.\scripts\conversation\test-isolated.ps1'
```

Script mặc định tìm PostgreSQL tại `C:\Program Files\PostgreSQL\18\bin`; truyền `-PgBin` nếu khác. Nó tạo/tái sử dụng cluster kiểm thử riêng dưới `.artifacts`, bind loopback cổng 55439 và kiểm tra đúng data directory trước khi thao tác.

Bộ kiểm thử Tuần 5, có thể kèm máy ảo Android đang chạy:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File '.\scripts\run-week5-tests.ps1' -IncludeAndroid
```

Runner Android tạo tài khoản/fixture kiểm thử và lịch sử học riêng qua API; đọc [hướng dẫn chạy](docs/week5-testing/RUN_WEEK5.md) trước khi thực hiện. Không cần bật `-IncludeIpaAdapter` cho luồng Chivox hiện tại; tùy chọn đó dành cho adapter Python cũ.

Phân biệt bằng chứng:

| Loại kiểm tra | Chứng minh được |
| --- | --- |
| Unit/contract/fixture | Logic, ngưỡng, validate, lỗi và định dạng dữ liệu; không chứng minh độ chính xác phát âm |
| PostgreSQL integration | Persistence, transaction, ownership, idempotency trên DB kiểm thử thật |
| Live provider/JWT API | Kết nối dịch vụ, upload và phản hồi thật; tiêu thụ quota, cần credentials |
| Expo export | Khả năng bundle, không phải build native/App Store hoặc nghiệm thu thiết bị |
| iPhone/Android thủ công | Microphone, nghe thực tế, bàn phím, LAN, retry và giao diện thiết bị |

Test DB có thể SKIP nếu thiếu môi trường. Không tính SKIPPED/NOT TESTED là PASS. Xem [AI validation](docs/conversation/VALIDATION.md), [IPA Chivox](docs/ipa/v2/CHIVOX_DEMO_85.md) và [báo cáo Tuần 5](docs/week5-testing/TEST_EXECUTION_REPORT.md) để biết phạm vi từng lần chạy. Các helper live API chỉ chạy khi chủ động nghiệm thu và có quota; không nằm trong test offline thông thường.

## 10. Xử lý lỗi thường gặp

| Hiện tượng | Kiểm tra |
| --- | --- |
| Backend không lên | Đọc lỗi gốc trước dòng Maven BUILD FAILURE; kiểm tra DB/role/password, schema và cổng 8080 |
| Lỗi JWT/401 sau restart | Đăng nhập lại; xác nhận Backend dùng đúng `AUTH_JWT_SECRET` |
| iPhone không gọi được API | Kiểm tra Safari health, cùng LAN, IP hiện tại, Firewall và quyền Local Network |
| Nghe được bản ghi nhưng gửi lỗi | Xem mã lỗi trong ⓘ; phân biệt upload/Backend/provider/quota thay vì tự nới validation |
| Chivox/Gemini không hoạt động | Kiểm tra key phía Backend, feature flag, quota, mạng và log đã che secrets |
| Thu âm/voice lỗi | Kiểm tra quyền microphone, FFmpeg trong PATH, thời lượng/kích thước và âm thanh thực |
| AI đọc không ra tiếng trên iPhone | Tắt Silent Mode, tăng âm lượng, kiểm tra voice của thiết bị |
| History/FSRS lỗi schema | Kiểm tra migration còn thiếu; không chạy lại baseline hoặc reset DB |
| Metro báo trùng cổng | Dừng Metro cũ; mở lại dự án bằng QR của server hiện tại |

## 11. Cấu trúc chính

```text
src/app/                    Expo Router
src/screens/                Giao diện ứng dụng
src/features/               Auth, từ vựng, IPA, conversation và các tính năng
assets/ipa-v2/              Audio IPA đóng gói và attribution
backend/                    Spring Boot REST API
database/                  Baseline, migrations, dữ liệu import
scripts/                    Launcher và kiểm thử
docs/                      Hướng dẫn, nguồn, bằng chứng kiểm thử và PoC
.artifacts/                 Cache/key mã hóa/model/test output local, Git-ignore
```

## 12. Nguồn và giấy phép

- **IPA audio:** metadata từng asset tại [`assets/ipa-v2/ATTRIBUTION.json`](assets/ipa-v2/ATTRIBUTION.json), gồm nguồn, tác giả/provider, license và các chỉnh sửa. Không áp một giấy phép chung cho mọi bản thu.
- **Bản thu người thật:** [Wikimedia Commons](https://commons.wikimedia.org/), gồm nguồn Shtooka; giữ attribution và điều kiện CC BY/CC BY-SA theo từng file.
- **Neural UK audio:** [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), weights Apache-2.0; chỉ file audio xuất cuối được đóng gói, không kèm model/runtime. Giấy phép model không biến clip tổng hợp thành bản thu CC của người thật.
- **Chấm phát âm:** Chivox, cấu hình English Word Pronunciation Correction/British English; dịch vụ bên ngoài, không phải engine mã nguồn mở của ELA. Xem [nhật ký tích hợp](docs/ipa/v2/CHIVOX_BACKEND_TRIAL.md) và [chính sách hiện tại](docs/ipa/v2/CHIVOX_DEMO_85.md).
- **AI Conversation:** [Gemini API](https://ai.google.dev/gemini-api/docs); nguồn demo và attribution trong [`SOURCE.md`](docs/conversation/SOURCE.md), [`THIRD_PARTY_NOTICES.md`](docs/conversation/THIRD_PARTY_NOTICES.md).
- **Từ vựng:** [nguồn học liệu và phát âm](docs/week4-demo/WEEK4_VOCABULARY_SOURCES.md).

Các thư viện/tài nguyên giữ giấy phép riêng. Các PoC OpenPronounce/E2E-GOP/CTC cũ là nghiên cứu, không phải engine mặc định; xem tài liệu tương ứng trước khi tái sử dụng hoặc phân phối, bao gồm nghĩa vụ AGPL của OpenPronounce.

## 13. Tài liệu liên quan và phạm vi nghiệm thu

- [AI Conversation: khởi động, API, lưu lịch sử, checklist iPhone](docs/conversation/README.md)
- [IPA Chivox: ngưỡng 85 và chẩn đoán](docs/ipa/v2/CHIVOX_DEMO_85.md)
- [Kiểm thử Tuần 5: kế hoạch](docs/week5-testing/TEST_PLAN.md), [test case](docs/week5-testing/TEST_CASES.csv), [bảng lỗi](docs/week5-testing/BUG_REPORT.md), [chạy kiểm thử](docs/week5-testing/RUN_WEEK5.md)
- [Khôi phục mật khẩu và SMTP](docs/week4-demo/WEEK4_PASSWORD_RESET.md)
- [Bộ từ của tôi](docs/week5-demo/MY_VOCABULARY.md)

Ứng dụng đã có các luồng demo tích hợp, nhưng không coi toàn bộ tính năng là đã nghiệm thu production. Khi bàn giao, kiểm tra lại credentials/quota, audio IPA bằng nghe thực tế và voice/LAN/network trên thiết bị đích. Không tạo điểm giả hoặc ghi nhận tính năng chưa chạy thật là E2E PASS.
