import { describe, expect, it } from 'vitest'
import { bamCotNhom, nhomKhachSangCsv, SAP_NHOM_MAC_DINH, sapNhomKhach, type CotNhom, type SapNhom } from './nhom-khach-sap.ts'
import type { KhachTheoNhom } from './nhom-khach.ts'

const k = (
  khachId: string,
  tenHienThi: string,
  soLanMua: number,
  doanhThu: number,
  ngayMuaGanNhat: string,
  soDienThoai?: string,
  dungDuocSo = false,
): KhachTheoNhom => ({
  khachId,
  tenHienThi,
  soLanMua,
  doanhThu,
  ngayMuaGanNhat,
  soNgayChuaQuayLai: 3,
  dungDuocSo,
  dongYNhanTin: khachId === 'a',
  ...(soDienThoai ? { soDienThoai } : {}),
})

const ds = [
  k('a', 'Đào mẫu', 39, 4000000, '2026-11-01', '0900000222', true),
  k('b', 'Bình mẫu', 176, 8000000, '2026-11-28', '0'),
  k('c', 'Ánh mẫu', 112, 7000000, '2026-11-28'),
  k('d', 'Cúc mẫu', 50, 3000000, '2026-11-29', '0900000111', true),
]

const thuTu = (sap: SapNhom) => sapNhomKhach(ds, sap).map((x) => x.khachId).join('')
const mot = (cot: CotNhom) => bamCotNhom({ cot: cot === 'ten' ? 'tien' : 'ten', dao: false }, cot)
const hai = (cot: CotNhom) => bamCotNhom(mot(cot), cot)

describe('sắp xếp khách trong nhóm', () => {
  it('mặc định tổng tiền lớn nhất trước, không đổi danh sách gốc', () => {
    expect(thuTu(SAP_NHOM_MAC_DINH)).toBe('bcad')
    expect(ds.map((x) => x.khachId).join('')).toBe('abcd')
  })

  it.each<[CotNhom, string, string]>([
    ['tien', 'bcad', 'dacb'],
    ['soLan', 'bcda', 'adcb'],
    // Cùng ngày mua thì theo tên, ở cả hai chiều.
    ['gan', 'dcba', 'acbd'],
    ['ten', 'cbda', 'adbc'],
    // Lần đầu: thiếu hoặc sai số lên đầu (trong mỗi phần theo tên).
    ['sdt', 'cbda', 'dacb'],
  ])('cột %s: lần đầu %s, lần nữa %s', (cot, lanDau, lanNua) => {
    expect(thuTu(mot(cot))).toBe(lanDau)
    expect(thuTu(hai(cot))).toBe(lanNua)
  })

  it('file xuất giữ đúng thứ tự, giữ số 0 đầu và ghi đủ cột', () => {
    const [dau, ...dong] = nhomKhachSangCsv(sapNhomKhach(ds, SAP_NHOM_MAC_DINH)).split('\r\n')
    expect(dau).toBe('﻿Khách,Số điện thoại,Số lần,Mua gần nhất,Số ngày chưa quay lại,Tổng tiền (đ),Nhận tin')
    expect(dong[0]).toBe('Bình mẫu,"=""0""",176,28/11/2026,3,8000000,')
    expect(dong[2]).toBe('Đào mẫu,"=""0900000222""",39,01/11/2026,3,4000000,Đồng ý')
    expect(dong[1]).toBe('Ánh mẫu,,112,28/11/2026,3,7000000,')
  })
})
