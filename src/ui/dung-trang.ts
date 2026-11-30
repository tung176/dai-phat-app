import { useState } from 'react'

export const CAC_CO_TRANG = [10, 50, 100] as const
export const CO_TRANG_MAC_DINH = 50

export interface TrangHienTai {
  /** Trang đang xem, tính từ 1, đã kẹp trong khoảng hợp lệ. */
  trang: number
  moiTrang: number
  tongTrang: number
  /** Vị trí dòng đầu và ngay sau dòng cuối của trang trong danh sách. */
  tu: number
  den: number
  veTrang: (t: number) => void
  doiCo: (n: number) => void
}

/** Trạng thái chia trang. `trangMuon` có thể vượt số trang (danh sách vừa ngắn lại) nên luôn kẹp lại theo `tong`. */
export function useTrang(): { trangMuon: number; moiTrang: number; tinh: (tong: number) => TrangHienTai; veDau: () => void } {
  const [trangMuon, setTrang] = useState(1)
  const [moiTrang, setMoiTrang] = useState<number>(CO_TRANG_MAC_DINH)
  return {
    trangMuon,
    moiTrang,
    veDau: () => setTrang(1),
    tinh: (tong) => {
      const tongTrang = Math.max(1, Math.ceil(tong / moiTrang))
      const trang = Math.min(Math.max(1, trangMuon), tongTrang)
      const tu = (trang - 1) * moiTrang
      return {
        trang,
        moiTrang,
        tongTrang,
        tu,
        den: Math.min(tu + moiTrang, tong),
        veTrang: setTrang,
        doiCo: (n) => {
          setMoiTrang(n)
          setTrang(1)
        },
      }
    },
  }
}
