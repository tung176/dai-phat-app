import { describe, expect, it } from 'vitest'
import { goiYTheoSo, kiemKhachMoi, laDoiSoKhach, nhacSoDienThoai, soCanLuu } from './goi-y-nhan-do.ts'
import { chuanHoaSoDienThoai, vietHoaDau, type BanGhiKhach } from './khach.ts'
import { taoDichVuKhach, xemKhach } from './khach-service.ts'
import { taoKhoKhachTrongBoNho } from './kho-khach.ts'
import { taoKhoPhieuTrongBoNho } from './kho-trong-bo-nho.ts'

const khach = (id: string, soDienThoai?: string, tenGoc = 'khách mẫu') =>
  xemKhach({
    id,
    tenGoc,
    ...(soDienThoai ? { soDienThoai } : {}),
    dongYNhanTin: 'chua-hoi',
    nguon: 'nhap-tay',
    ngayTao: '2026-11-01',
  } satisfies BanGhiKhach)

describe('viết hoa chữ cái đầu của tên', () => {
  it.each([
    ['khách mẫu', 'Khách mẫu'],
    ['  đỗ mẫu ', 'Đỗ mẫu'],
    ['Mẫu A', 'Mẫu A'],
    ['(tầng) mẫu', '(Tầng) mẫu'],
    ['', ''],
  ])('"%s" thành "%s"', (vao, ra) => {
    expect(vietHoaDau(vao)).toBe(ra)
  })

  it('tên mới và tên sửa được lưu viết hoa; sửa riêng số thì không đụng tên cũ', async () => {
    const kho = taoKhoKhachTrongBoNho()
    const dv = taoDichVuKhach({ khoKhach: kho, khoPhieu: taoKhoPhieuTrongBoNho() })
    const moi = await dv.them({ ten: 'khách mẫu' })
    expect((await kho.lay(moi.id))!.tenGoc).toBe('Khách mẫu')
    await dv.capNhat(moi.id, { ten: 'mẫu khác' })
    expect((await kho.lay(moi.id))!.tenGoc).toBe('Mẫu khác')

    const cu = await kho.them({ tenGoc: 'mẫu cũ', dongYNhanTin: 'chua-hoi', nguon: 'kiotviet', ngayTao: '2026-11-01' })
    expect((await dv.lay(cu.id))!.tenHienThi).toBe('Mẫu cũ')
    await dv.capNhat(cu.id, { soDienThoai: '0900000111' })
    expect((await kho.lay(cu.id))!.tenGoc).toBe('mẫu cũ')
  })
})

describe('ô số điện thoại ghi tùy ý', () => {
  it('chữ giữ nguyên khoảng trắng; số thì bỏ khoảng trắng, dấu chấm, gạch', () => {
    expect(chuanHoaSoDienThoai('  ghi chú mẫu ')).toEqual({ soDienThoai: 'ghi chú mẫu', dungDuoc: false })
    expect(chuanHoaSoDienThoai('0900 000.111')).toEqual({ soDienThoai: '0900000111', dungDuoc: true })
  })

  it('chỉ nhắc, theo loại nội dung', () => {
    expect(nhacSoDienThoai('')).toBeUndefined()
    expect(nhacSoDienThoai('0900 000 111')).toBeUndefined()
    expect(nhacSoDienThoai('090000011')).toBe('Số chưa đúng, vẫn lưu.')
    expect(nhacSoDienThoai('ghi chú mẫu')).toBe('Không phải số điện thoại, vẫn lưu.')
  })

  it('số cũ là chữ có khoảng trắng mà không sửa thì không coi là đổi số', () => {
    const k = khach('1', 'ghi chú mẫu')
    expect(laDoiSoKhach(k, 'ghi chú mẫu')).toBe(false)
    expect(soCanLuu(k, 'ghi chú mẫu', false)).toBeUndefined()
  })

  it('thay nội dung đang lưu phải đồng ý; khách chưa có thì lưu luôn', () => {
    const k = khach('1', '0900000111')
    expect(laDoiSoKhach(k, 'ghi chú mẫu')).toBe(true)
    expect(soCanLuu(k, 'ghi chú mẫu', false)).toBeUndefined()
    expect(soCanLuu(k, 'ghi chú mẫu', true)).toBe('ghi chú mẫu')
    expect(soCanLuu(khach('2'), 'ghi chú mẫu', false)).toBe('ghi chú mẫu')
  })

  it('cùng một đoạn chữ không bị coi là trùng số', () => {
    const ds = [khach('1', 'ghi chú mẫu', 'Mẫu một')]
    expect(kiemKhachMoi(ds, 'Mẫu hai', 'ghi chú mẫu')).toBeUndefined()
    expect(kiemKhachMoi(ds, 'Mẫu một', 'ghi chú khác')).toMatchObject({ lyDo: 'trung-ten' })
  })
})

describe('gợi ý theo số điện thoại', () => {
  const ds = [khach('1', '0900000111'), khach('2', '0900000222'), khach('3', 'ghi chú 111'), khach('4')]
  const mucDung = new Map([['2', { soLan: 5, ganNhat: '2026-11-02' }]])

  it('từ 3 chữ số trở lên, khách đến nhiều xếp trước', () => {
    expect(goiYTheoSo(ds, '09', mucDung)).toEqual([])
    expect(goiYTheoSo(ds, '0900 0', mucDung).map((k) => k.id)).toEqual(['2', '1'])
    expect(goiYTheoSo(ds, '111', mucDung).map((k) => k.id)).toEqual(['1'])
  })

  it('gõ chữ thì không gợi ý', () => {
    expect(goiYTheoSo(ds, 'ghi chú 111', mucDung)).toEqual([])
  })
})
