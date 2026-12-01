import { describe, expect, it } from 'vitest'
import { cacNamBaoCao, chuaThuTheoKy, khachTheoThang, thuTungThang } from './bao-cao-nam.ts'
import type { Phieu } from './types.ts'

let dem = 0
function phieu(o: {
  khach?: string
  nhan?: Phieu['nhan']
  ngayNhan: string
  ngayTra?: string
  tien?: number
  daXoa?: boolean
}): Phieu {
  dem += 1
  const nhan = o.nhan ?? 'Đã trả'
  const khach = o.khach ?? 'K1'
  return {
    id: `P${dem}`,
    khachId: khach,
    khach: { id: khach, ten: 'Khách giả', tenHienThi: 'Khách giả' },
    ngayNhan: o.ngayNhan,
    moTa: 'đồ giả',
    ...(o.tien !== undefined ? { tongTien: o.tien } : {}),
    ...(nhan === 'Đã trả' ? { ngayTra: o.ngayTra ?? o.ngayNhan, phuongThuc: 'tien-mat' as const } : {}),
    trangThai: nhan === 'Đã hủy' ? 'da-huy' : nhan === 'Đã trả' ? 'da-tra' : 'chua-thanh-toan',
    nhan,
    ...(o.daXoa ? { daXoa: true } : {}),
  }
}

describe('chưa thu theo kỳ', () => {
  it('lọc theo ngày nhận, gồm hai đầu; phiếu chưa tính tiền chỉ đếm, bỏ phiếu trả, hủy, xóa', () => {
    const ds = [
      phieu({ nhan: 'Chờ trả khách', ngayNhan: '2026-10-01', tien: 100 }),
      phieu({ nhan: 'Chờ trả khách', ngayNhan: '2026-10-31', tien: 50 }),
      phieu({ nhan: 'Chưa tính tiền', ngayNhan: '2026-10-15' }),
      phieu({ nhan: 'Chờ trả khách', ngayNhan: '2026-09-30', tien: 999 }),
      phieu({ nhan: 'Chờ trả khách', ngayNhan: '2026-11-01', tien: 999 }),
      phieu({ ngayNhan: '2026-10-02', tien: 999 }),
      phieu({ nhan: 'Đã hủy', ngayNhan: '2026-10-02', tien: 999 }),
      phieu({ nhan: 'Chờ trả khách', ngayNhan: '2026-10-02', tien: 999, daXoa: true }),
    ]
    expect(chuaThuTheoKy(ds, { tuNgay: '2026-10-01', denNgay: '2026-10-31' })).toEqual({
      soPhieu: 2,
      tongTien: 150,
      chuaTinhTien: 1,
    })
  })
})

describe('thu từng tháng', () => {
  it('đủ 12 tháng, tính theo ngày trả', () => {
    const kq = thuTungThang(
      [
        phieu({ ngayNhan: '2026-01-31', ngayTra: '2026-02-01', tien: 70 }),
        phieu({ ngayNhan: '2026-12-31', tien: 30 }),
        phieu({ ngayNhan: '2025-02-01', tien: 999 }),
      ],
      2026,
    )
    expect(kq).toHaveLength(12)
    expect(kq.map((t) => t.tongTien)).toEqual([0, 70, 0, 0, 0, 0, 0, 0, 0, 0, 0, 30])
    expect(kq[1]).toMatchObject({ thang: '2026-02', soPhieu: 1 })
  })
})

describe('các năm của báo cáo', () => {
  it('lấy từ ngày nhận và ngày trả, luôn có năm hiện tại, tăng dần', () => {
    const ds = [phieu({ ngayNhan: '', ngayTra: '2025-11-02', tien: 1 })]
    expect(cacNamBaoCao(ds, '2027-01-05')).toEqual([2025, 2027])
  })
})

describe('khách từng tháng', () => {
  it('khách mới ở tháng đầu tiên, các tháng sau là khách cũ quay lại; nhiều phiếu một tháng đếm một', () => {
    const kq = khachTheoThang(
      [
        phieu({ ngayNhan: '2026-01-05', tien: 1 }),
        phieu({ ngayNhan: '2026-01-20', tien: 1 }),
        phieu({ ngayNhan: '2026-02-10', tien: 1 }),
        phieu({ khach: 'K2', ngayNhan: '2026-02-11', tien: 1 }),
      ],
      2026,
      '2026-03-01',
    )
    expect(kq[0]).toMatchObject({ moi: 1, quayLai: 0 })
    expect(kq[1]).toMatchObject({ moi: 1, quayLai: 1, thangTruoc: 1, giuLai: 1 })
  })

  it('rời đi: quay lại đúng ngày thứ 90 thì chưa rời, ngày thứ 91 thì đã rời ở ngày thứ 90', () => {
    // 01/01 + 90 ngày = 01/04.
    const dung = khachTheoThang(
      [phieu({ ngayNhan: '2026-01-01', tien: 1 }), phieu({ ngayNhan: '2026-04-01', tien: 1 })],
      2026,
      '2026-04-02',
    )
    expect(dung.map((t) => t.roiDi).slice(0, 4)).toEqual([0, 0, 0, 0])
    const tre = khachTheoThang(
      [phieu({ ngayNhan: '2026-01-01', tien: 1 }), phieu({ ngayNhan: '2026-04-02', tien: 1 })],
      2026,
      '2026-04-03',
    )
    expect(tre[3]).toMatchObject({ roiDi: 1, quayLai: 1 })
  })

  it('chưa hết ngày thứ 90 thì chưa tính rời; qua ngày đó mới tính', () => {
    const ds = [phieu({ ngayNhan: '2026-01-01', tien: 1 })]
    expect(khachTheoThang(ds, 2026, '2026-04-01')[3]!.roiDi).toBe(0)
    expect(khachTheoThang(ds, 2026, '2026-04-02')[3]!.roiDi).toBe(1)
  })

  it('thiếu ngày nhận thì dùng ngày trả; bỏ phiếu hủy và xóa; tính cả khách từ năm trước', () => {
    const kq = khachTheoThang(
      [
        phieu({ ngayNhan: '', ngayTra: '2025-12-20', tien: 1 }),
        phieu({ ngayNhan: '2026-01-10', tien: 1 }),
        phieu({ khach: 'K2', nhan: 'Đã hủy', ngayNhan: '2026-01-10' }),
        phieu({ khach: 'K3', ngayNhan: '2026-01-10', tien: 1, daXoa: true }),
      ],
      2026,
      '2026-01-31',
    )
    expect(kq[0]).toMatchObject({ moi: 0, quayLai: 1, thangTruoc: 1, giuLai: 1 })
  })

  it('tháng chưa tới được đánh dấu để để trống', () => {
    const kq = khachTheoThang([], 2026, '2026-03-15')
    expect(kq.map((t) => t.chuaToi)).toEqual([false, false, false, true, true, true, true, true, true, true, true, true])
  })
})
