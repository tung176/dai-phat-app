import { describe, expect, it } from 'vitest'
import { PHONG_LON_NHAT, PHONG_NHO_NHAT, coAnh, phongTiep, xoayNguoc, xoayTiep } from './khung-anh.ts'

const NGANG = { rong: 4000, cao: 3000 }

describe('hiển thị ảnh sổ', () => {
  it('vừa khung: bề ngang ảnh bằng bề ngang khung', () => {
    expect(coAnh(NGANG, 0, 400, 1)).toEqual({ anh: { rong: 400, cao: 300 }, o: { rong: 400, cao: 300 } })
  })

  it('xoay 90: bề ngang sau xoay vẫn vừa khung', () => {
    const r = coAnh(NGANG, 90, 300, 1)
    expect(r.o).toEqual({ rong: 300, cao: 400 })
    expect(r.anh).toEqual({ rong: 400, cao: 300 })
  })

  it('phóng to gấp đôi; khung hoặc ảnh chưa có cỡ thì trả 0', () => {
    expect(coAnh(NGANG, 180, 400, 2).o).toEqual({ rong: 800, cao: 600 })
    expect(coAnh({ rong: 0, cao: 0 }, 0, 400, 1).o).toEqual({ rong: 0, cao: 0 })
  })

  it('xoay quay vòng và mức phóng có giới hạn', () => {
    expect(xoayTiep(270)).toBe(0)
    expect(xoayNguoc(0)).toBe(270)
    expect(xoayNguoc(xoayTiep(90))).toBe(90)
    expect(phongTiep(PHONG_LON_NHAT, 'to')).toBe(PHONG_LON_NHAT)
    expect(phongTiep(PHONG_NHO_NHAT, 'nho')).toBe(PHONG_NHO_NHAT)
    expect(phongTiep(1, 'to')).toBe(1.25)
  })
})
