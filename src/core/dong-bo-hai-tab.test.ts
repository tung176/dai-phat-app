import { describe, expect, it } from 'vitest'
import { taoBangDemTrongBoNho, type BangDem } from './bang-dem.ts'
import { taoDongBoSheets, type TuyChonDongBo } from './dong-bo-sheets.ts'

interface BanGhi {
  id: string
  ghiChu: string
}

const CAU_HINH = { diaChi: 'https://may-chu.gia/exec', maBiMat: 'ma-gia-de-thu' }

/** Apps Script giả: lưu dòng trong bộ nhớ. Có thể giữ lại câu trả lời của một lệnh kéo để tạo đúng thứ tự thời gian. */
function mayChuGia() {
  const dong = new Map<string, string[]>()
  let giu: { dangCho: () => void; tha: Promise<void> } | undefined
  let soLanKeo = 0
  const fetchGia = (async (_diaChi: unknown, tuy: { body: string }) => {
    const y = JSON.parse(tuy.body) as { action: string; rows?: string[][] }
    if (y.action === 'upsert') {
      for (const d of y.rows!) dong.set(d[0]!, d)
      return new Response(JSON.stringify({ ok: true }))
    }
    soLanKeo += 1
    // Chụp dữ liệu ngay lúc máy chủ đọc; câu trả lời có thể tới tay trình duyệt muộn hơn nhiều.
    const anh = JSON.stringify({ ok: true, rows: [...dong.values()] })
    const g = giu
    giu = undefined
    if (g) {
      g.dangCho()
      await g.tha
    }
    return new Response(anh)
  }) as unknown as typeof fetch

  return {
    fetch: fetchGia,
    dong,
    soLanKeo: () => soLanKeo,
    /** Giữ câu trả lời của lệnh kéo kế tiếp. `daDoc` xong khi máy chủ đã đọc dữ liệu; gọi `tha()` để trả về. */
    giuLanKeoKeTiep() {
      let tha!: () => void
      let dangCho!: () => void
      const daDoc = new Promise<void>((r) => (dangCho = r))
      giu = { dangCho, tha: new Promise<void>((r) => (tha = r)) }
      return { daDoc, tha }
    },
  }
}

/** Khóa dùng chung giữa các "tab", giống navigator.locks trong trình duyệt: mỗi lúc chỉ một việc chạy. */
function khoaChung(): NonNullable<TuyChonDongBo['khoa']> {
  let hang: Promise<unknown> = Promise.resolve()
  return (viec) => {
    const kq = hang.then(viec)
    hang = kq.catch(() => {})
    return kq
  }
}

function moTab(bangDem: BangDem<BanGhi>, may: ReturnType<typeof mayChuGia>, khoa?: TuyChonDongBo['khoa']) {
  const dongBo = taoDongBoSheets({ cauHinh: () => CAU_HINH, fetch: may.fetch, tuDong: false, khoa })
  const bang = dongBo.themBang<BanGhi>({
    tab: 'Thử',
    bangDem,
    sangDong: (b) => [b.id, b.ghiChu],
    tuDong: (d) => ({ id: String(d[0]), ghiChu: String(d[1]) }),
  })
  return { dongBo, bang }
}

const nhip = () => new Promise((r) => setTimeout(r, 5))

describe('đồng bộ khi mở app ở hai tab', () => {
  it('bản tải cũ của tab kia không đè lên thay đổi vừa gửi xong', async () => {
    const may = mayChuGia()
    const bangDem = taoBangDemTrongBoNho<BanGhi>() // hai tab cùng trình duyệt dùng chung IndexedDB
    const khoa = khoaChung()
    const tabA = moTab(bangDem, may, khoa)
    const tabB = moTab(bangDem, may, khoa)
    await tabA.bang.ghi({ id: 'P1', ghiChu: 'còn hiện' })
    await tabA.dongBo.dongBo()

    // Tab B đang tải: máy chủ đã đọc bản cũ nhưng câu trả lời chưa về.
    const giu = may.giuLanKeoKeTiep()
    const luotB = tabB.dongBo.dongBo()
    await giu.daDoc

    // Trong lúc đó chủ tiệm ẩn phiếu ở tab A, tab A đồng bộ.
    await tabA.bang.ghi({ id: 'P1', ghiChu: 'đã ẩn' })
    const luotA = tabA.dongBo.dongBo()
    await nhip()

    giu.tha()
    await Promise.all([luotA, luotB])

    expect(may.dong.get('P1')).toEqual(['P1', 'đã ẩn'])
    expect((await bangDem.lay('P1'))?.ghiChu).toBe('đã ẩn')
  })

  it('một tab: sửa đúng lúc đang tải về thì bản sửa vẫn còn', async () => {
    const may = mayChuGia()
    const bangDem = taoBangDemTrongBoNho<BanGhi>()
    const tab = moTab(bangDem, may)
    await tab.bang.ghi({ id: 'P1', ghiChu: 'còn hiện' })
    await tab.dongBo.dongBo()

    const giu = may.giuLanKeoKeTiep()
    const luot = tab.dongBo.dongBo()
    await giu.daDoc
    await tab.bang.ghi({ id: 'P1', ghiChu: 'đã ẩn' })
    giu.tha()
    await luot

    expect((await bangDem.lay('P1'))?.ghiChu).toBe('đã ẩn')
  })
})

describe('lượt đồng bộ và chữ trạng thái', () => {
  it('gọi nhiều lần khi đang chạy chỉ xếp thêm đúng một lượt', async () => {
    const may = mayChuGia()
    const tab = moTab(taoBangDemTrongBoNho<BanGhi>(), may)
    const giu = may.giuLanKeoKeTiep()
    const dau = tab.dongBo.dongBo()
    await giu.daDoc
    const sau = Array.from({ length: 10 }, () => tab.dongBo.dongBo())
    giu.tha()
    await Promise.all([dau, ...sau])

    expect(may.soLanKeo()).toBe(2)
  })

  it('đã đồng bộ và không còn gì chờ gửi thì tải ngầm vẫn ghi "đã đồng bộ"', async () => {
    const may = mayChuGia()
    const tab = moTab(taoBangDemTrongBoNho<BanGhi>(), may)
    await tab.dongBo.dongBo()

    const giu = may.giuLanKeoKeTiep()
    const luot = tab.dongBo.dongBo()
    await giu.daDoc
    expect(tab.dongBo.trangThai().kieu).toBe('da-dong-bo')
    giu.tha()
    await luot
  })

  it('còn bản ghi chờ gửi thì vẫn báo đang đồng bộ', async () => {
    const may = mayChuGia()
    const tab = moTab(taoBangDemTrongBoNho<BanGhi>(), may)
    await tab.dongBo.dongBo()
    await tab.bang.ghi({ id: 'P1', ghiChu: 'mới' })

    const thay: string[] = []
    tab.dongBo.theoDoi(() => thay.push(tab.dongBo.trangThai().kieu))
    await tab.dongBo.dongBo()

    expect(thay).toContain('dang-gui')
    expect(tab.dongBo.trangThai().kieu).toBe('da-dong-bo')
  })
})
