/** Danh sách ảnh sổ đang mở. Ảnh chỉ nằm trong bộ nhớ trình duyệt, không gửi đi đâu; tải lại trang là hết. */
import { useCallback, useEffect, useState } from 'react'
import type { GocXoay } from '../core/khung-anh.ts'

export interface AnhSo {
  id: number
  ten: string
  url: string
  xoay: GocXoay
  muc: number
}

interface TrangThai {
  ds: AnhSo[]
  chon?: number
}

// Giữ ở mức module để chuyển sang menu khác rồi quay lại vẫn còn ảnh.
let daGiu: TrangThai = { ds: [] }
let dem = 0

export interface DieuKhienAnh {
  ds: AnhSo[]
  dangXem?: AnhSo
  loi: string
  them(files: Iterable<File>): void
  chon(id: number): void
  bo(id: number): void
  doi(id: number, phan: Partial<Pick<AnhSo, 'xoay' | 'muc'>>): void
}

export function useAnhSo(): DieuKhienAnh {
  const [tt, setTt] = useState<TrangThai>(daGiu)
  const [loi, setLoi] = useState('')
  useEffect(() => {
    daGiu = tt
  }, [tt])

  const them = useCallback((files: Iterable<File>) => {
    const tatCa = [...files]
    const anh = tatCa.filter((f) => f.type.startsWith('image/'))
    setLoi(anh.length < tatCa.length ? 'Chỉ thêm được file ảnh.' : '')
    if (anh.length === 0) return
    const moi: AnhSo[] = anh.map((f) => ({
      id: ++dem,
      ten: f.name || `Ảnh ${dem}`,
      url: URL.createObjectURL(f),
      xoay: 0,
      muc: 1,
    }))
    setTt((cu) => ({ ds: [...cu.ds, ...moi], chon: moi[0]!.id }))
  }, [])

  return {
    ds: tt.ds,
    dangXem: tt.ds.find((a) => a.id === tt.chon) ?? tt.ds[0],
    loi,
    them,
    chon: (id) => setTt((cu) => ({ ...cu, chon: id })),
    bo: (id) => {
      const bi = tt.ds.find((a) => a.id === id)
      if (bi) URL.revokeObjectURL(bi.url)
      setTt((cu) => {
        const i = cu.ds.findIndex((a) => a.id === id)
        const ds = cu.ds.filter((a) => a.id !== id)
        return { ds, chon: cu.chon === id ? ds[Math.min(i, ds.length - 1)]?.id : cu.chon }
      })
    },
    doi: (id, phan) => setTt((cu) => ({ ...cu, ds: cu.ds.map((a) => (a.id === id ? { ...a, ...phan } : a)) })),
  }
}
