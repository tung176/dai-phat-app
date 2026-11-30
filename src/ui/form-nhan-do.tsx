import { useEffect, useState, type FormEvent } from 'react'
import type { DichVu } from '../core/bang-gia.ts'
import { ghepMoTa } from '../core/dong-nhan-do.ts'
import { khachTrungTen, laChuoiSo, laDoiSoKhach, soCanLuu, xepKhachGoiY } from '../core/goi-y-nhan-do.ts'
import type { Khach } from '../core/khach.ts'
import type { DichVuKhach } from '../core/khach-service.ts'
import type { DauVaoNhanDo } from '../core/phieu-service.ts'
import { LoiNghiepVu } from '../core/types.ts'
import { ChonDichVuNhan } from './chon-dich-vu.tsx'
import { NutDong } from './co-ban.tsx'
import { useDangGhi } from './dung-co-ban.ts'
import { docNgay, hienNgay, homNayIso } from './dinh-dang.ts'
import { sangDichVuNhan, type DongNhan } from './form-tien.ts'

const TOI_DA_HIEN = 8

/**
 * Nhận đồ: gõ tên (hoặc số điện thoại) để gợi ý khách cũ, bấm mới chọn; không bao giờ tự gán.
 * Trùng tên khách đã có thì phải chọn khách cũ hoặc bấm tạo khách mới.
 * `onNhan` nhận hàm tạo đầu vào: khách chỉ được tạo hoặc sửa số khi bấm Nhận đồ và dữ liệu hợp lệ.
 */
export function FormNhanDo(props: {
  khach: DichVuKhach
  bangGia: DichVu[]
  onNhan: (taoDauVao: () => Promise<DauVaoNhanDo>) => Promise<boolean>
}) {
  const { khach } = props
  const [chon, setChon] = useState<Khach>()
  const [ten, setTen] = useState('')
  const [khachMoi, setKhachMoi] = useState(false)
  const [moGoiY, setMoGoiY] = useState(false)
  const [ketQua, setKetQua] = useState<Khach[]>([])
  const [sdt, setSdt] = useState('')
  const [capNhatSo, setCapNhatSo] = useState(false)
  const [viTriMoi, setViTriMoi] = useState('')
  const [ngay, setNgay] = useState(hienNgay(homNayIso()))
  const [dichVu, setDichVu] = useState<DongNhan[]>([])
  const [ghiChu, setGhiChu] = useState('')
  const [loiForm, setLoiForm] = useState('')
  const [lan, setLan] = useState(0)
  const [dangGhi, ghi] = useDangGhi()
  const dangTim = ten.trim() !== '' && !chon
  const ketQuaHien = dangTim ? xepKhachGoiY(ketQua, ten) : []
  const hienGoiY = moGoiY && dangTim

  useEffect(() => {
    let huy = false
    if (ten.trim() === '' || chon) return
    void khach.tim(ten).then((ds) => {
      if (!huy) setKetQua(ds)
    })
    return () => {
      huy = true
    }
  }, [khach, ten, chon, lan])

  function doiTen(v: string) {
    setTen(v)
    // Sửa tên là bỏ khách đã chọn; số tự điền theo khách đó cũng bỏ theo.
    if (chon) setSdt('')
    setChon(undefined)
    setKhachMoi(false)
    setCapNhatSo(false)
    setMoGoiY(true)
    setLoiForm('')
  }

  function dungKhach(k: Khach) {
    setChon(k)
    setTen(k.tenGoc)
    setSdt(k.soDienThoai ?? (laChuoiSo(sdt) ? sdt : ''))
    setKhachMoi(false)
    setCapNhatSo(false)
    setMoGoiY(false)
    setLoiForm('')
  }

  function taoKhachMoi() {
    setKhachMoi(true)
    setMoGoiY(false)
    setLoiForm('')
  }

  async function gui() {
    const iso = docNgay(ngay)
    if (!iso) {
      setLoiForm('Ngày nhận cần theo dạng dd/mm/yyyy.')
      return
    }
    if (!chon && (ten.trim() === '' || laChuoiSo(ten))) {
      setLoiForm('Nhập tên khách hoặc chọn khách trong gợi ý.')
      return
    }
    if (!chon && !khachMoi && khachTrungTen(await khach.danhSach(), ten).length > 0) {
      setMoGoiY(true)
      setLoiForm('Đã có khách tên này. Chọn khách cũ hoặc bấm "+ Khách mới".')
      return
    }
    let moTa: string
    try {
      moTa = ghepMoTa(sangDichVuNhan(dichVu))
    } catch (loiMoTa) {
      setLoiForm(loiMoTa instanceof LoiNghiepVu ? loiMoTa.message : 'Dịch vụ chưa hợp lệ.')
      return
    }
    setLoiForm('')
    const ok = await props.onNhan(async () => {
      const chung = { ngayNhan: iso, moTa, ...(ghiChu.trim() ? { ghiChu } : {}) }
      if (chon) {
        const so = soCanLuu(chon, sdt, capNhatSo)
        if (so !== undefined) await khach.capNhat(chon.id, { soDienThoai: so })
        return { ...chung, khachId: chon.id }
      }
      const moi = await khach.them({
        ten,
        viTri: viTriMoi,
        soDienThoai: sdt.trim() || undefined,
        nguon: 'tu-phieu',
      })
      return { ...chung, khachId: moi.id }
    })
    if (ok) {
      setChon(undefined)
      setTen('')
      setKhachMoi(false)
      setSdt('')
      setCapNhatSo(false)
      setViTriMoi('')
      setDichVu([])
      setGhiChu('')
      setLan((n) => n + 1)
    }
  }

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        void ghi(gui)
      }}
      className="form form-nhan-do"
      aria-label="Nhận đồ"
    >
      <h2>Nhận đồ</h2>

      <fieldset className="chon-khach">
        <legend>Khách</legend>
        <div
          className="tim-dv"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setMoGoiY(false)
          }}
        >
          <label>
            Tên khách
            <input
              type="search"
              value={ten}
              autoComplete="off"
              onFocus={() => setMoGoiY(true)}
              onClick={() => setMoGoiY(true)}
              onChange={(e) => doiTen(e.target.value)}
              onKeyDown={(e) => {
                // Enter không chọn hộ khách và cũng không gửi phiếu từ ô này.
                if (e.key === 'Enter') e.preventDefault()
                if (e.key === 'Escape' && hienGoiY) {
                  e.preventDefault()
                  setMoGoiY(false)
                }
              }}
            />
          </label>
          {hienGoiY && (ketQuaHien.length > 0 || !laChuoiSo(ten)) && (
            <ul className="tim-dv-ds" aria-label="Khách gợi ý">
              <li className="tim-dv-dong">
                <NutDong nhan="Đóng gợi ý khách" onDong={() => setMoGoiY(false)} />
              </li>
              {ketQuaHien.slice(0, TOI_DA_HIEN).map((k) => (
                <li key={k.id}>
                  <button type="button" onClick={() => dungKhach(k)}>
                    <span>{k.tenHienThi}</span>
                    <span className="phu">{k.soDienThoai ?? 'chưa có số'}</span>
                  </button>
                </li>
              ))}
              {ketQuaHien.length > TOI_DA_HIEN && (
                <li className="phu">Còn {ketQuaHien.length - TOI_DA_HIEN} khách nữa, gõ thêm để lọc.</li>
              )}
              {!laChuoiSo(ten) && (
                <li>
                  <button type="button" onClick={taoKhachMoi}>
                    <span>+ Khách mới "{ten.trim()}"</span>
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>
        {chon && (
          <p className="phu khach-trang-thai">
            Khách cũ: <strong>{chon.tenHienThi}</strong>
          </p>
        )}
        {khachMoi && <p className="phu khach-trang-thai">Khách mới</p>}
        <label>
          Số điện thoại
          <input
            value={sdt}
            inputMode="tel"
            autoComplete="off"
            onChange={(e) => {
              setSdt(e.target.value)
              setCapNhatSo(false)
            }}
          />
        </label>
        {chon && laDoiSoKhach(chon, sdt) && (
          <label className="hang">
            <input type="checkbox" checked={capNhatSo} onChange={(e) => setCapNhatSo(e.target.checked)} />
            Cập nhật số cho khách
          </label>
        )}
        {!chon && (
          <label>
            Ghi chú vị trí (tầng 2, B5...)
            <input value={viTriMoi} onChange={(e) => setViTriMoi(e.target.value)} />
          </label>
        )}
      </fieldset>

      <label>
        Ngày nhận (dd/mm/yyyy)
        <input value={ngay} onChange={(e) => setNgay(e.target.value)} inputMode="numeric" required />
      </label>
      <fieldset className="chon-khach">
        <legend>Dịch vụ</legend>
        <ChonDichVuNhan
          bangGia={props.bangGia}
          dong={dichVu}
          onDoi={(d) => {
            setDichVu(d)
            setLoiForm('')
          }}
        />
      </fieldset>
      <label>
        Ghi chú phiếu
        <input value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} placeholder="giặt riêng, gấp sẵn..." />
      </label>
      {loiForm && (
        <p role="alert" className="loi">
          {loiForm}
        </p>
      )}
      <button type="submit" disabled={dangGhi}>
        {dangGhi ? 'Đang ghi…' : 'Nhận đồ'}
      </button>
    </form>
  )
}
