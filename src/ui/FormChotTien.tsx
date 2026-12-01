import { useEffect, useRef, useState } from 'react'
import type { DichVu } from '../core/bang-gia.ts'
import { moTaTheoDong } from '../core/dong-nhan-do.ts'
import type { ChiTietTien } from '../core/tinh-tien.ts'
import type { NgayIso, Phieu, PhuongThuc } from '../core/types.ts'
import { BangDongTien } from './chon-dich-vu.tsx'
import { hienNgay } from './dinh-dang.ts'
import { KhungNoi } from './khung-noi.tsx'
import { formTienTuPhieu, tinhFormTien, type FormTien } from './form-tien.ts'
import { KhungTraKhach } from './khung-tra-khach.tsx'

export interface FormChotTienProps {
  phieu: Phieu
  bangGia: DichVu[]
  onChot: (tongTien: number, chiTiet: ChiTietTien, moTa?: string) => Promise<boolean>
  onChotVaTra: (tongTien: number, chiTiet: ChiTietTien, moTa: string, ngay: NgayIso, pt: PhuongThuc) => Promise<boolean>
}

/** Bấm Chốt tiền để mở khung xác nhận; đủ số mọi dòng thì phiếu mới sang "Chờ trả khách". */
export default function FormChotTien({ phieu, bangGia, onChot, onChotVaTra }: FormChotTienProps) {
  /** Đang ở bước chọn ngày và cách trả. */
  const [buocTra, setBuocTra] = useState(false)
  const [form, setForm] = useState<FormTien>()
  const [loi, setLoi] = useState('')
  const [dangGhi, setDangGhi] = useState(false)
  const khung = useRef<HTMLDivElement>(null)
  const dangMo = form !== undefined

  // Mở khung thì đặt con trỏ vào ô số đầu tiên.
  useEffect(() => {
    if (dangMo) khung.current?.querySelector<HTMLInputElement>('input:not([type="search"])')?.focus({ preventScroll: true })
  }, [dangMo])

  function moHoacDong() {
    setLoi('')
    setBuocTra(false)
    setForm(form ? undefined : formTienTuPhieu(phieu, bangGia))
  }

  // Mô tả phiếu là dịch vụ đã xác nhận; chữ ghi tạm lúc nhận (từ sổ, gõ tay) được thay hẳn.
  const moTaMoi = (chiTiet: ChiTietTien) => moTaTheoDong(phieu.moTa, bangGia, chiTiet.dong)
  const daTinh = form && buocTra ? tinhFormTien(form) : undefined

  function sangBuocTra() {
    if (!form || dangGhi) return
    const kq = tinhFormTien(form)
    setLoi(kq.chiTiet ? '' : kq.loi)
    setBuocTra(kq.chiTiet !== undefined)
  }

  async function xacNhan() {
    if (!form || dangGhi) return
    const kq = tinhFormTien(form)
    if (!kq.chiTiet) {
      setLoi(kq.loi)
      return
    }
    setLoi('')
    setDangGhi(true)
    await onChot(kq.tong, kq.chiTiet, moTaMoi(kq.chiTiet))
    setDangGhi(false)
  }

  return (
    <div className="form-chot">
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
        <KhungNoi
          cao
          nhan={`Xác nhận ${phieu.khach.ten}`}
          tieuDe={phieu.khach.tenHienThi}
          phu={`Nhận ${hienNgay(phieu.ngayNhan)} · ${phieu.moTa}${phieu.ghiChu ? ` (${phieu.ghiChu})` : ''}`}
          nhanDong="Đóng khung chốt tiền"
          onDong={moHoacDong}
        >
          <form
            className="khung-noi-form"
            onSubmit={(e) => {
              e.preventDefault()
              // Đang chọn ngày trả thì Enter không được chốt tiền ngầm.
              if (!buocTra) void xacNhan()
            }}
          >
            <div className="khung-noi-than" ref={khung}>
              <BangDongTien
                bangGia={bangGia}
                form={form}
                onDoi={(f) => {
                  setForm(f)
                  setLoi('')
                  // Sửa số tiền thì quay lại bước đầu để xem lại trước khi thu.
                  setBuocTra(false)
                }}
              />
            </div>
            <div className="khung-noi-chan hai-buoc">
              {loi && (
                <p role="alert" className="loi">
                  {loi}
                </p>
              )}
              {daTinh?.chiTiet ? (
                <KhungTraKhach
                  tien={daTinh.tong}
                  ngayNhan={phieu.ngayNhan}
                  onTra={(ngay, pt) => onChotVaTra(daTinh.tong, daTinh.chiTiet, moTaMoi(daTinh.chiTiet), ngay, pt)}
                  onQuayLai={() => setBuocTra(false)}
                />
              ) : (
                <div className="hang">
                  <button type="submit" className="nut-chot-xong" disabled={dangGhi}>
                    {dangGhi ? 'Đang ghi…' : 'Chốt tiền'}
                  </button>
                  <button type="button" className="nut-tra" disabled={dangGhi} onClick={sangBuocTra}>
                    Trả khách
                  </button>
                  <button type="button" className="phu-nut" onClick={moHoacDong}>
                    Bỏ qua
                  </button>
                </div>
              )}
            </div>
          </form>
        </KhungNoi>
      )}
    </div>
  )
}
