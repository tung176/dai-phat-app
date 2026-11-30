import { describe, expect, it } from 'vitest'
import { timPhieu } from './danh-sach-phieu.ts'
import type { Phieu } from './types.ts'

const p: Phieu = {
  id: 'P1',
  khachId: 'K1',
  ngayNhan: '2026-11-10',
  moTa: 'Giày thử × 2',
  ghiChu: 'gấp sẵn',
  trangThai: 'chua-thanh-toan',
  khach: { id: 'K1', ten: 'Khách Mẫu', tenHienThi: 'Khách Mẫu (tầng 9)', soDienThoai: '0900000111' },
  nhan: 'Chưa tính tiền',
}

describe('ô tìm phiếu', () => {
  it.each(['khach mau', 'tang 9', '0900000111', 'giay', 'gap san'])('tìm được theo "%s"', (tuKhoa) => {
    expect(timPhieu([p], { tuKhoa })).toHaveLength(1)
  })

  it('không khớp nối chữ qua hai trường', () => {
    expect(timPhieu([p], { tuKhoa: 'mau khach' })).toHaveLength(0)
    expect(timPhieu([p], { tuKhoa: '111giay' })).toHaveLength(0)
  })
})
