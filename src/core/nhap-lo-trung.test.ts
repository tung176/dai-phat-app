import { describe, expect, it } from 'vitest'
import { bang, lap } from './nhap-lo.thu.ts'

const NHAN = '2026-11-14'

/** Phiếu đã có trong app (dữ liệu giả). */
async function daCo(
  h: ReturnType<typeof lap>,
  o: { ten?: string; tien?: number; tra?: boolean; moTa?: string } = {},
) {
  const p = await h.phieu.nhanDo({ tenKhach: o.ten ?? 'Mẫu An', ngayNhan: NHAN, moTa: o.moTa ?? '1 túi quần áo' })
  if (o.tien !== undefined) await h.phieu.chotTien(p.id, o.tien)
  if (o.tra) await h.phieu.traKhach(p.id, { ngayTra: '2026-11-16', phuongThuc: 'tien-mat' })
  return (await h.phieu.lay(p.id))!
}

const dongTra = { ngayNhan: NHAN, tien: 50000, ngayTra: '2026-11-16', tienMat: true }

describe('chỉ ra dòng nghi trùng, chủ tiệm kết luận', () => {
  it('khớp hoàn toàn cũng KHÔNG tự loại; chưa chọn thì không ghi; chọn "bỏ qua" mới thành trùng', async () => {
    const h = lap()
    const p = await daCo(h, { tien: 50000, tra: true })
    const b = bang({ ma: 'a', khach: 'mau an', ...dongTra })
    const kq = await h.nhapLo.xemTruoc(b)
    expect(kq.phieu[0]).toMatchObject({ sanSang: false, trung: { muc: 'khop-hoan-toan', khacNhau: [], phieu: { phieuId: p.id } } })
    expect(kq.phieu[0]!.trung!.chon).toBeUndefined()
    expect(kq.tongKet.trung).toBe(0)
    expect((await h.nhapLo.ghi(b, {}, { duyet: true })).ketQua).toEqual([])

    const chon = { trung: { [kq.phieu[0]!.khoa]: 'bo-qua' as const } }
    const sau = await h.nhapLo.xemTruoc(b, chon)
    expect(sau.phieu[0]).toMatchObject({ loai: 'trung', sanSang: false })
    expect(sau.tongKet.trung).toBe(1)
    await h.nhapLo.ghi(b, chon, { duyet: true })
    expect(await h.phieu.danhSach()).toHaveLength(1)
  })

  it('cùng khách, cùng tiền nhưng ngày trả khác: nêu chỗ khác nhau', async () => {
    const h = lap()
    await daCo(h, { tien: 50000, tra: true })
    const kq = await h.nhapLo.xemTruoc(bang({ ma: 'a', ...dongTra, ngayTra: '2026-11-19' }))
    expect(kq.phieu[0]).toMatchObject({ trung: { muc: 'khac-vai-o', khacNhau: ['ngày trả'] } })
  })

  it('một phiếu đã có chỉ khớp một dòng: hai đơn giống nhau trong sổ thì dòng thứ hai phải hỏi', async () => {
    const h = lap()
    await daCo(h, { tien: 50000, tra: true })
    const kq = await h.nhapLo.xemTruoc(bang({ ma: 'a', ...dongTra }, { ma: 'b', ...dongTra }))
    expect(kq.phieu[0]!.trung!.muc).toBe('khop-hoan-toan')
    expect(kq.phieu[1]).toMatchObject({ sanSang: false, trung: { muc: 'trong-bang', dongTrongBang: ['a'] } })
    expect(kq.phieu[1]!.trung!.chon).toBeUndefined()
  })

  it('phiếu cũ còn chờ trả mà sổ ghi đã trả: không tự loại; chọn bổ sung thì trả đúng phiếu cũ', async () => {
    const h = lap()
    const p = await daCo(h, { tien: 50000 })
    const b = bang({ ma: 'a', ...dongTra })
    const xem = (await h.nhapLo.xemTruoc(b)).phieu[0]!
    expect(xem).toMatchObject({ sanSang: false, trung: { muc: 'khac-vai-o', capNhatDuoc: true } })
    expect(xem.trung!.chon).toBeUndefined()
    expect((await h.nhapLo.ghi(b, {}, { duyet: true })).ketQua).toEqual([])

    const ghi = await h.nhapLo.ghi(b, { trung: { [xem.khoa]: 'cap-nhat' } }, { duyet: true })
    expect(ghi.ketQua[0]).toMatchObject({ ket: 'hoan-thanh-phieu-cu', phieuId: p.id })
    const ds = await h.phieu.danhSach()
    expect(ds).toHaveLength(1)
    expect(ds[0]).toMatchObject({ nhan: 'Đã trả', ngayTra: '2026-11-16', tongTien: 50000 })
    expect((await h.nhapLo.xemTruoc(b, { trung: { [xem.khoa]: 'cap-nhat' } })).phieu[0]!.loai).toBe('da-nhap')
  })

  it('phiếu cũ đã có khóa của lô trước thì bổ sung xong vẫn giữ khóa đó', async () => {
    const h = lap()
    await h.nhapLo.ghi({ ...bang({ ma: 'a', ngayNhan: NHAN, tien: 50000 }), lo: 'lo-cu' }, {}, { duyet: true })
    const b = bang({ ma: 'z', ...dongTra })
    const khoa = (await h.nhapLo.xemTruoc(b)).phieu[0]!.khoa
    await h.nhapLo.ghi(b, { trung: { [khoa]: 'cap-nhat' } }, { duyet: true })
    const [p] = await h.phieu.danhSach()
    expect(p).toMatchObject({ khoaNhapLo: 'lo-cu:a', nhan: 'Đã trả' })
    // Xem lại với lựa chọn cũ: giờ không còn gì để bổ sung nên bỏ lựa chọn đó, chờ chủ tiệm kết luận lại.
    const lai = (await h.nhapLo.xemTruoc(b, { trung: { [khoa]: 'cap-nhat' } })).phieu[0]!
    expect(lai).toMatchObject({ sanSang: false, trung: { muc: 'khop-hoan-toan' } })
    expect(lai.trung!.chon).toBeUndefined()
  })

  it.each([
    ['cùng tên, khác tiền', { tien: 90000 }],
    ['tên gần giống, cùng tiền', { ten: 'An Mẫu', tien: 50000 }],
  ])('%s: xếp vào "gần giống", chờ chọn', async (_t, cu) => {
    const h = lap()
    await daCo(h, { ...cu, tra: true })
    const p = (await h.nhapLo.xemTruoc(bang({ ma: 'a', ...dongTra }))).phieu[0]!
    expect(p.trung).toMatchObject({ muc: 'gan-giong' })
    expect(p.trung!.chon).toBeUndefined()
    expect(p.sanSang).toBe(false)
  })

  it('khác ngày nhận, hoặc khác khách và khác tiền, thì không nghi trùng', async () => {
    const h = lap()
    await daCo(h, { tien: 50000, tra: true })
    const kq = await h.nhapLo.xemTruoc(
      bang({ ma: 'a', ...dongTra, ngayNhan: '2026-11-15' }, { ma: 'b', ...dongTra, khach: 'Người Lạ', tien: 99000 }),
    )
    expect(kq.phieu.map((p) => p.trung)).toEqual([undefined, undefined])
  })

  it('phiếu đã hủy hoặc đã ẩn không dùng để so trùng', async () => {
    const h = lap()
    const p = await daCo(h, { tien: 50000 })
    await h.suaSai.xoaMem(p.id, 'thử')
    expect((await h.nhapLo.xemTruoc(bang({ ma: 'a', ...dongTra }))).phieu[0]!.trung).toBeUndefined()
  })

  it('dòng chưa có tiền: trùng khi cùng tên, ngày nhận và mô tả', async () => {
    const h = lap()
    await daCo(h, {})
    const p = (await h.nhapLo.xemTruoc(bang({ ma: 'a', ngayNhan: NHAN }))).phieu[0]!
    expect(p).toMatchObject({ sanSang: false, trung: { muc: 'khop-hoan-toan' } })
  })

  it('dòng còn thiếu dấu thanh toán mà giống phiếu đã trả thì chỉ rõ ô khác', async () => {
    const h = lap()
    await daCo(h, { tien: 50000, tra: true })
    const p = (await h.nhapLo.xemTruoc(bang({ ma: 'a', ngayNhan: NHAN, tien: 50000, ngayTra: '2026-11-16' }))).phieu[0]!
    expect(p).toMatchObject({ sanSang: false, trung: { muc: 'khac-vai-o', khacNhau: ['cách trả'] } })
  })
})

describe('khác tên và mã dòng bị lệch', () => {
  it('cùng ngày nhận, cùng tiền, tên khác hẳn: đưa ra cho chủ tiệm dò', async () => {
    const h = lap()
    await daCo(h, { ten: 'Người Hoàn Toàn Khác', tien: 50000, tra: true })
    const p = (await h.nhapLo.xemTruoc(bang({ ma: 'a', ...dongTra }))).phieu[0]!
    expect(p).toMatchObject({ sanSang: false, trung: { muc: 'khac-ten', khacNhau: ['khách'] } })
  })

  it('khác tên và khác tiền thì không nghi', async () => {
    const h = lap()
    await daCo(h, { ten: 'Người Hoàn Toàn Khác', tien: 90000, tra: true })
    expect((await h.nhapLo.xemTruoc(bang({ ma: 'a', ...dongTra }))).phieu[0]!.trung).toBeUndefined()
  })

  it('phiếu khớp hẳn được chia trước, dòng khác tên không giành mất', async () => {
    const h = lap()
    await daCo(h, { tien: 50000, tra: true })
    const kq = await h.nhapLo.xemTruoc(bang({ ma: 'x', ...dongTra, khach: 'Người Lạ' }, { ma: 'a', ...dongTra }))
    expect(kq.phieu[1]!.trung?.muc).toBe('khop-hoan-toan')
    expect(kq.phieu[0]!.trung).toBeUndefined()
  })

  it('cùng mã dòng đã nhập nhưng nội dung khác: không coi là đã nhập, phải hỏi', async () => {
    const h = lap()
    const goc = bang({ ma: 'a', khach: 'Giả Một', ngayNhan: NHAN, tien: 50000 })
    await h.nhapLo.ghi(goc, {}, { duyet: true })
    expect((await h.nhapLo.xemTruoc(goc)).phieu[0]!.loai).toBe('da-nhap')

    const lech = bang({ ma: 'a', khach: 'Giả Hai', ngayNhan: NHAN, tien: 70000 })
    const p = (await h.nhapLo.xemTruoc(lech)).phieu[0]!
    expect(p).toMatchObject({ sanSang: false, trung: { muc: 'ma-lech', capNhatDuoc: false } })
    expect(p.trung!.khacNhau).toEqual(['khách', 'tiền'])
    expect((await h.nhapLo.ghi(lech, {}, { duyet: true })).ketQua).toEqual([])

    // Chủ tiệm xác nhận là dòng khác: tạo phiếu mới, lần sau cả hai nội dung đều nhận ra là đã nhập.
    await h.nhapLo.ghi(lech, { trung: { [p.khoa]: 'van-nhap' } }, { duyet: true })
    expect(await h.phieu.danhSach()).toHaveLength(2)
    expect((await h.nhapLo.xemTruoc(lech)).phieu[0]!.loai).toBe('da-nhap')
    expect((await h.nhapLo.xemTruoc(goc)).phieu[0]!.loai).toBe('da-nhap')
  })

  it('dòng nhập dở được thêm ngày trả thì vẫn làm nốt đúng phiếu, không hỏi', async () => {
    const h = lap()
    await h.nhapLo.ghi(bang({ ma: 'a', ngayNhan: NHAN, tien: 50000 }), {}, { duyet: true })
    const p = (await h.nhapLo.xemTruoc(bang({ ma: 'a', ...dongTra }))).phieu[0]!
    expect(p).toMatchObject({ sanSang: true })
    expect(p.trung).toBeUndefined()
  })
})
