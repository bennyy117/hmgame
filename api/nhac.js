/* Nhạc nền chung của trang hmdz. Ai mở trang cũng đổi được nhạc, không cần mã.
   GET  /api/nhac                -> { track: {url,name,size,t} | null }
   POST { type:'blob.generate-client-token', ... } -> cấp vé để trình duyệt tải file thẳng lên kho (thư viện @vercel/blob gọi)
   POST { action:'chot', url }   -> chọn bài vừa tải làm nhạc nền, dọn các bài cũ
   POST { action:'xoa' }         -> bỏ nhạc đã tải, trang quay về bản piano có sẵn
   File nhạc nằm trong kho Vercel Blob dưới thư mục nhac/. Kho lúc nào cũng chỉ giữ bài mới nhất (và bài đang tải dở), nên không phình ra được. */
import { list, del } from '@vercel/blob';
import { handleUpload } from '@vercel/blob/client';

const EXT = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg', wav: 'audio/wav', webm: 'audio/webm', flac: 'audio/flac' };
const TYPES = [...new Set(Object.values(EXT)), 'audio/mp3', 'audio/x-m4a', 'audio/x-wav', 'audio/wave', 'audio/x-flac'];
const MAX = 30 * 1024 * 1024;
const PATH = new RegExp('^nhac/\\d{13}\\.[A-Za-z0-9_-]{1,400}\\.(' + Object.keys(EXT).join('|') + ')$');

class Loi extends Error { constructor(m, status = 400) { super(m); this.status = status; } }
const tra = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'cache-control': 'no-store', ...headers } });

function tenBai(pathname) {
  const m = /^nhac\/\d{13}\.([A-Za-z0-9_-]+)\.[a-z0-9]+$/.exec(pathname);
  if (!m) return 'nhạc của trang';
  try { return Buffer.from(m[1], 'base64url').toString('utf8').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80) || 'nhạc của trang'; } catch { return 'nhạc của trang'; }
}
const moiNhat = (a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt);

async function xem() {
  const { blobs } = await list({ limit: 200 });
  return { nhac: blobs.filter(b => b.pathname.startsWith('nhac/')).sort(moiNhat), thua: blobs.filter(b => !b.pathname.startsWith('nhac/')) };
}
const trangThai = ({ nhac }) => {
  const b = nhac[0];
  return { track: b ? { url: b.url, name: tenBai(b.pathname), size: b.size, t: new Date(b.uploadedAt).getTime() } : null };
};
/* giữ lại các bài trong danh sách giu, xoá hết phần còn lại (kể cả file lạ ngoài thư mục nhac/) */
async function don(kho, giu) {
  const bo = [...kho.nhac.filter(b => !giu.includes(b)), ...kho.thua].map(b => b.url);
  if (bo.length) await del(bo);
}

export default {
  async fetch(request) {
    try {
      if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Loi('Trang chưa được nối với kho lưu nhạc.', 503);
      if (request.method === 'GET') return tra(trangThai(await xem()), 200, { 'cache-control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=60' });
      if (request.method !== 'POST') throw new Loi('Không hỗ trợ.', 405);
      let body; try { body = await request.json(); } catch { throw new Loi('Yêu cầu không hợp lệ.'); }
      if (!body || typeof body !== 'object') throw new Loi('Yêu cầu không hợp lệ.');

      if (body.type === 'blob.generate-client-token') {
        const out = await handleUpload({
          body, request,
          onBeforeGenerateToken: async pathname => {
            if (!PATH.test(pathname)) throw new Loi('Tên file không hợp lệ.');
            const kho = await xem();
            await don(kho, kho.nhac.slice(0, 1));   /* chỉ để lại bài đang dùng trước khi nhận bài mới */
            return { allowedContentTypes: TYPES, maximumSizeInBytes: MAX, addRandomSuffix: false, tokenPayload: '' };
          },
        });
        return tra(out);
      }
      if (body.type) throw new Loi('Yêu cầu không hợp lệ.');

      const kho = await xem();
      if (body.action === 'chot') {
        const giu = kho.nhac.find(b => b.url === body.url);
        if (!giu) throw new Loi('Chưa thấy bài vừa tải trong kho. Bạn tải lại giúp mình nha.', 409);
        await don(kho, [giu]);
        return tra({ ok: true, ...trangThai({ nhac: [giu] }) });
      }
      if (body.action === 'xoa') {
        await don(kho, []);
        return tra({ ok: true, ...trangThai({ nhac: [] }) });
      }
      throw new Loi('Yêu cầu không hợp lệ.');
    } catch (e) {
      const biet = e instanceof Loi;
      if (!biet) console.error(e);
      return tra({ error: biet ? e.message : 'Kho lưu nhạc đang trục trặc. Bạn thử lại sau ít phút nha.' }, biet ? e.status : 500);
    }
  },
};
