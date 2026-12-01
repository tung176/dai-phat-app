/** Trạng thái bản nháp nhập sổ. Giữ ở mức module để chuyển menu rồi quay lại vẫn còn; tải lại trang là hết. */
import { useCallback, useEffect, useState } from 'react'
import type { DichVu } from '../core/bang-gia.ts'
import { ghepMoTa, goiYLuongTuTien } from '../core/dong-nhan-do.ts'
import { tronMotSoLe } from '../core/tinh-tien.ts'
import type { DichVuDaDuyet, PhieuDuKien } from '../core/nhap-lo-service.ts'
import { ghepDichVu, kiemTraDichVu } from '../core/phieu-nhap.ts'
import { docKg, docSo } from './form-tien.ts'

export interface DongThe {
  id: number
  chu: string
  dichVu?: DichVu
  goiY: DichVu[]
  soLuong: string
  kg: string
  tien: string
  /** Số lượng do app gợi ý (hoặc chưa có) thì được gợi ý lại theo tiền. */
  luongTuDien: boolean
}

export interface DichVuThe {
  /** Chữ và tiền sổ lúc dựng dòng; sổ đổi thì dựng lại. */
  dau: string
  dong: DongThe[]
  khongPhan: boolean
}

let demDong = 0

const chuoi = (n: number | undefined) => (n === undefined ? '' : String(n).replace('.', ','))

export function dongTrong(chu: string, goiY: DichVu[] = []): DongThe {
  return { id: ++demDong, chu, goiY, soLuong: '', kg: '', tien: '', luongTuDien: true }
}

/** Sửa một dòng của thẻ: đổi tiền hoặc dịch vụ thì gợi ý số lượng, trừ khi số lượng đã được ghi hay tự gõ. */
export function capNhatDongThe(d: DongThe, phan: Partial<DongThe>): DongThe {
  const moi = { ...d, ...phan }
  if (phan.soLuong !== undefined) return { ...moi, luongTuDien: phan.soLuong.trim() === '' }
  const doiCan = 'tien' in phan || 'dichVu' in phan
  if (!doiCan || !moi.luongTuDien || moi.dichVu?.kieu !== 'so-luong') return moi
  return { ...moi, soLuong: chuoi(goiYLuongTuTien(moi.dichVu, docSo(moi.tien) ?? Number.NaN)) }
}

const dauCua = (p: PhieuDuKien, bangGia: DichVu[]) => `${p.moTa}|${p.tien ?? ''}|${bangGia.length}`

export function dichVuMacDinh(p: PhieuDuKien, bangGia: DichVu[]): DichVuThe {
  return {
    dau: dauCua(p, bangGia),
    khongPhan: false,
    dong: ghepDichVu(p.moTa, p.tien, bangGia).map((d) => {
      const dong: DongThe = {
        id: ++demDong,
        chu: d.chu,
        ...(d.dichVu ? { dichVu: d.dichVu } : {}),
        goiY: d.goiY,
        soLuong: chuoi(d.soLuong),
        kg: chuoi(d.kg),
        tien: chuoi(d.tien),
        luongTuDien: d.soLuong === undefined,
      }
      // Sổ không ghi số lượng thì gợi ý theo tiền.
      return capNhatDongThe(dong, { tien: dong.tien })
    }),
  }
}

/**
 * Dòng sổ chưa có tiền: lưu đúng chữ sổ, dịch vụ chọn sau ở bước Chốt tiền.
 * Phiếu cũ đã có tiền thì chỉ bổ sung ngày trả, cũng không cần dịch vụ.
 */
export const khongCanDichVu = (p: PhieuDuKien) =>
  p.tien === undefined || (p.capNhatPhieu !== undefined && p.trung?.phieu?.tongTien !== undefined)

export type KiemTraThe = { loi: string[]; duyet?: DichVuDaDuyet }

/** Những gì còn chặn việc tick một thẻ, và dữ liệu dịch vụ sẽ lưu khi đã đủ. */
export function kiemTraThe(p: PhieuDuKien, the: DichVuThe): KiemTraThe {
  const loi = [...p.lyDoHoi]
  if (p.trung && !p.trung.chon) loi.push('Chọn cách xử lý dòng trùng.')
  if (p.loai !== 'can-hoi' && !p.capNhatPhieu && !(p.trung && p.trung.chon !== 'van-nhap')) {
    if (p.ghep && p.ghep.trangThai === 'can-chon') loi.push('Chọn phiếu tạm KiotViet cần ghép.')
    else if (p.khach.trangThai === 'can-chon' && typeof p.ghep?.chon !== 'object') loi.push('Chọn khách.')
  }
  if (khongCanDichVu(p) || the.khongPhan) return { loi, duyet: {} }
  const dong = the.dong.map((d) => ({
    chu: d.chu,
    dichVu: d.dichVu,
    soLuong: docKg(d.soLuong),
    kg: docKg(d.kg),
    tien: docSo(d.tien),
  }))
  const kq = kiemTraDichVu(dong, p.tien)
  if (kq.loi !== undefined) return { loi: [...loi, kq.loi] }
  // Mô tả phiếu là tên dịch vụ (để sửa phiếu sau này đọc được); chữ trong sổ giữ ở ghi chú.
  const gop = new Map<string, { dichVu: DichVu; soLuong?: number }>()
  for (const d of dong) {
    const cu = gop.get(d.dichVu!.ten)
    const soLuong = tronMotSoLe((cu?.soLuong ?? 0) + (d.soLuong && d.soLuong > 0 ? d.soLuong : 0))
    gop.set(d.dichVu!.ten, { dichVu: d.dichVu!, ...(soLuong ? { soLuong } : {}) })
  }
  const moTa = ghepMoTa([...gop.values()])
  return {
    loi,
    duyet: { ...(kq.chiTiet ? { chiTiet: kq.chiTiet } : {}), moTa, ghiChu: `Sổ: ${p.moTa}` },
  }
}

interface Kho {
  dichVu: Record<string, DichVuThe>
  /** Chữ ký nội dung thẻ lúc tick: nội dung đổi là tick mất hiệu lực. */
  tick: Record<string, string>
}

let daGiu: Kho = { dichVu: {}, tick: {} }

export function useBanNhap(bangGia: DichVu[]) {
  const [kho, setKho] = useState<Kho>(daGiu)
  useEffect(() => {
    daGiu = kho
  }, [kho])

  const layDichVu = useCallback(
    (p: PhieuDuKien): DichVuThe => {
      const co = kho.dichVu[p.khoa]
      return co && co.dau === dauCua(p, bangGia) ? co : dichVuMacDinh(p, bangGia)
    },
    [kho.dichVu, bangGia],
  )

  return {
    layDichVu,
    datDichVu: (khoa: string, the: DichVuThe) => setKho((k) => ({ ...k, dichVu: { ...k.dichVu, [khoa]: the } })),
    tick: kho.tick,
    datTick: (ds: Record<string, string | undefined>) =>
      setKho((k) => {
        const tick = { ...k.tick }
        for (const [khoa, ky] of Object.entries(ds)) {
          if (ky === undefined) delete tick[khoa]
          else tick[khoa] = ky
        }
        return { ...k, tick }
      }),
    xoaHet: () => setKho({ dichVu: {}, tick: {} }),
  }
}
