# ELA — Local service configuration

Gmail OTP, Gemini và Chivox đã được cấu hình trên máy Windows hiện tại và được gọi qua backend. Không có khóa dịch vụ trong Expo bundle hoặc `EXPO_PUBLIC_*`. Frontend chỉ biết địa chỉ API.

## Cấu hình hiện tại

| Service | Backend setting | Nơi lưu local |
|---|---|---|
| Gemini | `GEMINI_API_KEY` | `.artifacts/gemini-local/api-key.dpapi` |
| Chivox | `CHIVOX_API_KEY` | `.artifacts/chivox-local/api-key.dpapi` |
| Gmail sender | `MAIL_USERNAME` | `.artifacts/mail-local/username.dpapi` |
| Gmail app password | `MAIL_APP_PASSWORD` | `.artifacts/mail-local/app-password.dpapi` |

Các file được mã hóa bằng Windows DPAPI cho tài khoản Windows đang dùng và nằm trong `.artifacts/` đã được Git ignore. Không sao chép chúng vào app hoặc chia sẻ như file cấu hình dùng chung. Biến môi trường process được ưu tiên nếu đã được cung cấp.

## Chạy và cập nhật

Backend đang chạy trong phiên hiện tại. Xem trạng thái bằng:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1 -Mode Status
```

Khi cần chạy lại backend, dùng `scripts/start-local.ps1 -Mode Backend` với LAN IP hiện tại; script kiểm tra cổng trước khi khởi động và tự nạp cấu hình DPAPI. Database, API routes và dịch vụ hiện hữu được giữ nguyên.

Để thay một khóa hoặc cấu hình sau này, chạy secure prompt, ví dụ:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/set-local-service.ps1 -Service Gemini
```

Các lựa chọn khác: `Chivox`, `MailUsername`, `MailAppPassword`. Nội dung nhập được ẩn. Khởi động lại backend sau khi thay cấu hình; không đặt khóa vào tham số lệnh hoặc source. Script giữ bản mã trước trong file `.previous` nếu có.

## Phạm vi đã xác minh

Gemini đã trả structured feedback qua backend cho 5 lượt thật và tạo final report. Chivox đã trả kết quả `REFERENCE` cho audio tham chiếu QA; đây không phải chứng nhận chất lượng giọng đọc hoặc một lượt hoàn thành bài học của người dùng. SMTP/TLS đã xác thực; mã OTP gửi thật đã được nhận và dùng verify/reset/login trên tài khoản QA alias riêng, không thay mật khẩu tài khoản chính.

Giữ nguyên auth, rate limits, idempotent retry, grading policy, availability và dev guards. Lỗi mạng, quota hoặc từ chối từ provider vẫn được hiển thị như lỗi thật; không tạo response/score giả. Chưa cấu hình deployment cloud/production trong nhiệm vụ local này.

Tài liệu provider đã đối chiếu: [Gemini API keys](https://aistudio.google.com/docs/api-key), [Chivox MCP](https://api-portal.cloud.chivox.com/products/mcp-server). Trạng thái kiểm thử và bằng chứng ở [báo cáo targeted finishing](design/v6-1-final/report.md).
