# ELA — English Learning App

Ứng dụng học tiếng Anh trên thiết bị di động, kết hợp học từ vựng, ôn tập theo lịch, luyện phát âm IPA và hội thoại AI. Dự án sử dụng **React Native / Expo**, **Spring Boot** và **PostgreSQL**.

Nhánh bàn giao: **`master`** · Thiết bị demo: **iPhone với Expo Go và Android Emulator**.

[Chạy ứng dụng](#chạy-ứng-dụng) · [Chức năng](#chức-năng) · [Kiến trúc](#kiến-trúc) · [Kiểm thử](#kiểm-thử) · [Tài liệu và nguồn](#tài-liệu-và-nguồn)

## Chạy ứng dụng

### Yêu cầu

Hướng dẫn dưới đây dành cho **Windows / PowerShell**:

- Git và Node.js LTS kèm npm, tương thích Expo SDK 58.
- Docker Desktop đang ở chế độ **Linux containers**.
- Expo Go tương thích SDK của dự án trên iPhone; hoặc Android Emulator đã kết nối ADB.
- Gmail gửi OTP cùng App Password, Gemini API key và Chivox API key còn hạn mức sử dụng.
- Máy tính và iPhone cùng mạng Wi-Fi.

Với cách chạy Docker, PostgreSQL, Java, Maven và FFmpeg nằm trong container; không cần cài riêng trên máy Windows.

### 1. Lấy mã nguồn

```powershell
git clone --branch master https://github.com/huynq714/ELA-English-Learning-App.git
Set-Location ELA-English-Learning-App
```

Nếu đã có mã nguồn, lưu phần đang sửa trước khi chuyển sang `master` và cập nhật bằng `git pull --ff-only origin master`.

### 2. Terminal thứ nhất — Backend và PostgreSQL

Chạy tại thư mục gốc dự án:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-demo.ps1 -Mode Backend
```

Lần đầu, trình khởi chạy yêu cầu thông tin Gmail, App Password và hai API key. Nếu đã có cấu hình hợp lệ trên cùng tài khoản Windows, các giá trị được dùng lại. Database và JWT secret được tạo tự động cho môi trường Docker riêng **`ela-demo-v2`**.

Cấu hình nhạy cảm được mã hóa bằng Windows DPAPI tại `.artifacts/docker-demo/settings.clixml`, đã được Git bỏ qua. Giữ file này cùng dữ liệu Docker để tiếp tục sử dụng database ở những lần chạy sau.

Lần khởi động đầu cần Internet để tải image và build Backend. Đợi thông báo **Backend UP** trước khi mở Expo.

### 3. Terminal thứ hai — Expo

Mở terminal khác tại thư mục gốc dự án:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-demo.ps1 -Mode Expo
```

Trình khởi chạy cài dependencies theo `package-lock.json` khi cần và tự chọn địa chỉ LAN cho API.

- **iPhone:** quét mã QR bằng Camera rồi mở bằng Expo Go; cho phép truy cập mạng cục bộ và microphone khi được hỏi.
- **Android Emulator:** bật máy ảo, xác nhận ADB nhận thiết bị rồi nhấn **`a`** tại terminal Expo.
- Hai thiết bị có thể dùng chung một phiên Expo. Nếu máy có nhiều kết nối mạng, thêm `-LanIp 'IPv4_WiFi_cua_may'` vào lệnh khởi chạy.

Database mới có sẵn **6 bộ từ và 90 từ vựng**. Đăng ký tài khoản ELA trong ứng dụng để bắt đầu; tài khoản này khác tài khoản PostgreSQL.

### Quản lý môi trường

```powershell
# Kiểm tra trạng thái
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-demo.ps1 -Mode Status

# Cập nhật Gmail/API key, giữ nguyên thông tin DB và JWT
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-demo.ps1 -Mode Configure

# Dừng dịch vụ, giữ dữ liệu
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-demo.ps1 -Mode Stop
```

Sau khi thay cấu hình, chạy lại lệnh Backend. **Ctrl+C** tại terminal Backend chỉ dừng theo dõi log; dùng `-Mode Stop` để dừng container. PostgreSQL được lưu trong volume `ela-demo-v2_postgres_data`; không xóa volume để xử lý lỗi khởi động.

Xem [hướng dẫn Docker chi tiết](docs/DEMO_DOCKER_HAI_TERMINAL.md) để biết cơ chế khởi tạo dữ liệu và cách xử lý cổng bị chiếm.

<details>
<summary><strong>Dùng PostgreSQL đã cài trên máy</strong></summary>

Cần PostgreSQL đang chạy với schema và dữ liệu của dự án, Java 21, Maven và FFmpeg/ffprobe trong `PATH`. Cài Frontend bằng `npm ci`, sau đó chạy hai lệnh dưới đây ở hai terminal:

```powershell
# Terminal Backend
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-redesign.ps1 -Mode Backend

# Terminal Expo, sau khi Backend UP
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-redesign.ps1 -Mode Expo
```

Backend hỏi tài khoản/mật khẩu PostgreSQL hiện có và cấu hình dịch vụ còn thiếu. Database mặc định là `english_learning_db`, cổng `5432`; có thể chỉ định `-Database 'ten_database' -DbPort 5432`.

Trình khởi chạy này không tạo database hoặc tự áp dụng schema/migration. Xem [hướng dẫn môi trường PostgreSQL có sẵn](docs/RUN_UI_REDESIGN_LOCAL.md).

</details>

## Chức năng

| Nhóm chức năng | Nội dung |
| --- | --- |
| Tài khoản và hồ sơ | Đăng ký, đăng nhập email/JWT, đăng xuất, cập nhật hồ sơ và trình độ; khôi phục mật khẩu bằng OTP qua email. |
| Học từ vựng | Bộ từ theo trình độ A1/A2 và chủ đề; flashcard, nghĩa tiếng Việt, ví dụ và nghe phát âm. |
| Bộ từ cá nhân | Lưu/bỏ lưu từ, quản lý trong thư mục và ôn theo phạm vi đã chọn. |
| Ôn tập FSRS | Lịch ôn và phản hồi Again, Hard, Good, Easy. |
| Quiz | Bài kiểm tra 5 câu, điều kiện mở bài sau khi học và kết quả sau khi làm. |
| IPA | Đủ 44 âm British English: 20 nguyên âm, 24 phụ âm; hướng dẫn tiếng Việt, 88 audio ví dụ, ghi âm, nghe lại và gửi phân tích Chivox. |
| AI Conversation | Free Talk và Roleplay; hội thoại văn bản/giọng nói với Gemini, phản hồi luyện tập và lịch sử lưu tại PostgreSQL. |

## Kiến trúc

```mermaid
flowchart LR
    Mobile["Ứng dụng di động<br/>React Native · Expo"]
    API["REST API<br/>Spring Boot · JWT"]
    DB[(PostgreSQL)]
    Chivox["Chivox<br/>Phân tích phát âm"]
    Gemini["Gemini API<br/>Hội thoại và phản hồi"]
    SMTP["Gmail SMTP<br/>Gửi OTP"]

    Mobile -->|HTTPS/HTTP · JSON · Audio| API
    API --> DB
    API --> Chivox
    API --> Gemini
    API --> SMTP
```

Ứng dụng di động giao tiếp với Backend qua REST API và JWT. Backend kiểm tra đầu vào, xử lý âm thanh bằng FFmpeg, gọi dịch vụ bên ngoài và quản lý dữ liệu người dùng. API key chỉ được cấu hình phía server.

Ở môi trường Docker demo, Backend sử dụng cổng **8080** cho mạng LAN; PostgreSQL chỉ mở trên máy chủ tại **127.0.0.1:5433**. Các luồng hiện tại dùng Chivox và Gemini, không cần khởi chạy engine Python riêng.

## Công nghệ

| Thành phần | Công nghệ sử dụng |
| --- | --- |
| Ứng dụng di động | Expo SDK 58, React Native 0.88.1, React 19.3, TypeScript 6, Expo Router |
| Âm thanh và thiết bị | Expo Audio, Expo FileSystem, Expo Speech, Expo SecureStore |
| Backend | Java 21, Spring Boot 4.1.2, Spring Security/JWT, Maven |
| Cơ sở dữ liệu | PostgreSQL 18; schema, SQL migration và dữ liệu import trong `database/` |
| Phát âm và hội thoại | Chivox API; Gemini API, mặc định `gemini-3.1-flash-lite`; FFmpeg/ffprobe |
| Triển khai local | Docker Compose, PowerShell |
| Kiểm tra chất lượng | TypeScript, ESLint, Node.js test runner, Maven/JUnit, PostgreSQL integration, Android automation |

Các phiên bản dependency cụ thể được quản lý trong [`package.json`](package.json), [`package-lock.json`](package-lock.json) và [`backend/pom.xml`](backend/pom.xml).

## Cấu hình

Ưu tiên dùng trình khởi chạy để nhập cấu hình trực tiếp trên máy. Khi cấu hình thủ công, các tên biến chính là:

| Biến | Mục đích |
| --- | --- |
| `DB_USERNAME`, `DB_PASSWORD` | Tài khoản PostgreSQL của Backend |
| `AUTH_JWT_SECRET` | Secret ký JWT; giữ ổn định giữa các lần chạy |
| `MAIL_USERNAME`, `MAIL_APP_PASSWORD` | Gmail SMTP gửi OTP |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Key và model Gemini |
| `CHIVOX_API_KEY` | Key phân tích phát âm Chivox |
| `ELA_IPA_CHIVOX_ENABLED` | Bật adapter Chivox; launcher demo cấu hình sẵn |
| `EXPO_PUBLIC_API_BASE_URL` | Địa chỉ Backend mà thiết bị di động truy cập; launcher Expo cấu hình theo LAN |

Tên biến JWT là **`AUTH_JWT_SECRET`**. Spring Boot không tự đọc `.env` chỉ vì file nằm trong thư mục dự án. Không đưa mật khẩu/API key vào Git hoặc biến `EXPO_PUBLIC_*`; các biến này được đóng gói vào ứng dụng.

Gmail cần **App Password** cho SMTP. Cấu hình Gmail không bật đăng nhập Google. Gemini và Chivox cần kết nối Internet, key hợp lệ và hạn mức còn lại của tài khoản; việc triển khai không kèm cam kết dịch vụ miễn phí không giới hạn.

## Phạm vi sử dụng và giới hạn

- **IPA:** điểm và nhận xét do Chivox trả về được dùng cho demo. Nhãn đạt áp dụng từ **85/100**; đây chưa phải tiêu chí hoàn thành IPA đã được kiểm chứng độc lập. Kết quả không đánh giá được không có điểm. Luồng này không ghi `pronunciation_attempts`, không tăng streak hoặc tiến độ IPA chính thức.
- **Audio IPA:** 88 ví dụ đã có file âm thanh từ bản thu người thật và Kokoro Neural UK; chỉ file audio được đóng gói vào Expo. Việc nghe duyệt chất lượng/accent toàn bộ học liệu chưa hoàn tất.
- **AI Conversation:** gửi giọng nói theo từng bản ghi, chưa phải cuộc gọi thời gian thực. Đánh giá hoàn thành phiên cần ít nhất 5 lượt người học hợp lệ; phiên ngắn hơn được ghi nhận chưa hoàn thành. Độ trễ phụ thuộc mạng và dịch vụ AI.
- **Đăng nhập Google/Apple:** giao diện demo; luồng xác thực hiện có là email/mật khẩu qua JWT.
- **Thiết bị và mạng:** camera, microphone, bàn phím và TTS cần kiểm tra trên thiết bị đích. Silent Mode có thể ảnh hưởng giọng đọc của thiết bị trên iPhone. `localhost` không phải địa chỉ Backend của máy tính khi truy cập từ iPhone.

## Kiểm thử

Chạy các kiểm tra phát triển tại thư mục gốc, sau khi cài dependencies:

```powershell
# Kiểm tra TypeScript và quy tắc mã nguồn
npx tsc --noEmit
npm run lint

# Kiểm tra IPA và chính sách xử lý kết quả
node --experimental-strip-types --test scripts/test-ipa.mjs scripts/ipa/test-chivox-policy.mjs scripts/ipa/test-request-policy.mjs scripts/ipa/test-recording-store.mjs

# Kiểm tra hợp đồng AI Conversation và lưu bản ghi
node --experimental-strip-types --test scripts/conversation/test-contracts.mjs scripts/conversation/test-recording-file.mjs

# Kiểm tra đóng gói Expo
npx expo export --platform all --max-workers 1 --output-dir .artifacts/readme-export

# Kiểm thử Backend; cần Java 21 và Maven nếu chạy ngoài Docker
Push-Location backend
try { mvn test } finally { Pop-Location }
```

Kiểm thử AI Conversation với PostgreSQL cô lập có hướng dẫn tại [`docs/conversation/VALIDATION.md`](docs/conversation/VALIDATION.md). Các lệnh kiểm thử API trực tiếp cần tài khoản thật và có thể sử dụng hạn mức dịch vụ.

| Bằng chứng | Phạm vi xác nhận |
| --- | --- |
| Unit/contract test | Logic, kiểm tra đầu vào, trạng thái lỗi và cấu trúc dữ liệu |
| PostgreSQL integration | Lưu trữ, transaction và quyền sở hữu dữ liệu trên DB kiểm thử |
| API/JWT với dịch vụ thật | Đăng nhập, upload, kết nối provider và phản hồi thực tế |
| Expo export | Khả năng đóng gói mã nguồn; không thay thế kiểm thử thiết bị |
| iPhone/Android | Giao diện, microphone, playback, bàn phím, LAN và phục hồi khi mất mạng |

Không dùng unit test hoặc mock để kết luận độ chính xác chấm phát âm. Ghi riêng **PASS / FAIL / PARTIAL / SKIPPED / NOT TESTED** theo kết quả thực tế. Báo cáo đã có nằm trong [thư mục kiểm thử Tuần 5](docs/week5-testing/TEST_PLAN.md).

## Xử lý sự cố

| Hiện tượng | Cách kiểm tra |
| --- | --- |
| Backend không khởi động | Dùng `-Mode Status`; kiểm tra Docker Desktop, cổng 8080/5433 và lỗi đầu tiên trong log. |
| iPhone không gọi được API | Mở `http://IPv4_WiFi_cua_may:8080/api/v1/health` trên Safari; kiểm tra cùng Wi-Fi, quyền Local Network và quyền mạng riêng của Docker/Node. |
| API trả 401 | Đăng nhập lại và kiểm tra Backend đang dùng đúng JWT secret. |
| Ghi âm hoặc gửi phân tích lỗi | Kiểm tra quyền microphone, nghe lại bản ghi và xem mã lỗi trong mục ⓘ; kiểm tra key/quota phía Backend. |
| OTP chưa đến | Kiểm tra Gmail/App Password, kết nối SMTP và thư mục spam. |
| Expo trùng cổng hoặc mở bản cũ | Dừng Metro cũ, khởi chạy lại và dùng QR của phiên hiện tại. |
| Database báo thiếu bảng/cột | Đối chiếu schema/migration; sao lưu trước khi thay đổi. Docker chỉ khởi tạo schema khi volume còn trống. |

Health trả `{"status":"UP"}` xác nhận Backend phản hồi, chưa thay thế kiểm thử đăng nhập, gửi OTP, Chivox hoặc Gemini.

## Cấu trúc dự án

```text
src/app/             Định tuyến bằng Expo Router
src/screens/         Giao diện ứng dụng
src/features/        Logic theo từng chức năng
assets/ipa-v2/       Audio IPA và thông tin nguồn
backend/             Spring Boot REST API
database/            Schema, SQL migration và học liệu
scripts/             Khởi chạy, cấu hình và kiểm thử
docs/                Tài liệu chức năng, nguồn và kiểm thử
compose.yaml         Môi trường Docker Backend/PostgreSQL
.artifacts/          Cấu hình mã hóa và kết quả local; Git-ignore
```

## Thành viên và phân công

| Thành viên | Vai trò | Phần việc chính |
| --- | --- | --- |
| Võ Như Chiến | Backend | Cơ sở dữ liệu; tài khoản, hồ sơ, khôi phục mật khẩu; từ vựng, bộ từ cá nhân và FSRS. |
| Nguyễn Đức Phú Thạnh | Frontend | Thiết kế giao diện, luồng màn hình; ứng dụng React Native/Expo; kết nối API, trạng thái và điều hướng. |
| Nguyễn Quang Huy | Backend | Quiz và chấm điểm; luyện phát âm IPA, xử lý âm thanh; tích hợp Chivox và Gemini. |

Mỗi thành viên tham gia kiểm thử phần chức năng phụ trách.

## Tài liệu và nguồn

| Tài liệu | Nội dung |
| --- | --- |
| [Khởi chạy Docker](docs/DEMO_DOCKER_HAI_TERMINAL.md) | Cấu hình, dữ liệu và hai terminal demo |
| [AI Conversation](docs/conversation/README.md) | API, lưu lịch sử và kiểm tra thiết bị |
| [IPA Chivox](docs/ipa/v2/CHIVOX_DEMO_85.md) | Ngưỡng demo, phản hồi và chẩn đoán lỗi |
| [Khôi phục mật khẩu](docs/week4-demo/WEEK4_PASSWORD_RESET.md) | OTP và cấu hình SMTP |
| [Bộ từ cá nhân](docs/week5-demo/MY_VOCABULARY.md) | Lưu từ, thư mục và phạm vi ôn |
| [Kế hoạch kiểm thử](docs/week5-testing/TEST_PLAN.md) | [Test case](docs/week5-testing/TEST_CASES.csv), [bảng lỗi](docs/week5-testing/BUG_REPORT.md), [hướng dẫn chạy](docs/week5-testing/RUN_WEEK5.md) |

Nguồn và giấy phép được quản lý theo từng thành phần:

- **Audio IPA:** [`assets/ipa-v2/ATTRIBUTION.json`](assets/ipa-v2/ATTRIBUTION.json) lưu nguồn, tác giả/provider, giấy phép và chỉnh sửa của từng asset. Các bản thu từ Wikimedia Commons/Shtooka và audio Kokoro có điều kiện sử dụng riêng.
- **Học liệu từ vựng:** [nguồn dữ liệu và phát âm](docs/week4-demo/WEEK4_VOCABULARY_SOURCES.md).
- **AI Conversation:** [nguồn tích hợp](docs/conversation/SOURCE.md) và [thông báo bên thứ ba](docs/conversation/THIRD_PARTY_NOTICES.md).
- **Chivox:** [tài liệu tích hợp và giới hạn kiểm chứng](docs/ipa/v2/CHIVOX_BACKEND_TRIAL.md); sử dụng theo điều khoản của nhà cung cấp.
- **Nền tảng và thư viện:** giữ thông báo giấy phép của từng dependency, bao gồm [thông báo MIT của Expo](LICENSE) trong repository.
