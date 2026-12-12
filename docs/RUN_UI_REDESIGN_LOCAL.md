# Chạy nhánh giao diện mới trên máy hiện tại

Nhánh `feature/ui-redesign` kế thừa master `277effc`. Không dùng mặc định
`start-local.ps1 -Mode All` của máy khác: lệnh đó chuẩn bị cluster test riêng.
Launcher dưới đây dùng PostgreSQL đã có, không tạo DB, không migration hoặc seed.

## Terminal Backend

```powershell
Set-Location 'D:\My Project\Project 6 - Mobile\English Learning App'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File '.\scripts\start-redesign.ps1' -Mode Backend
```

Nhập tài khoản/mật khẩu PostgreSQL hiện có, địa chỉ Gmail gửi OTP và Gmail App
Password. Gemini/Chivox được lấy từ biến môi trường hoặc file DPAPI cũ; chỉ hỏi key
khi chưa có. Không nhập tài khoản ELA vào ô tài khoản PostgreSQL. Đăng nhập ELA ở app.
DB mặc định `english_learning_db`, cổng `5432`; nếu DB thực tế khác, truyền
`-Database 'ten_db_dang_dung' -DbPort 5432`. Cần PostgreSQL 18 và schema hiện có.

JWT dùng đúng biến `AUTH_JWT_SECRET`, ưu tiên biến môi trường hiện có. Khi thiếu,
launcher tạo key local một lần và lưu ciphertext theo tài khoản Windows trong
`.artifacts/local-launch/auth-jwt.dpapi` đã được Git ignore. Lần đầu cần đăng nhập lại.
Không chia sẻ file mã hóa; không gửi key/mật khẩu vào chat hoặc commit vào Git.
Những giá trị nhập mới khác chỉ nằm trong tiến trình. Nếu muốn lưu riêng key dịch vụ,
dùng `scripts/set-local-service.ps1 -Service Gemini`, `Chivox`, `MailUsername` hoặc
`MailAppPassword`, rồi chạy lại Backend.

## Terminal Expo

```powershell
Set-Location 'D:\My Project\Project 6 - Mobile\English Learning App'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File '.\scripts\start-redesign.ps1' -Mode Expo
```

Launcher chọn IPv4 của kết nối có gateway. Nếu có nhiều mạng/VPN, thêm
`-LanIp 'IPv4_WiFi_cua_may'` cho cả hai lệnh. IP không bị cố định vào source.
iPhone và máy tính cùng Wi-Fi; mở Camera quét QR rồi mở Expo Go. Dùng cùng Metro
cho Android: chạy máy ảo rồi nhấn `a` ở terminal Expo. Không chạy hai Metro trùng cổng.
Phiên có Backend/Expo cũ: dùng Ctrl+C trong đúng terminal đó trước khi chạy lại.

## Kiểm tra

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File '.\scripts\start-redesign.ps1' -Mode Status
Invoke-RestMethod 'http://127.0.0.1:8080/api/v1/health'
```

Trên Safari iPhone mở `http://IPv4_WiFi_cua_may:8080/api/v1/health`, phải trả
`{"status":"UP"}`. Nếu Windows hỏi quyền mạng, cho phép đúng Java/Node ở mạng riêng
của bạn. Không tắt firewall toàn bộ. Google/Apple sign-in vẫn là nút demo.
Chivox/Gemini chạy qua Backend; không cần Python/OpenPronounce/E2E-GOP/Kokoro runtime.
Không đặt key trong biến `EXPO_PUBLIC_*` ([tài liệu Expo](https://docs.expo.dev/guides/environment-variables/)).

Lệnh này chỉ khởi chạy dịch vụ; không tự chạy lại 72 test case hoặc thay số liệu CSV.

## Kết quả kiểm tra trên máy này, 11/12/2026

- Nhánh đã lấy: `feature/ui-redesign`, commit `cc35154`.
- TypeScript và ESLint: đạt.
- Maven `-DskipTests package` với Java 21: đạt; không chạy lại test nghiệp vụ.
- Expo export iOS, Android và Web, một worker: đạt.
- Launcher PowerShell: cú pháp hợp lệ; Status nhận PostgreSQL đang nghe cổng 5432
  và Wi-Fi `192.168.1.90`. Địa chỉ này chỉ ghi nhận ở thời điểm kiểm tra.
- Backend chưa chạy kết nối DB thật trong lượt này vì cần nhập DB credentials
  và Gmail App Password. Chưa kiểm thử iPhone/Android hoặc provider thật sau đổi UI.
- Không migration DB, không tạo database, không commit/push; master giữ nguyên.
