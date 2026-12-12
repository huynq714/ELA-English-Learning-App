# Demo trên Windows với hai terminal

## Cần có trước

- Git, Node.js LTS/npm, Docker Desktop chạy **Linux containers**.
- Expo Go tương thích Expo SDK 58 trên iPhone; điện thoại cùng Wi-Fi với máy tính.
- Gmail gửi OTP và Gmail App Password; Gemini API key; Chivox API key còn quota.

Không cần cài PostgreSQL, Java, Maven, FFmpeg hoặc Python trên máy Windows.
Java/Maven dùng để build trong Docker, FFmpeg chạy trong container Backend.
Không có tài khoản ứng dụng hoặc phản hồi AI mẫu được tạo để giả lập kết quả.

## Lấy code lần đầu

Sau khi các file mới đã được đưa lên nhánh:

```powershell
git clone --branch feature/ui-redesign https://github.com/huynq714/ELA-English-Learning-App.git
Set-Location ELA-English-Learning-App
```

Đã có repo: lưu code đang sửa trước, chuyển đúng nhánh rồi dùng
`git pull --ff-only origin feature/ui-redesign`. Không reset/clean để cập nhật.

## Terminal 1: PostgreSQL và toàn bộ Backend

Chạy tại thư mục gốc repo:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-demo.ps1 -Mode Backend
```

Lần đầu, script hỏi bốn giá trị: Gmail gửi OTP, Gmail App Password, Gemini key,
Chivox key. Nội dung nhập được ẩn. Nếu đã có key DPAPI hợp lệ trên chính tài khoản
Windows này hoặc biến môi trường process, script dùng lại. Không gửi key qua chat.

Database, user/password PostgreSQL và JWT secret được chuẩn bị tự động cho
**project Docker riêng `ela-demo-v2`**. Mật khẩu/key được lưu mã hóa theo tài khoản
Windows trong `.artifacts/docker-demo/settings.clixml`, đã Git ignore. Những lần
sau không cần nhập lại. Không sao chép file mã hóa sang tài khoản Windows khác.
Giữ file cấu hình này khi giữ volume: thiếu nó thì script từ chối tự tạo lại mật
khẩu cho database cũ, tránh làm mất khả năng truy cập dữ liệu.

Lần đầu Docker tải image và build Backend nên cần Internet và thời gian chờ.
Script chờ health check thật rồi mới thông báo **Backend UP**. PostgreSQL mới được
nạp baseline, migration V1_2–V1_7 và học liệu 6 Deck/90 từ. Chỉ volume rỗng được
khởi tạo; không chạy lại schema trên dữ liệu đang có.

API mở cổng 8080 cho mạng LAN; DB chỉ bind loopback cổng 5433. Dữ liệu ở volume
`ela-demo-v2_postgres_data`, tách khỏi PostgreSQL native hoặc Compose project khác.
Nếu cổng bị dịch vụ khác chiếm, script dừng báo lỗi, không tự giết tiến trình.

## Terminal 2: Expo

Mở terminal khác tại cùng thư mục repo:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-demo.ps1 -Mode Expo
```

Script cài đúng dependencies theo `package-lock.json` khi chưa có hoặc lockfile
đã đổi, sau đó mở Expo Go qua LAN. IP Wi-Fi được tự nhận; key không được truyền
vào Expo. Quét QR trên iPhone. Android Emulator đã kết nối có thể mở bằng phím
`a` trong cùng terminal Expo. Không cần một Metro khác cho điện thoại thứ hai.

Nhiều mạng/VPN: thêm `-LanIp 'IPv4_WiFi_cua_may'` vào hai lệnh. Nếu Windows hỏi,
cho phép Docker/Node hoạt động trên mạng riêng của bạn. Không tắt toàn bộ firewall.

## Đăng nhập và demo

Database trên máy mới không tự có tài khoản ELA của máy khác. Đăng ký tài khoản
mới trong ứng dụng. Học liệu đã có sẵn; có thể học từ, lưu từ, ôn, Quiz, IPA và AI.
Không bỏ điều kiện học đủ trước Quiz. Không tạo sẵn điểm/lịch sử hoàn thành giả.

Google/Apple sign-in vẫn là nút demo; đăng ký/đăng nhập email hoạt động qua JWT.
Gmail OTP, Chivox, Gemini cần tài khoản/key hợp lệ, mạng và quota. Nếu dịch vụ ngoài
lỗi, ứng dụng giữ lỗi thật; health UP không chứng minh đã gửi mail/chấm điểm/chat.

## Khởi động lại, kiểm tra và dừng

```powershell
# Xem trạng thái, không in secrets
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-demo.ps1 -Mode Status

# Đổi email/key, giữ nguyên mật khẩu DB và JWT; Enter để giữ giá trị đang có
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-demo.ps1 -Mode Configure

# Dừng đúng project demo, giữ database và file cấu hình
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-demo.ps1 -Mode Stop
```

Sau đổi key, thoát màn theo dõi log bằng Ctrl+C rồi chạy lại lệnh Backend để áp
dụng cấu hình. Ctrl+C ở terminal Backend chỉ dừng xem log, container vẫn chạy;
dùng `-Mode Stop` để dừng dịch vụ. Ctrl+C ở terminal Expo dừng Metro.

Không chạy `docker compose down -v`, không xóa volume hoặc `settings.clixml` để
chữa lỗi. Gặp lỗi schema trên volume đã có, cần sao lưu và kiểm tra migration;
launcher không tự sửa database hoặc tạo lại dữ liệu.

## Nguồn kỹ thuật

- [Docker Compose up và health wait](https://docs.docker.com/reference/cli/docker/compose/up/).
- [PostgreSQL Docker official image và khởi tạo lần đầu](https://hub.docker.com/_/postgres).
- [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/).
- [Biến môi trường Expo và cảnh báo secrets trong EXPO_PUBLIC](https://docs.expo.dev/guides/environment-variables/).
