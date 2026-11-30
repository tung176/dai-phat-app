import { useEffect, useState, type FormEvent } from 'react'
import type { GoiYGopTheoCum, Khach, NhatKyGop } from '../core/khach.ts'
import type { DichVuKhach } from '../core/khach-service.ts'
import { LoiNghiepVu } from '../core/types.ts'
import { hienNgay } from './dinh-dang.ts'
import { GoiYGop } from './goi-y-gop-ui.tsx'
import { useTrang } from './dung-trang.ts'
import { PhanTrang } from './phan-trang.tsx'
import { NutDong, ThongBaoNoi } from './co-ban.tsx'
import { escDong, useDangGhi } from './dung-co-ban.ts'
import './khach.css'
import { GopKhachTay } from './gop-khach-tay.tsx'
import { LOI_SO_DIEN_THOAI, soDienThoaiSai } from '../core/goi-y-nhan-do.ts'
import { chuanHoaSoDienThoai } from '../core/khach.ts'
import { mucDungKhach, type MucDungKhach } from '../core/muc-dung.ts'
import type { Phieu } from '../core/types.ts'

function thongBaoLoi(e: unknown): string {
  return e instanceof LoiNghiepVu ? e.message : 'Có lỗi xảy ra, thử lại.'
}

type TabKhach = 'tat-ca' | 'thieu-so' | 'goi-y' | 'nhat-ky'

export function ManHinhKhach(props: { khach: DichVuKhach; phieus: Phieu[]; onDoi: () => void }) {
  const { khach, onDoi } = props
  const mucDung = mucDungKhach(props.phieus)
  const [dangGop, setDangGop] = useState<string>()
  const [ds, setDs] = useState<Khach[]>([])
  const [tong, setTong] = useState(0)
  const [canBoSung, setCanBoSung] = useState<Khach[]>([])
  const [goiY, setGoiY] = useState<GoiYGopTheoCum>({ canXem: [], itKhaNangTrung: [] })
  const [nhatKy, setNhatKy] = useState<NhatKyGop[]>([])
  const [tim, setTim] = useState('')
  const [tab, setTab] = useState<TabKhach>('tat-ca')
  const [moThem, setMoThem] = useState(false)
  const [dangSua, setDangSua] = useState<string>()
  const [loi, setLoi] = useState('')
  const [thongBao, setThongBao] = useState('')

  const [lan, setLan] = useState(0)
  // Ô tìm dùng chung cho "Tất cả" và "Thiếu số".
  const maThieu = new Set(canBoSung.map((k) => k.id))
  const thieuHien = ds.filter((k) => maThieu.has(k.id))
  const hien = tab === 'thieu-so' ? thieuHien : ds
  const phanTrang = useTrang()
  const t = phanTrang.tinh(hien.length)

  // Danh sách khách tải lại mỗi lần gõ tìm; gợi ý gộp và các mục khác chỉ tải lại khi dữ liệu đổi (không tính lại mỗi phím).
  useEffect(() => {
    let huy = false
    void khach.tim(tim).then((a) => {
      if (!huy) setDs(a)
    })
    return () => {
      huy = true
    }
  }, [khach, tim, lan])

  useEffect(() => {
    let huy = false
    void Promise.all([khach.canBoSung(), khach.goiYGopTheoCum(), khach.nhatKyGop(), khach.danhSach()]).then(
      ([b, c, d, tatCa]) => {
        if (huy) return
        setCanBoSung(b)
        setGoiY(c)
        setNhatKy(d)
        setTong(tatCa.length)
      },
    )
    return () => {
      huy = true
    }
  }, [khach, lan])

  async function chay(viec: () => Promise<unknown>, tin?: string): Promise<boolean> {
    try {
      await viec()
      setLoi('')
      setThongBao(tin ?? '')
      setLan((n) => n + 1)
      onDoi()
      return true
    } catch (e) {
      setThongBao('')
      setLoi(thongBaoLoi(e))
      return false
    }
  }

  function xacNhanGop(giuLai: Khach, bo: Khach) {
    const ok = window.confirm(
      `Gộp "${bo.tenHienThi}" vào "${giuLai.tenHienThi}"? Mọi phiếu của "${bo.tenHienThi}" sẽ chuyển sang "${giuLai.tenHienThi}". Có thể hoàn tác sau.`,
    )
    if (!ok) return
    void chay(
      () => khach.gop({ giuLai: giuLai.id, gopVao: [bo.id], xacNhan: true }),
      `Đã gộp "${bo.tenHienThi}" vào "${giuLai.tenHienThi}".`,
    )
  }

  function doiTab(moi: TabKhach) {
    setTab(moi)
    setDangSua(undefined)
    setDangGop(undefined)
    phanTrang.veDau()
  }

  const CAC_TAB: Array<[TabKhach, string]> = [
    ['tat-ca', `Tất cả (${tong})`],
    ['thieu-so', `Thiếu số (${canBoSung.length})`],
    ['goi-y', `Gợi ý gộp (${goiY.canXem.length})`],
    ['nhat-ky', `Nhật ký gộp (${nhatKy.length})`],
  ]
  const laDanhSach = tab === 'tat-ca' || tab === 'thieu-so'

  return (
    <section aria-label="Khách" className="kh">
      <div className="kh-dau">
        <h2>Khách</h2>
        <button type="button" aria-expanded={moThem} onClick={() => setMoThem(!moThem)}>
          + Thêm khách
        </button>
      </div>

      {moThem && (
        <div className="kh-them khung-dong" onKeyDown={escDong(() => setMoThem(false))}>
          <NutDong nhan="Đóng thêm khách" onDong={() => setMoThem(false)} />
          <FormThemKhach khach={khach} onThem={(d) => chay(() => khach.them(d), `Đã thêm khách "${d.ten.trim()}".`)} />
        </div>
      )}

      {laDanhSach && (
        <label className="o-tim">
          Tìm khách
          <input
            type="search"
            value={tim}
            placeholder="Tên, vị trí hoặc số điện thoại"
            autoComplete="off"
            onChange={(e) => {
              setTim(e.target.value)
              phanTrang.veDau()
            }}
          />
        </label>
      )}

      <nav className="loc" aria-label="Lọc khách">
        {CAC_TAB.map(([ma, chu]) => (
          <button key={ma} type="button" aria-pressed={tab === ma} onClick={() => doiTab(ma)}>
            {chu}
          </button>
        ))}
      </nav>

      {laDanhSach && (
        <>
          {hien.length === 0 ? (
            <p>{tim.trim() ? 'Không có khách nào khớp.' : 'Không có khách nào.'}</p>
          ) : (
            <ul className="kh-ds">
              {hien.slice(t.tu, t.den).map((k) => (
                <DongKhach
                  key={k.id}
                  khach={k}
                  thieuSo={tab === 'thieu-so'}
                  dangSua={dangSua === k.id}
                  onSua={(mo) => {
                    setDangSua(mo ? k.id : undefined)
                    setDangGop(undefined)
                  }}
                  dangGop={dangGop === k.id}
                  onMoGop={(mo) => {
                    setDangGop(mo ? k.id : undefined)
                    setDangSua(undefined)
                  }}
                  dichVuKhach={khach}
                  mucDung={mucDung}
                  onGop={(giuLai, bo) =>
                    chay(
                      () => khach.gop({ giuLai: giuLai.id, gopVao: [bo.id], xacNhan: true }),
                      `Đã gộp "${bo.tenHienThi}" vào "${giuLai.tenHienThi}".`,
                    )
                  }
                  onLuu={(d) => chay(() => khach.capNhat(k.id, d), 'Đã lưu thông tin khách.')}
                  onDongY={(v) => void chay(() => khach.datDongYNhanTin(k.id, v))}
                />
              ))}
            </ul>
          )}
          <PhanTrang t={t} tong={hien.length} donVi="khách" />
        </>
      )}

      {tab === 'goi-y' && <GoiYGop goiY={goiY} onGop={xacNhanGop} />}

      {tab === 'nhat-ky' &&
        (nhatKy.length === 0 ? (
          <p>Chưa gộp lần nào.</p>
        ) : (
          <ul className="ds">
            {nhatKy.map((n) => (
              <li key={n.id} className="phieu">
                <div>
                  {hienNgay(n.ngay)}: gộp {n.gopVao.join(', ')} vào {n.giuLai}, chuyển {n.phieuDaChuyen.length} phiếu
                  {n.daHoanTac && ' (đã hoàn tác)'}
                </div>
                {!n.daHoanTac && (
                  <button
                    type="button"
                    onClick={() => void chay(() => khach.hoanTacGop(n.id), 'Đã hoàn tác lần gộp.')}
                  >
                    Hoàn tác
                  </button>
                )}
              </li>
            ))}
          </ul>
        ))}

      <ThongBaoNoi
        loi={loi}
        tin={thongBao}
        onDong={() => {
          setLoi('')
          setThongBao('')
        }}
      />
    </section>
  )
}

function DongKhach(props: {
  khach: Khach
  thieuSo: boolean
  dangSua: boolean
  onSua: (mo: boolean) => void
  onLuu: (d: { ten?: string; viTri?: string; soDienThoai?: string }) => Promise<boolean>
  onDongY: (v: boolean) => void
  dangGop: boolean
  onMoGop: (mo: boolean) => void
  dichVuKhach: DichVuKhach
  mucDung: Map<string, MucDungKhach>
  onGop: (giuLai: Khach, bo: Khach) => Promise<boolean>
}) {
  const { khach: k } = props
  return (
    <li>
      <strong className="kh-ten">{k.tenHienThi}</strong>
      {props.thieuSo ? (
        <SoNhanh khach={k} onLuu={(soDienThoai) => props.onLuu({ soDienThoai })} />
      ) : (
        <span className="kh-sdt">
          {k.soDienThoai ? k.soDienThoai : 'Chưa có số'}
          {k.soDienThoai && !k.dungDuocSo && ' (số chưa đúng)'}
        </span>
      )}
      <label className="kh-tick">
        <input type="checkbox" checked={k.dongYNhanTin === 'dong-y'} onChange={(e) => props.onDongY(e.target.checked)} />
        Đồng ý nhận tin {k.dongYNhanTin === 'chua-hoi' && '(chưa hỏi)'}
      </label>
      <button
        type="button"
        className="phu-nut"
        aria-label={`Sửa ${k.tenHienThi}`}
        aria-expanded={props.dangSua}
        onClick={() => props.onSua(!props.dangSua)}
      >
        Sửa
      </button>
      <button
        type="button"
        className="phu-nut"
        aria-label={`Gộp ${k.tenHienThi} với khách khác`}
        aria-expanded={props.dangGop}
        onClick={() => props.onMoGop(!props.dangGop)}
      >
        Gộp với khách khác
      </button>
      {props.dangGop && (
        <GopKhachTay
          khach={props.dichVuKhach}
          goc={k}
          mucDung={props.mucDung}
          onGop={props.onGop}
          onDong={() => props.onMoGop(false)}
        />
      )}
      {props.dangSua && <FormSuaKhach khach={k} onLuu={props.onLuu} onDong={() => props.onSua(false)} />}
    </li>
  )
}

function FormSuaKhach(props: {
  khach: Khach
  onLuu: (d: { ten: string; viTri: string; soDienThoai: string }) => Promise<boolean>
  onDong: () => void
}) {
  const { khach: k } = props
  const [ten, setTen] = useState(k.tenGoc)
  const [viTri, setViTri] = useState(k.viTri ?? '')
  const [sdt, setSdt] = useState(k.soDienThoai ?? '')
  const [loiSo, setLoiSo] = useState(false)
  const [dangGhi, ghi] = useDangGhi()

  return (
    <form
      className="kh-sua khung-dong"
      aria-label={`Sửa khách ${k.tenHienThi}`}
      onKeyDown={escDong(props.onDong)}
      onSubmit={(e) => {
        e.preventDefault()
        // Giữ nguyên số cũ (dù sai) thì không chặn việc sửa tên.
        if (soDienThoaiSai(sdt) && chuanHoaSoDienThoai(sdt).soDienThoai !== k.soDienThoai) {
          setLoiSo(true)
          return
        }
        void ghi(async () => {
          if (await props.onLuu({ ten, viTri, soDienThoai: sdt })) props.onDong()
        })
      }}
    >
      <NutDong nhan="Đóng sửa khách" onDong={props.onDong} />
      <label>
        Tên khách
        <input value={ten} onChange={(e) => setTen(e.target.value)} autoFocus required />
      </label>
      <label>
        Ghi chú vị trí
        <input value={viTri} onChange={(e) => setViTri(e.target.value)} />
      </label>
      <label>
        Số điện thoại
        <input
          value={sdt}
          onChange={(e) => {
            setSdt(e.target.value)
            setLoiSo(false)
          }}
          inputMode="tel"
        />
      </label>
      {loiSo && (
        <p role="alert" className="loi">
          {LOI_SO_DIEN_THOAI}
        </p>
      )}
      <button type="submit" disabled={dangGhi}>
        {dangGhi ? 'Đang lưu…' : 'Lưu'}
      </button>
    </form>
  )
}

interface DauVaoForm {
  ten: string
  viTri?: string
  soDienThoai?: string
}

function FormThemKhach(props: { khach: DichVuKhach; onThem: (d: DauVaoForm) => Promise<boolean> }) {
  const [ten, setTen] = useState('')
  const [viTri, setViTri] = useState('')
  const [sdt, setSdt] = useState('')
  const [giong, setGiong] = useState<Khach[]>([])
  const [loiSo, setLoiSo] = useState(false)
  const [dangGhi, ghi] = useDangGhi()

  useEffect(() => {
    let huy = false
    void (ten.trim() ? props.khach.goiYKhop(ten) : Promise.resolve([])).then((k) => {
      if (!huy) setGiong(k)
    })
    return () => {
      huy = true
    }
  }, [props.khach, ten])

  function gui(e: FormEvent) {
    e.preventDefault()
    if (soDienThoaiSai(sdt)) {
      setLoiSo(true)
      return
    }
    void ghi(async () => {
      // Lỗi thì giữ nguyên chữ đã gõ để sửa.
      if (!(await props.onThem({ ten, viTri: viTri || undefined, soDienThoai: sdt || undefined }))) return
      setTen('')
      setViTri('')
      setSdt('')
    })
  }

  return (
    <form onSubmit={gui} className="form" aria-label="Thêm khách">
      <h2>Thêm khách</h2>
      <label>
        Tên khách
        <input value={ten} onChange={(e) => setTen(e.target.value)} autoFocus required />
      </label>
      {giong.length > 0 && (
        <p role="note" className="phu">
          Đã có khách tên giống: {giong.map((k) => k.tenHienThi).join('; ')}. Kiểm tra trước khi thêm.
        </p>
      )}
      <label>
        Ghi chú vị trí
        <input value={viTri} onChange={(e) => setViTri(e.target.value)} placeholder="tầng 2, B5..." />
      </label>
      <label>
        Số điện thoại (không bắt buộc)
        <input
          value={sdt}
          onChange={(e) => {
            setSdt(e.target.value)
            setLoiSo(false)
          }}
          inputMode="tel"
        />
      </label>
      {loiSo && (
        <p role="alert" className="loi">
          {LOI_SO_DIEN_THOAI}
        </p>
      )}
      <button type="submit" disabled={dangGhi}>
        {dangGhi ? 'Đang thêm…' : 'Thêm khách'}
      </button>
    </form>
  )
}

function SoNhanh(props: { khach: Khach; onLuu: (sdt: string) => Promise<boolean> }) {
  const [sdt, setSdt] = useState(props.khach.soDienThoai ?? '')
  const [dangGhi, ghi] = useDangGhi()
  const { khach: k } = props
  return (
    <form
      className="kh-nhanh"
      onSubmit={(e) => {
        e.preventDefault()
        if (sdt.trim() !== '' && !soDienThoaiSai(sdt)) void ghi(() => props.onLuu(sdt))
      }}
    >
      <input
        aria-label={`Số điện thoại ${k.tenHienThi}`}
        placeholder={k.soDienThoai ? 'Số chưa đúng' : 'Thiếu số'}
        value={sdt}
        onChange={(e) => setSdt(e.target.value)}
        inputMode="tel"
      />
      <button type="submit" disabled={dangGhi || soDienThoaiSai(sdt)} title={soDienThoaiSai(sdt) ? LOI_SO_DIEN_THOAI : undefined}>
        Lưu số
      </button>
    </form>
  )
}
