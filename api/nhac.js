/* Nhạc nền chung của trang hmdz.
   GET  /api/nhac                      -> { track: {url,name,size,t} | null, hasCode }
   POST { action:'ma',   code }        -> kiểm tra mã bí mật (lần đầu thì đặt mã)
   POST { type:'blob.generate-client-token', ... } -> cấp vé để trình duyệt tải file thẳng lên kho (thư viện @vercel/blob gọi)
   POST { action:'chot', code, url }   -> chọn bài vừa tải làm nhạc nền, dọn các bài cũ
   POST { action:'xoa',  code }        -> bỏ nhạc đã tải, trang quay về bản piano có sẵn
   File nhạc nằm trong kho Vercel Blob dưới thư mục nhac/. Mã bí mật không lưu ở đâu cả, chỉ lưu dấu vân tay scrypt của nó trong quan-tri/. */
import { list, put, del } from '@vercel/blob';
import { handleUpload } from '@vercel/blob/client';
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';

const EXT = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg', wav: 'audio/wav', webm: 'audio/webm', flac: 'audio/flac' };
const TYPES = [...new Set(Object.values(EXT)), 'audio/mp3', 'audio/x-m4a', 'audio/x-wav', 'audio/wave', 'audio/x-flac'];
const MAX = 30 * 1024 * 1024;
const PATH = new RegExp('^nhac/\\d{13}\\.[A-Za-z0-9_-]{1,400}\\.(' + Object.keys(EXT).join('|') + ')$');

class Loi extends Error { constructor(m, status = 400) { super(m); this.status = status; } }
const tra = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'cache-control': 'no-store', ...headers } });
const nghi = ms => new Promise(r => setTimeout(r, ms));

function tenBai(pathname) {
  const m = /^nhac\/\d{13}\.([A-Za-z0-9_-]+)\.[a-z0-9]+$/.exec(pathname);
  if (!m) return 'nhạc của trang';
  try { return Buffer.from(m[1], 'base64url').toString('utf8').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80) || 'nhạc của trang'; } catch { return 'nhạc của trang'; }
}
const moiNhat = (a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt);

async function xem() {
  const { blobs } = await list({ limit: 200 });
  const nhac = blobs.filter(b => b.pathname.startsWith('nhac/')).sort(moiNhat);
  const ma = blobs.filter(b => b.pathname.startsWith('quan-tri/')).sort(moiNhat).reverse();   /* bản ghi mã cũ nhất là bản có hiệu lực */
  return { nhac, ma };
}
function trangThai({ nhac, ma }) {
  const b = nhac[0];
  return { track: b ? { url: b.url, name: tenBai(b.pathname), size: b.size, t: new Date(b.uploadedAt).getTime() } : null, hasCode: ma.length > 0 };
}

/* Đúng mã thì qua. Chưa ai đặt mã thì mã này thành mã của trang. */
async function soatMa(code, kho) {
  if (typeof code !== 'string' || code.length > 200) throw new Loi('Bạn chưa nhập mã bí mật.');
  if (!kho.ma.length) {
    if (code.length < 8) throw new Loi('Mã bí mật cần ít nhất 8 ký tự.');
    const s = randomBytes(16), h = scryptSync(code, s, 32);
    const b = await put('quan-tri/ma.json', JSON.stringify({ s: s.toString('hex'), h: h.toString('hex'), t: Date.now() }), { access: 'public', addRandomSuffix: true, contentType: 'application/json', cacheControlMaxAge: 60 });
    kho.ma.push({ pathname: b.pathname, url: b.url, uploadedAt: new Date().toISOString() });
    return 'moi';
  }
  let rec;
  try { const r = await fetch(kho.ma[0].url, { cache: 'no-store' }); if (!r.ok) throw 0; rec = await r.json(); } catch { throw new Loi('Chưa đọc được bản ghi mã của trang. Bạn thử lại sau ít phút nha.', 503); }
  const h = scryptSync(code, Buffer.from(String(rec.s), 'hex'), 32), want = Buffer.from(String(rec.h), 'hex');
  if (want.length !== h.length || !timingSafeEqual(h, want)) { await nghi(700); throw new Loi('Mã bí mật chưa đúng.', 403); }
  return 'dung';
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
          onBeforeGenerateToken: async (pathname, clientPayload) => {
            if (!PATH.test(pathname)) throw new Loi('Tên file không hợp lệ.');
            let code; try { code = JSON.parse(clientPayload || '{}').code; } catch { code = null; }
            await soatMa(code, await xem());
            return { allowedContentTypes: TYPES, maximumSizeInBytes: MAX, addRandomSuffix: false, tokenPayload: '' };
          },
        });
        return tra(out);
      }
      if (body.type) throw new Loi('Yêu cầu không hợp lệ.');

      const kho = await xem();
      const kq = await soatMa(body.code, kho);
      if (body.action === 'ma') return tra({ ok: true, moi: kq === 'moi', ...trangThai(kho) });
      if (body.action === 'chot') {
        const giu = kho.nhac.find(b => b.url === body.url);
        if (!giu) throw new Loi('Chưa thấy bài vừa tải trong kho. Bạn tải lại giúp mình nha.', 409);
        const bo = kho.nhac.filter(b => b !== giu).map(b => b.url);
        if (bo.length) await del(bo);
        return tra({ ok: true, ...trangThai({ nhac: [giu], ma: kho.ma }) });
      }
      if (body.action === 'xoa') {
        if (kho.nhac.length) await del(kho.nhac.map(b => b.url));
        return tra({ ok: true, ...trangThai({ nhac: [], ma: kho.ma }) });
      }
      throw new Loi('Yêu cầu không hợp lệ.');
    } catch (e) {
      const biet = e instanceof Loi;
      if (!biet) console.error(e);
      return tra({ error: biet ? e.message : 'Kho lưu nhạc đang trục trặc. Bạn thử lại sau ít phút nha.' }, biet ? e.status : 500);
    }
  },
};
