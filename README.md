# hmgame (hmdz)

Trang tĩnh gồm 82 trò chơi trí tuệ, không cần bước build và không cần máy chủ riêng.

## Đưa lên Vercel

1. Giải nén thư mục này.
2. Cách nhanh nhất: cài Vercel CLI (`npm i -g vercel`), mở terminal trong thư mục rồi chạy `vercel --prod`. Khi được hỏi, chọn không có framework và giữ nguyên thư mục gốc.
3. Hoặc đưa thư mục lên một repo GitHub rồi bấm "Add New Project" trên vercel.com, chọn repo đó, Framework Preset là "Other", không điền Build Command.

Không cần biến môi trường nào.

## Chơi với bạn bè qua mạng

- Ở trang đầu chọn "Bạn bè, qua mạng", gõ tên hiển thị, tạo phòng rồi gửi cho bạn mã phòng 4 chữ cái, hoặc gửi luôn đường dẫn trang khi đang ở trong phòng (dạng `.../#phong-abcd`).
- Không cần tài khoản. Các máy nối thẳng với nhau bằng WebRTC qua thư viện PeerJS (`peerjs.min.js`, giấy phép MIT) và máy chủ ghép nối công cộng miễn phí của PeerJS.
- Dữ liệu phòng nằm trong trình duyệt của chủ phòng, nên chủ phòng phải mở trang suốt ván. Nếu chủ phòng tải lại trang, phòng được khôi phục trong cùng thẻ trình duyệt.
- Một số mạng (công ty, trường học, vài mạng di động) chặn kết nối trực tiếp; khi đó hãy thử mạng khác.
- Lựa chọn của mỗi người được gửi cho chủ phòng dưới dạng dữ liệu thường, nên đây là chỗ chơi vui giữa bạn bè chứ không chống gian lận.

## Tệp

- `index.html`: khung trang, tám trò đầu tiên, điều hướng.
- `games-*.js`: các trò chơi một mình, với máy hoặc với bot.
- `online*.js`: phòng chơi qua mạng và luật của các trò chơi được qua mạng.
- `net.js`: kênh nối trực tiếp dùng khi trang chạy ngoài claude.ai.
- `games.css`: kiểu của các trò.
