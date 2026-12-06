# GoViet — Hệ thống đặt vé xe khách

Ứng dụng gồm website cho hành khách, trang quản trị và API đặt vé. Người dùng tìm lịch chạy, chọn ghế, giữ chỗ, gửi xác nhận thanh toán và tra cứu vé. Quản trị viên quản lý danh mục, lịch trình, sơ đồ ghế, đơn hàng, đánh giá và yêu cầu hỗ trợ.

## Công nghệ

| Thành phần           | Công nghệ                                                                |
| -------------------- | ------------------------------------------------------------------------ |
| Giao diện            | React 19, TypeScript, React Router 7                                     |
| Công cụ phát triển   | Vite / Rolldown, ESLint                                                  |
| Giao diện và biểu đồ | CSS Modules, Bootstrap, Tailwind CSS, Be Vietnam Pro, Lucide, Recharts, SweetAlert2      |
| Gọi API              | Axios, Fetch                                                             |
| Backend              | Node.js, Express 5                                                       |
| Cơ sở dữ liệu        | MongoDB, Mongoose; transaction trên replica set / Atlas                  |
| Tài khoản            | JWT, bcryptjs, OTP qua SMTP / Nodemailer                                 |
| Chatbot              | Gemini API khi được cấu hình; bộ xử lý dự phòng theo quy tắc             |
| Ảnh và email bổ sung | Cloudinary, EmailJS, có thể cấu hình riêng                               |
| Kiểm thử             | Node Test Runner, MongoDB Memory Server replica set, Playwright / Chrome |

## Chức năng

- Tìm chuyến từ **lịch trình**, lọc điểm đi/đến, ngày, nhà xe, loại xe và giá; hiển thị số ghế còn trống từ sơ đồ ghế.
- Mỗi yêu cầu đặt từ **1–4 ghế**, kiểm tra thông tin hành khách, giờ khởi hành, trạng thái nhà xe/xe và giá vé tại server.
- Giữ ghế có thời hạn; cập nhật vé, thanh toán và đơn hàng trong cùng một transaction.
- Khôi phục bước thanh toán khi tải lại trang; mã yêu cầu giúp tránh tạo đơn trùng khi gửi lại.
- Thanh toán chuyển khoản/QR và **đối chiếu thủ công bởi admin**. Bấm “Tôi đã thanh toán” chỉ gửi yêu cầu kiểm tra; vé được xác nhận sau khi admin duyệt.
- Tra cứu bằng **mã vé + số điện thoại**; xem/in vé đã được xác nhận; hủy yêu cầu chưa được duyệt và trả ghế.
- Quản trị lịch xe có kiểm tra trùng khoảng thời gian, kể cả chuyến qua đêm. Lịch mới tự có sơ đồ ghế theo số ghế của xe.
- Khóa thay đổi lịch quan trọng khi có vé còn hiệu lực; chặn ghi đè sơ đồ đang có ghế được giữ/đặt và chặn xóa dữ liệu đang được tham chiếu.
- Dashboard dùng dữ liệu đơn hàng; xuất CSV; lưu chính sách vào database; duyệt đánh giá và xử lý yêu cầu liên hệ.
- Trang chi tiết riêng cho nhà xe, bến xe, tuyến đường, ưu đãi; cẩm nang, điểm đến và thông tin hỗ trợ có đường dẫn đọc được.

- Font Be Vietnam Pro được phục vụ cùng ứng dụng (hỗ trợ tiếng Việt); loading trang có nhận diện GoViet, skeleton thẻ/danh sách và hỗ trợ tùy chọn giảm chuyển động.
- Phân trang dùng chung ở client và admin: thẻ 6 mục/trang, 3 cột trên máy tính; bảng và danh sách ngang 10 mục/trang. Tìm kiếm/lọc trên toàn bộ dữ liệu, tự về trang đầu khi đổi bộ lọc và điều chỉnh trang khi xóa mục cuối. Cẩm nang trang chủ tự chuyển mỗi 3 giây.

## Cấu trúc

```text
client/
  src/api/          Cấu hình API, xác thực, HTTP client
  src/components/   Thành phần giao diện và màn hình quản trị
  src/pages/        Trang người dùng, tìm chuyến, thanh toán, nội dung
  src/data/         Nội dung cẩm nang và hướng dẫn sử dụng
  src/routes/       Định tuyến, tải trang theo nhu cầu
  src/styles/       CSS và CSS Modules
server/
  index.js          Khởi tạo Express, middleware, lịch thu hồi ghế
  routes/           API tài khoản, quản trị, đặt vé, chatbot
  services/         Transaction đặt vé, lịch xe, validate, email
  models/           Mongoose models và index
  chat/             Hội thoại, công cụ tra cứu, bản nháp đặt vé
  scripts/          Tạo admin, dữ liệu demo, kiểm tra/migrate dữ liệu
  tests/            Kiểm thử nghiệp vụ và API
  db.json           Bản dữ liệu cũ dùng để tham khảo/migrate
```

## Yêu cầu và cài đặt

- Node.js **22.12+** và npm.
- MongoDB Atlas hoặc MongoDB chạy dưới dạng **replica set**. MongoDB standalone không hỗ trợ transaction đặt vé của ứng dụng.
- Chrome để chạy kiểm thử trình duyệt; không cần Chrome khi chỉ chạy ứng dụng.

Tại thư mục gốc:

```powershell
npm --prefix server ci
npm --prefix client ci
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

Chỉ chạy lệnh sao chép khi chưa có `.env`; giữ cấu hình hiện có nếu đã thiết lập.

Sửa `server/.env`:

```dotenv
PORT=8080
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@YOUR_CLUSTER/vivutoday?retryWrites=true&w=majority
MONGODB_DB_NAME=vivutoday
JWT_SECRET=REPLACE_WITH_A_LONG_RANDOM_SECRET
CLIENT_ORIGIN=http://localhost:5173
HOLD_TIMEOUT_MINUTES=10
OTP_DEV_MODE=false
```

Tạo khóa JWT ngẫu nhiên bằng `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. Không commit `.env`; mọi biến `VITE_*` sẽ xuất hiện trong mã trình duyệt, không đặt khóa bí mật vào các biến này.

`client/.env` chỉ cần:

```dotenv
VITE_API_BASE_URL=http://localhost:8080
```

Chạy hai terminal:

```powershell
# Terminal 1 — API
npm --prefix server start

# Terminal 2 — website
npm --prefix client run dev
```

Mở địa chỉ Vite hiển thị, mặc định `http://localhost:5173`. API có `GET /health` để kiểm tra kết nối database. Dùng Express API; chế độ json-server cũ đã được loại bỏ để các quy tắc đặt vé luôn được thực thi.

## Tạo tài khoản quản trị và dữ liệu

Điền `ADMIN_EMAIL`, `ADMIN_PHONE`, `ADMIN_PASSWORD` trong `server/.env`, sau đó:

```powershell
npm --prefix server run admin:create
```

Script tạo tài khoản mới và từ chối nếu email/số điện thoại đã tồn tại. Xóa `ADMIN_PASSWORD` khỏi `.env` sau khi tạo. Đăng nhập bằng mật khẩu rồi mở `/admin`.

Thứ tự nhập dữ liệu: **bến xe → nhà xe → xe → tuyến đường → lịch trình**. Lịch trình mới tự tạo sơ đồ ghế; chỉnh lại loại/vị trí ghế trước khi bắt đầu nhận đặt vé. Cấu hình phương thức thanh toán với QR hoặc ngân hàng, số tài khoản, người nhận và hướng dẫn thanh toán.

Để thử dữ liệu riêng, đặt `MONGODB_DB_NAME=vivutoday_demo` rồi chạy:

```powershell
npm --prefix server run seed
```

Script chỉ chạy với database có tên kết thúc bằng `_demo`, thêm danh mục mở rộng và lịch cho 14 ngày tới, không ghi đè danh mục hiện có và không sửa `db.json`. Dữ liệu này được ghi rõ là demo; không dùng như lịch chạy/địa chỉ/giá bán thật.

`db.json` cũ có các lịch đã qua ngày khởi hành. Chúng không được đưa vào kết quả tìm chuyến mới. Kiểm tra dữ liệu trước khi nhập:

```powershell
# Đọc bản JSON, không thay đổi dữ liệu
npm --prefix server run audit:data

# Đọc MongoDB đã cấu hình, không thay đổi dữ liệu
npm --prefix server run audit:data -- --mongo
```

Các lệnh `migrate:users` và `migrate:all` vẫn được giữ để nhập bản JSON cũ. **Migrate có ghi/cập nhật database**; sao lưu và chọn đúng database trước khi chạy. Không migrate lại dữ liệu vé cũ lên database đang nhận đặt vé vì có thể ghi đè trạng thái vận hành.

## OTP, ảnh và chatbot

Để gửi OTP thật, cấu hình `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`. Mã có hiệu lực 5 phút, giới hạn số lần thử và giới hạn tần suất API. Khi chưa có SMTP, API không giả vờ đã gửi mã. Chỉ ở môi trường phát triển có thể đặt `OTP_DEV_MODE=true` để nhận mã thử; chế độ này không hoạt động khi `NODE_ENV=production`.

Upload ảnh dùng Cloudinary khi có `VITE_CLOUDINARY_CLOUD_NAME` và `VITE_CLOUDINARY_UPLOAD_PRESET`; các trường URL ảnh vẫn dùng được khi không cấu hình upload. Email cảm ơn qua EmailJS là tùy chọn, cần ba biến `VITE_EMAILJS_*` trong file mẫu.

Đặt `GEMINI_API_KEY` ở **server** nếu muốn dùng Gemini. Khi không có khóa, chatbot sử dụng bộ xử lý dự phòng. Luồng xác nhận đặt vé qua chatbot dùng chung dịch vụ transaction với giao diện đặt vé; chatbot không thể bỏ qua kiểm tra giá, thời hạn hoặc tranh chấp ghế.

## Quy tắc giữ ghế và trạng thái

```text
pending_payment ── gửi yêu cầu kiểm tra ──> waiting_confirmation ── admin duyệt ──> paid
       │                                          │
       ├── hết thời hạn ──> expired                └── admin từ chối / khách hủy ──> cancelled
       └── khách hủy ─────> cancelled
```

MongoDB kiểm tra **tất cả ghế yêu cầu vẫn còn trống ngay khi ghi**. Nếu có ghế bị giữ trước, toàn bộ yêu cầu bị từ chối với HTTP `409`. Ghế, vé, thanh toán và đơn hàng được commit/rollback cùng nhau. Không dùng biến khóa trong bộ nhớ Node để quyết định ai sở hữu ghế. Cơ chế dựa trên [atomic writes và transaction của MongoDB](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/).

Thu hồi vé giữ chỗ hết hạn chạy định kỳ 30 giây và trước các thao tác cần kiểm tra tình trạng ghế. Vé chờ đối chiếu giữ ghế đến khi được duyệt, từ chối hoặc hủy; admin cần xử lý hàng đợi này. Các thao tác chỉ cập nhật ghế thuộc đúng vé, tránh vé cũ thu hồi ghế của người đặt sau.

API quản trị yêu cầu JWT và vai trò admin. Người đặt chưa đăng nhập có quyền thao tác vé thông qua token riêng của lần đặt; có thể khôi phục quyền truy cập bằng mã vé và số điện thoại. Không công khai mã vé, token hoặc thông tin hành khách.

## Kiểm thử

```powershell
npm --prefix client run lint
npm --prefix client run build
npm --prefix server test
npm --prefix server run test:smoke
```

`test:smoke` cần build client trước và Chrome được cài sẵn. Nếu dùng Playwright Chromium thay Chrome, đổi cấu hình launcher trong `server/scripts/smoke.js` phù hợp môi trường.

Các bài test tạo **database replica set tạm thời**, không kết nối database vận hành. Lần đầu MongoDB Memory Server có thể tải binary MongoDB, cần Internet. Bài kiểm tra bao gồm:

- 20 yêu cầu đồng thời cho cùng một ghế; nhóm ghế giao nhau; không mất trạng thái ghế khác.
- Giá bị sửa, thông tin hành khách sai, ghế trùng, số lượng vượt giới hạn.
- Rollback khi ghi đơn hàng thất bại; gửi lại yêu cầu; chuyển trạng thái lặp lại.
- Hết hạn giữ chỗ, xác nhận muộn, quyền truy cập, che khóa nhà cung cấp, duyệt đánh giá.
- Xếp lịch trùng xe đồng thời, tự tạo sơ đồ ghế, thu hồi token sau đổi mật khẩu, giới hạn thử OTP.
- Trình duyệt: tìm chuyến → chọn ghế → giữ chỗ → yêu cầu thanh toán → admin duyệt → tra cứu; trang nội dung, liên hệ và quản trị.

Ảnh kiểm tra desktop/mobile được lưu tại `artifacts/`, được bỏ qua bởi Git.

## Triển khai và các kết nối còn cần cấu hình

Build client tạo `client/dist`. Hosting SPA phải chuyển các đường dẫn ứng dụng về `index.html`. Cấu hình `VITE_API_BASE_URL` đúng địa chỉ API **trước khi build**, cho API chạy bằng Node.js và đặt `CLIENT_ORIGIN` đúng tên miền website.

Các index duy nhất bảo vệ mã bản ghi, sơ đồ theo lịch và mã yêu cầu đặt vé. Với database cũ, kiểm tra dữ liệu trùng và trạng thái index trước khi nhận đặt vé. Chạy HTTPS và đặt `NODE_ENV=production` cùng `JWT_SECRET` riêng.

Ứng dụng hiện **chưa tích hợp webhook của MoMo/VNPay/ZaloPay hoặc hoàn tiền tự động**. Việc duyệt giao dịch là thao tác của admin sau khi đối chiếu thực tế. OTP/email/ảnh cần tài khoản dịch vụ do đơn vị vận hành cấu hình. Danh mục, lịch chạy, tài khoản nhận tiền và điều kiện của nhà xe cần được cập nhật bằng dữ liệu có quyền sử dụng trước khi mở bán; các trang hướng dẫn không thay thế thỏa thuận vận chuyển riêng của nhà xe.

## Chạy local nhanh với database demo riêng

```powershell
npm --prefix server run dev:local
```

Lệnh này bật MongoDB replica set tại `127.0.0.1:27017`, API tại `8080` và website tại `http://localhost:5173`. Cần các cổng này đang trống. Dữ liệu demo được lưu trong `artifacts/mongo-local`, gồm lịch cho 14 ngày tới và phương thức thanh toán thử nghiệm không chuyển tiền thật. Lần đầu có thể cần Internet để tải binary MongoDB.

Tài khoản quản trị chỉ dùng local: `admin@vivutoday.local` / `VivuLocal@2026!`. OTP thử nghiệm được bật cho môi trường này. Không dùng tài khoản hoặc cấu hình demo để triển khai công khai. Dừng bằng Ctrl+C khi chạy trong terminal. Lệnh không sửa `db.json` hoặc kết nối database vận hành; chỉ tạo `server/.env` nếu file chưa có.

## Khởi tạo trước khi test (checklist)

1. Cài phụ thuộc và tạo file môi trường (chỉ khi chưa có):

   ```powershell
   npm --prefix server ci
   npm --prefix client ci
   Copy-Item server/.env.example server/.env -ErrorAction SilentlyContinue
   Copy-Item client/.env.example client/.env -ErrorAction SilentlyContinue
   ```

2. Điền `MONGODB_URI` (Atlas hoặc MongoDB replica set) và `JWT_SECRET` trong `server/.env`.

3. Nạp dữ liệu demo vào database có tên kết thúc bằng `_demo`:

   ```powershell
   npm --prefix server run seed
   ```

   Script in ra số lượng bản ghi theo từng collection. Chạy lại nhiều lần vẫn an toàn: chỉ thêm bản ghi chưa có, không ghi đè ghế/đơn đang dùng.

4. Tạo tài khoản quản trị (một lần): điền `ADMIN_EMAIL`, `ADMIN_PHONE`, `ADMIN_PASSWORD` trong `server/.env` rồi `npm --prefix server run admin:create`.

5. Chạy API và website ở hai terminal:

   ```powershell
   npm --prefix server start
   npm --prefix client run dev
   ```

6. Mở `http://localhost:5173` để test giao diện khách và `/admin` để test quản trị.

Nếu muốn tất cả trong một lệnh, dùng `npm --prefix server run dev:local` ở mục dưới — lệnh này tự tạo replica set, seed demo và mở sẵn website.

## Bộ dữ liệu trải nghiệm mở rộng

`npm --prefix server run seed` (các alias `seed:demo`, `seed:showcase` trỏ về cùng một script) tạo bộ dữ liệu phong phú trong database `_demo`: 32 nhà xe, 32 bến xe ở nhiều tỉnh thành, 104 xe, 52 tuyến hai chiều, hơn 1.500 lịch chạy gồm 14 ngày sắp tới và lịch sử gần đây. Bộ dữ liệu còn có hơn 500 vé/đơn/thanh toán, 60 tài khoản khách hàng, 240 đánh giá, 48 yêu cầu hỗ trợ và 3 banner.

Các giá, địa chỉ, tiện nghi, phân công nhà xe và giao dịch là dữ liệu mô phỏng để kiểm tra giao diện. Seed chỉ thêm bản ghi chưa có; không ghi đè chỗ đã được người dùng giữ/đặt. Các bản ghi cũ đang có trong database được giữ nguyên nên tổng số có thể lớn hơn. Lần chạy local tiếp theo tự bổ sung lịch còn thiếu.

Logo và banner GoViet được lưu tại `client/src/assets/img/goviet-logo.webp` và `goviet-banner.png`. Các ảnh minh họa cho dữ liệu demo nằm trong `client/public/demo-assets`, hoạt động cả khi chạy Vite lẫn sau khi build. Footer được dựng theo ảnh tham chiếu của dự án; thông tin doanh nghiệp và liên hệ trong mẫu cần được thay bằng thông tin của đơn vị vận hành khi sử dụng thực tế.

Tài khoản khách demo để thử hồ sơ cá nhân: `guest1@example.com` / `GoVietDemo@2026!` (chỉ có trong database demo). Các tài khoản `guest2@example.com` đến `guest60@example.com` cùng mật khẩu thử nghiệm; một số được khóa/tạm ngưng để kiểm tra giao diện quản trị.
