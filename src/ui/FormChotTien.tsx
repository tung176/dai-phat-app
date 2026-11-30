import { useState } from 'react'
import type { DichVu } from '../core/bang-gia.ts'
import { laMoTaTuBangGia, moTaTheoDong } from '../core/dong-nhan-do.ts'
import type { ChiTietTien } from '../core/tinh-tien.ts'
import type { Phieu } from '../core/types.ts'
import { BangDongTien } from './chon-dich-vu.tsx'
import { formTienTuPhieu, tinhFormTien, type FormTien } from './form-tien.ts'

export interface FormChotTienProps {
  phieu: Phieu
  bangGia: DichVu[]
  onChot: (tongTien: number, chiTiet: ChiTietTien, moTa?: string) => Promise<boolean>
}

/** Bấm Chốt tiền để mở khung xác nhận; đủ số mọi dòng thì phiếu mới sang "Chờ trả khách". */
export default function FormChotTien({ phieu, bangGia, onChot }: FormChotTienProps) {
  const [form, setForm] = useState<FormTien>()
  const [loi, setLoi] = useState('')
  const [dangGhi, setDangGhi] = useState(false)

  function moHoacDong() {
    setLoi('')
    setForm(form ? undefined : formTienTuPhieu(phieu, bangGia))
  }

  async function xacNhan() {
    if (!form || dangGhi) return
    const kq = tinhFormTien(form)
    if (!kq.chiTiet) {
      setLoi(kq.loi)
      return
    }
    setLoi('')
    // Mô tả do app ghép thì cập nhật theo dịch vụ đã xác nhận; mô tả gõ tay của phiếu cũ giữ nguyên.
    const moTa = laMoTaTuBangGia(phieu.moTa, bangGia)
      ? moTaTheoDong(phieu.moTa, bangGia, kq.chiTiet.dong)
      : undefined
    setDangGhi(true)
    await onChot(kq.tong, kq.chiTiet, moTa)
    setDangGhi(false)
  }

  return (
    <form
      className="form-chot"
      onSubmit={(e) => {
        e.preventDefault()
        void xacNhan()
      }}
    >
      <button
        type="button"
        className="nut-chot"
        aria-expanded={form !== undefined}
        aria-label={`Chốt tiền ${phieu.khach.ten}`}
        onClick={moHoacDong}
      >
        Chốt tiền
      </button>
      {form && (
        <fieldset className="chi-tiet">
          <legend>Xác nhận {phieu.khach.ten}</legend>
          <BangDongTien
            bangGia={bangGia}
            form={form}
            onDoi={(f) => {
              setForm(f)
              setLoi('')
            }}
          />
          {loi && (
            <p role="alert" className="loi">
              {loi}
            </p>
          )}
          <div className="hang">
            <button type="submit" disabled={dangGhi}>
              {dangGhi ? 'Đang ghi…' : 'Xác nhận xong'}
            </button>
            <button type="button" className="phu-nut" onClick={moHoacDong}>
              Bỏ qua
            </button>
          </div>
        </fieldset>
      )}
    </form>
  )
}
