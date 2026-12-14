# hmdz

Trang tĩnh gồm 82 trò chơi trí tuệ, không cần bước build và không cần máy chủ riêng.

## Đưa lên Vercel

1. Giải nén thư mục này.
2. Cách nhanh nhất: cài Vercel CLI (`npm i -g vercel`), mở terminal trong thư mục rồi chạy `vercel --prod`. Khi được hỏi, chọn không có framework và giữ nguyên thư mục gốc.
3. Hoặc đưa thư mục lên một repo GitHub rồi bấm "Add New Project" trên vercel.com, chọn repo đó, Framework Preset là "Other", không điền Build Command.

Không cần biến môi trường nào.

## Chơi với bạn bè qua mạng

- Ở trang đầu chọn "Bạn bè, qua mạng", gõ tên hiển thị, tạo phòng rồi gửi cho bạn mã phòng 4 chữ cái, hoặc gửi luôn đường dẫn trang khi đang ở trong phòng (dạng `.../#phong-abcd`).
- Không cần tài khoản. Chủ phòng giữ dữ liệu phòng trong trình duyệt; các máy trao đổi tin qua vài trạm chuyển tiếp MQTT công cộng bằng WebSocket (mã trong `net.js`, không dùng thư viện ngoài), nên Wi-Fi hay mạng di động đều chơi được.
- Dữ liệu phòng nằm trong trình duyệt của chủ phòng, nên chủ phòng phải mở trang suốt ván. Nếu chủ phòng tải lại trang, phòng được khôi phục trong cùng thẻ trình duyệt.
- Một số mạng (công ty, trường học, vài mạng di động) chặn kết nối trực tiếp; khi đó hãy thử mạng khác.
- Lựa chọn của mỗi người được gửi cho chủ phòng dưới dạng dữ liệu thường, nên đây là chỗ chơi vui giữa bạn bè chứ không chống gian lận.

## Tệp

- `index.html`: khung trang, tám trò đầu tiên, điều hướng.
- `games-*.js`: các trò chơi một mình, với máy hoặc với bot.
- `online*.js`: phòng chơi qua mạng và luật của các trò chơi được qua mạng.
- `net.js`: kênh nối trực tiếp dùng khi trang chạy ngoài claude.ai.
- `games.css`: kiểu của các trò.

## Âm thanh

Nhạc nền là giai điệu hmdz tự soạn, phát bằng 21 nốt đàn thu sẵn trong thư mục `piano/`.
Các nốt này lấy từ bộ Salamander Grand Piano của Alexander Holm (đàn Yamaha C5),
giấy phép CC BY 3.0: https://creativecommons.org/licenses/by/3.0/

## Nhạc nền chung của trang

Trong hộp "Đổi nhạc", ai mở trang cũng có thể tải một file nhạc (mp3, m4a, aac, ogg, wav, webm, flac; tối đa 30 MB) lên làm nhạc nền cho mọi người. Không cần mã hay tài khoản.

- File được lưu trong kho Vercel Blob nối với dự án (biến môi trường `BLOB_READ_WRITE_TOKEN`), thư mục `nhac/`. Hàm `api/nhac.js` cấp vé tải và báo bài đang dùng; `tai-len.js` là thư viện `@vercel/blob/client` đóng gói sẵn cho trình duyệt.
- Bài mặc định của trang là bài đầu tiên từng được tải lên; nó nằm trong thư mục `mac-dinh/` của kho. Bài tải lên sau nằm trong `nhac/` và chỉ giữ bài mới nhất.
- Nút "Reset mặc định" bỏ bài tải lên sau và đưa trang về bài mặc định.
- Muốn đổi bài mặc định: vào Vercel, mục Storage, mở kho `hmgame-nhac`, xoá file trong `mac-dinh/`; bài được tải lên kế tiếp sẽ thành bài mặc định mới.
- Kho trống hẳn thì trang phát bản piano có sẵn.
