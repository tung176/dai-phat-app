import { useState } from 'react'
import type { DieuKienTim } from '../core/danh-sach-phieu.ts'
import { docNgay } from './dinh-dang.ts'

type TruongLoc = 'tuKhoa' | 'tuNgay' | 'denNgay'

export interface BoLoc extends Record<TruongLoc, string> {
  dat: (truong: TruongLoc, giaTri: string) => void
  xoa: () => void
}

const TRONG: Record<TruongLoc, string> = { tuKhoa: '', tuNgay: '', denNgay: '' }

/** Ba ô tìm của một danh sách. `khiDoi` chạy mỗi lần điều kiện đổi (quay về trang đầu). */
export function useBoLoc(khiDoi: () => void): BoLoc {
  const [gia, setGia] = useState(TRONG)
  return {
    ...gia,
    dat: (truong, giaTri) => {
      setGia((cu) => ({ ...cu, [truong]: giaTri }))
      khiDoi()
    },
    xoa: () => {
      setGia(TRONG)
      khiDoi()
    },
  }
}

/** Điều kiện tìm đã đọc: ô ngày gõ sai thì bỏ qua ô đó. */
export function dieuKienTu(boLoc: BoLoc): DieuKienTim {
  return {
    tuKhoa: boLoc.tuKhoa,
    tuNgay: boLoc.tuNgay.trim() ? docNgay(boLoc.tuNgay) : undefined,
    denNgay: boLoc.denNgay.trim() ? docNgay(boLoc.denNgay) : undefined,
  }
}
