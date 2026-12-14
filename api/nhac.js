/* Nhạc nền chung của trang hmdz. Ai mở trang cũng đổi được nhạc, không cần mã.
   GET  /api/nhac                -> { track: {url,name,size,t,macDinh} | null }
   POST { type:'blob.generate-client-token', ... } -> cấp vé để trình duyệt tải file thẳng lên kho (thư viện @vercel/blob gọi)
   POST { action:'chot', url }   -> chọn bài vừa tải làm nhạc nền, dọn các bài tải lên cũ
   POST { action:'xoa' }         -> bỏ bài đã tải lên, trang quay về bài mặc định
   Kho Vercel Blob có hai thư mục: mac-dinh/ giữ bài mặc định của trang, nhac/ giữ bài mới nhất được tải lên (và bài đang tải dở).
   Bài mặc định là bài đầu tiên từng được tải lên: khi mac-dinh/ còn trống mà nhac/ có bài thì bài đó được chuyển sang mac-dinh/.
   Chưa có bài nào thì trang phát bản piano có sẵn. */
import { list, del, copy } from '@vercel/blob';
import { handleUpload } from '@vercel/blob/client';

const EXT = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg', wav: 'audio/wav', webm: 'audio/webm', flac: 'audio/flac' };
const TYPES = [...new Set(Object.values(EXT)), 'audio/mp3', 'audio/x-m4a', 'audio/x-wav', 'audio/wave', 'audio/x-flac'];
const MAX = 30 * 1024 * 1024;
const PATH = new RegExp('^nhac/\\d{13}\\.[A-Za-z0-9_-]{1,400}\\.(' + Object.keys(EXT).join('|') + ')$');

class Loi extends Error { constructor(m, status = 400) { super(m); this.status = status; } }
const tra = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'cache-control': 'no-store', ...headers } });

function tenBai(pathname) {
  const m = /^(?:nhac|mac-dinh)\/\d{13}\.([A-Za-z0-9_-]+)\.[a-z0-9]+$/.exec(pathname);
  if (!m) return 'nhạc của trang';
  try { return Buffer.from(m[1], 'base64url').toString('utf8').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80) || 'nhạc của trang'; } catch { return 'nhạc của trang'; }
}
const moiNhat = (a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt);

async function xem() {
  const { blobs } = await list({ limit: 200 });
  const o = p => blobs.filter(b => b.pathname.startsWith(p)).sort(moiNhat);
  const kho = { nhac: o('nhac/'), goc: o('mac-dinh/').reverse(), thua: blobs.filter(b => !b.pathname.startsWith('nhac/') && !b.pathname.startsWith('mac-dinh/')) };
  if (!kho.goc.length && kho.nhac.length) {   /* chưa có bài mặc định: bài đang dùng thành bài mặc định */
    const b = kho.nhac[0], ext = (/\.([a-z0-9]+)$/.exec(b.pathname) || [])[1];
    const c = await copy(b.url, 'mac-dinh/' + b.pathname.slice(5), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: EXT[ext] || 'audio/mpeg' });
    await del(kho.nhac.map(x => x.url));
    kho.goc = [{ url: c.url, pathname: c.pathname, size: b.size, uploadedAt: b.uploadedAt }]; kho.nhac = [];
  }
  return kho;
}
const trangThai = ({ nhac, goc }) => {
  const b = nhac[0] || goc[0];
  return { track: b ? { url: b.url, name: tenBai(b.pathname), size: b.size, t: new Date(b.uploadedAt).getTime(), macDinh: !nhac[0] } : null };
};
/* giữ lại bài mặc định và các bài trong danh sách giu, xoá hết phần còn lại (kể cả file lạ) */
async function don(kho, giu) {
  const bo = [...kho.nhac.filter(b => !giu.includes(b)), ...kho.goc.slice(1), ...kho.thua].map(b => b.url);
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
        return tra({ ok: true, ...trangThai({ nhac: [giu], goc: kho.goc }) });
      }
      if (body.action === 'xoa') {
        await don(kho, []);
        return tra({ ok: true, ...trangThai({ nhac: [], goc: kho.goc }) });
      }
      throw new Loi('Yêu cầu không hợp lệ.');
    } catch (e) {
      const biet = e instanceof Loi;
      if (!biet) console.error(e);
      return tra({ error: biet ? e.message : 'Kho lưu nhạc đang trục trặc. Bạn thử lại sau ít phút nha.' }, biet ? e.status : 500);
    }
  },
};
