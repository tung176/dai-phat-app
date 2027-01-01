import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import type { DichVu } from '../core/bang-gia.ts'
import { ghepMoTa } from '../core/dong-nhan-do.ts'
import {
  goiYTheoSo,
  kiemKhachMoi,
  laChuoiSo,
  laDoiSoKhach,
  nhacSoDienThoai,
  soCanLuu,
  xepKhachGoiY,
} from '../core/goi-y-nhan-do.ts'
import { vietHoaDau } from '../core/khach.ts'
import type { MucDungKhach } from '../core/muc-dung.ts'
import type { Khach } from '../core/khach.ts'
import type { DichVuKhach } from '../core/khach-service.ts'
import type { DauVaoNhanDo } from '../core/phieu-service.ts'
import { LoiNghiepVu } from '../core/types.ts'
import { ChonDichVuNhan } from './chon-dich-vu.tsx'
import { giuTrongCuaSo } from './dung-co-ban.ts'
import { NutDong } from './co-ban.tsx'
import { useDangGhi } from './dung-co-ban.ts'
import { docNgay, hienNgay, homNayIso } from './dinh-dang.ts'
import { sangDichVuNhan, type DongNhan } from './form-tien.ts'
import { ONgay } from './o-ngay.tsx'

const TOI_DA_HIEN = 8

/** Từ mỗi ô (data-o) bấm Enter hoặc bấm chuột ra chỗ trống thì sang ô này. */
const O_KE_TIEP: Record<string, string> = {
  ten: '[data-o="sdt"]',
  sdt: '[data-o="ngay"]',
  'vi-tri': '[data-o="ngay"]',
  ngay: '[data-o="dich-vu"] input[type="search"]',
}

/**
 * Nhận đồ: gõ tên (hoặc số điện thoại) để gợi ý khách cũ, bấm mới chọn; không bao giờ tự gán.
 * Khách đến nhiều được gợi ý trước. Số đã có người dùng, hoặc trùng tên mà số không đủ để phân biệt,
 * thì phải chọn khách cũ hoặc bấm tạo khách mới.
 * `onNhan` nhận hàm tạo đầu vào: khách chỉ được tạo hoặc sửa số khi bấm Nhận đồ và dữ liệu hợp lệ.
 */
export function FormNhanDo(props: {
  khach: DichVuKhach
  bangGia: DichVu[]
  mucDung: Map<string, MucDungKhach>
  onNhan: (taoDauVao: () => Promise<DauVaoNhanDo>) => Promise<boolean>
}) {
  const { khach } = props
  const [chon, setChon] = useState<Khach>()
  const [ten, setTen] = useState('')
  const [khachMoi, setKhachMoi] = useState(false)
  const [moGoiY, setMoGoiY] = useState(false)
  const [ketQua, setKetQua] = useState<Khach[]>([])
  /** Khách đang cần hỏi (cùng số hoặc cùng tên), đưa lên đầu danh sách gợi ý. */
  const [canHoi, setCanHoi] = useState<Khach[]>([])
  const [sdt, setSdt] = useState('')
  const [moGoiYSo, setMoGoiYSo] = useState(false)
  /** Danh sách khách để gợi ý theo số, tải lại mỗi lần vào ô số. */
  const [dsTheoSo, setDsTheoSo] = useState<Khach[]>([])
  const [capNhatSo, setCapNhatSo] = useState(false)
  const [viTriMoi, setViTriMoi] = useState('')
  const [ngay, setNgay] = useState(hienNgay(homNayIso()))
  const [dichVu, setDichVu] = useState<DongNhan[]>([])
  const [ghiChu, setGhiChu] = useState('')
  const [loiForm, setLoiForm] = useState('')
  const [lan, setLan] = useState(0)
  const [dangGhi, ghi] = useDangGhi()
  const dangTim = ten.trim() !== '' && !chon
  const daXep = dangTim ? xepKhachGoiY(ketQua, ten, props.mucDung) : []
  const ketQuaHien = dangTim ? [...canHoi, ...daXep.filter((k) => !canHoi.some((x) => x.id === k.id))] : []
  const hienGoiY = moGoiY && dangTim
  const goiYSo = goiYTheoSo(dsTheoSo, sdt, props.mucDung).filter((k) => k.id !== chon?.id)
  const hienGoiYSo = moGoiYSo && goiYSo.length > 0
  // Số đang lưu của khách đã chọn mà chưa sửa thì không nhắc.
  const chuaSuaSo = chon?.soDienThoai !== undefined && sdt === chon.soDienThoai
  const nhacSo = chuaSuaSo ? undefined : nhacSoDienThoai(sdt)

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
    setCanHoi([])
    setMoGoiY(true)
    setLoiForm('')
  }

  function dungKhach(k: Khach) {
    setChon(k)
    setTen(vietHoaDau(k.tenGoc))
    setSdt(k.soDienThoai ?? sdt)
    setMoGoiYSo(false)
    setKhachMoi(false)
    setCapNhatSo(false)
    setCanHoi([])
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
    if (!chon && !khachMoi) {
      const hoi = kiemKhachMoi(await khach.danhSach(), ten, sdt)
      if (hoi) {
        setCanHoi(hoi.khach)
        setMoGoiY(true)
        setLoiForm(
          hoi.lyDo === 'trung-so'
            ? `Số này đang là của ${hoi.khach.map((k) => k.tenHienThi).join(', ')}. Chọn khách đó hoặc bấm "+ Khách mới".`
            : 'Đã có khách tên này. Chọn khách cũ hoặc bấm "+ Khách mới".',
        )
        return
      }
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
      setCanHoi([])
      setViTriMoi('')
      setDichVu([])
      setGhiChu('')
      setLan((n) => n + 1)
    }
  }

  const khungNhap = useRef<HTMLFormElement>(null)
  /** Đưa con trỏ sang ô kế tiếp của ô `tu`; đóng các gợi ý đang mở. */
  function sangO(tu: string) {
    setMoGoiY(false)
    setMoGoiYSo(false)
    khungNhap.current?.querySelector<HTMLElement>(O_KE_TIEP[tu]!)?.focus()
  }
  const enterSang = (tu: string) => (e: KeyboardEvent<HTMLInputElement>) => {
    // Bộ gõ tiếng Việt đang ghép chữ thì Enter chỉ để chốt chữ.
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    sangO(tu)
  }

  // Điền xong rồi bấm chuột ra chỗ trống thì cũng sang ô kế tiếp. Bấm vào nút, ô khác thì như thường.
  const sangORef = useRef(sangO)
  useEffect(() => {
    sangORef.current = sangO
  })
  useEffect(() => {
    const bamNgoai = (e: MouseEvent) => {
      const o = document.activeElement
      if (e.button !== 0 || !(o instanceof HTMLInputElement) || !khungNhap.current?.contains(o)) return
      const tu = o.dataset.o
      const dich = e.target as HTMLElement
      // Ô còn trống thì cho rời ô; bấm thanh cuộn hay trong danh sách gợi ý thì bỏ qua.
      if (!tu || !o.value.trim() || e.offsetX > dich.clientWidth && dich.clientWidth > 0) return
      if (dich.closest('input, select, textarea, button, a, label, .tim-dv-ds')) return
      e.preventDefault()
      sangORef.current(tu)
    }
    document.addEventListener('mousedown', bamNgoai)
    return () => document.removeEventListener('mousedown', bamNgoai)
  }, [])

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        void ghi(gui)
      }}
      className="form form-nhan-do"
      aria-label="Nhận đồ"
      ref={khungNhap}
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
              data-o="ten"
              value={ten}
              autoComplete="off"
              onFocus={() => setMoGoiY(true)}
              onClick={() => setMoGoiY(true)}
              onChange={(e) => doiTen(e.target.value)}
              // Viết hoa khi rời ô, không đổi chữ giữa lúc đang gõ tiếng Việt.
              onBlur={() => setTen(vietHoaDau)}
              onKeyDown={(e) => {
                // Enter không chọn hộ khách và cũng không gửi phiếu: chỉ sang ô số điện thoại.
                enterSang('ten')(e)
                if (e.key === 'Escape' && hienGoiY) {
                  e.preventDefault()
                  setMoGoiY(false)
                }
              }}
            />
          </label>
          {hienGoiY && (ketQuaHien.length > 0 || !laChuoiSo(ten)) && (
            <ul className="tim-dv-ds" aria-label="Khách gợi ý" ref={giuTrongCuaSo}>
              <li className="tim-dv-dong">
                <span className="phu">Khách đến nhiều xếp trước</span>
                <NutDong nhan="Đóng gợi ý khách" onDong={() => setMoGoiY(false)} />
              </li>
              {ketQuaHien.slice(0, TOI_DA_HIEN).map((k) => (
                <li key={k.id}>
                  <button type="button" onClick={() => dungKhach(k)}>
                    <span>{k.tenHienThi}</span>
                    <span className="phu">
                      {k.soDienThoai ?? 'chưa có số'} · {props.mucDung.get(k.id)?.soLan ?? 0} lần
                    </span>
                  </button>
                </li>
              ))}
              {ketQuaHien.length > TOI_DA_HIEN && (
                <li className="phu">Còn {ketQuaHien.length - TOI_DA_HIEN} khách nữa, gõ thêm để lọc.</li>
              )}
              {!laChuoiSo(ten) && (
                <li>
                  <button type="button" onClick={taoKhachMoi}>
                    <span>+ Khách mới "{vietHoaDau(ten)}"</span>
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
        <div
          className="tim-dv"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setMoGoiYSo(false)
          }}
        >
          <label>
            Số điện thoại
            <input
              data-o="sdt"
              value={sdt}
              inputMode="tel"
              autoComplete="off"
              onFocus={() => void khach.danhSach().then(setDsTheoSo)}
              onChange={(e) => {
                setSdt(e.target.value)
                setMoGoiYSo(true)
                setCapNhatSo(false)
                setCanHoi([])
                setLoiForm('')
              }}
              onKeyDown={(e) => {
                // Enter sang ngày nhận, không gửi phiếu; đang mở gợi ý thì Esc chỉ đóng gợi ý.
                enterSang('sdt')(e)
                if (!hienGoiYSo) return
                if (e.key === 'Escape') {
                  e.preventDefault()
                  setMoGoiYSo(false)
                }
              }}
            />
          </label>
          {hienGoiYSo && (
            <ul className="tim-dv-ds" aria-label="Số điện thoại gợi ý" ref={giuTrongCuaSo}>
              <li className="tim-dv-dong">
                <span className="phu">Khách đến nhiều xếp trước</span>
                <NutDong nhan="Đóng gợi ý số điện thoại" onDong={() => setMoGoiYSo(false)} />
              </li>
              {goiYSo.slice(0, TOI_DA_HIEN).map((k) => (
                <li key={k.id}>
                  <button type="button" onClick={() => dungKhach(k)}>
                    <span>{k.soDienThoai}</span>
                    <span className="phu">
                      {k.tenHienThi} · {props.mucDung.get(k.id)?.soLan ?? 0} lần
                    </span>
                  </button>
                </li>
              ))}
              {goiYSo.length > TOI_DA_HIEN && (
                <li className="phu">Còn {goiYSo.length - TOI_DA_HIEN} khách nữa, gõ thêm để lọc.</li>
              )}
            </ul>
          )}
        </div>
        {nhacSo && <p className="phu khach-trang-thai">{nhacSo}</p>}
        {chon && laDoiSoKhach(chon, sdt) && (
          <label className="hang">
            <input type="checkbox" checked={capNhatSo} onChange={(e) => setCapNhatSo(e.target.checked)} />
            Cập nhật số cho khách
          </label>
        )}
        {!chon && (
          <label>
            Ghi chú vị trí (tầng 2, B5...)
            <input data-o="vi-tri" value={viTriMoi} onChange={(e) => setViTriMoi(e.target.value)} onKeyDown={enterSang('vi-tri')} />
          </label>
        )}
      </fieldset>

      <label>
        Ngày nhận (dd/mm/yyyy)
        <ONgay data-o="ngay" value={ngay} onDoi={setNgay} onKeyDown={enterSang('ngay')} required />
      </label>
      <fieldset className="chon-khach" data-o="dich-vu">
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
