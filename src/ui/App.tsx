import { useCallback, useEffect, useMemo, useState } from 'react'
import { LoiNghiepVu, type Phieu, type PhuongThuc } from '../core/types.ts'
import { taoDichVuThat, type HeThongDichVu, type KetNoiSheets } from './dich-vu.ts'
import { ChiBaoDongBo, ManCaiDat } from './cai-dat.tsx'
import { useTrangThaiDongBo } from './dung-trang-thai-dong-bo.ts'
import { ManHinhKhach } from './khach-ui.tsx'
import { ManCaiDatSuaSai, ManXemLai } from './sua-sai-ui.tsx'
import { CAI_DAT_MAC_DINH, type CongTacChucNang } from '../core/nhat-ky-phieu.ts'
import { hienNgay, hienTien, homNayIso } from './dinh-dang.ts'
import { ManNhomKhach } from './nhom-khach-ui.tsx'
import { taoLuuNguongNhom } from '../core/nhom-khach-cai-dat.ts'
import { ManNhapLo } from './nhap-lo-ui.tsx'
import ManBaoCao from './ManBaoCao.tsx'
import { useBangGia } from './bang-gia-dung.ts'
import { ManNhapLichSu } from './nhap-lich-su-ui.tsx'
import { ManPhieu } from './man-phieu.tsx'
import { ThongBaoNoi } from './co-ban.tsx'
import { MucDungDichVu } from './dung-muc-dung.ts'
import { mucDungDichVu } from '../core/muc-dung.ts'
import { ManDoChuaLay } from './man-do-chua-lay.tsx'
import { ManBangGia } from './man-bang-gia.tsx'
import type { HanhDongPhieu } from './dong-phieu-ui.tsx'
import { MENU, diaChiMan, manTuDiaChi, type Man } from './man-hinh.ts'
import './khung.css'

/** Thanh tab dưới đáy trên điện thoại; các màn còn lại nằm trong "Khác". */
const TAB_DIEN_THOAI: Man[] = ['phieu', 'do-chua-lay', 'khach', 'bao-cao']

const tinDaTra = (tien: number, ngay: string, pt: PhuongThuc) =>
  `Đã trả khách ${hienTien(tien)}, ${pt === 'tien-mat' ? 'tiền mặt' : 'chuyển khoản'}, ngày ${hienNgay(ngay)}.`

function thongBaoLoi(e: unknown): string {
  return e instanceof LoiNghiepVu ? e.message : 'Có lỗi xảy ra, thử lại.'
}

export default function App() {
  const [kn] = useState<KetNoiSheets>(taoDichVuThat)
  const he = kn.he
  const bangGia = useBangGia(kn)
  const dv = he.phieu
  const [luuNguongNhom] = useState(() => taoLuuNguongNhom(localStorage))
  const [man, setMan] = useState<Man>(() => manTuDiaChi(window.location.hash))
  const [moKhac, setMoKhac] = useState(false)
  const [ds, setDs] = useState<Phieu[]>([])
  const [loi, setLoi] = useState('')
  const [tin, setTin] = useState('')
  const [chuaXem, setChuaXem] = useState(0)
  const [congTac, setCongTac] = useState<CongTacChucNang>(CAI_DAT_MAC_DINH.congTac)

  const lamMoiGiamSat = useCallback(
    (h: HeThongDichVu) =>
      Promise.all([
        h.suaSai.soChuaXem().then(setChuaXem),
        h.suaSai.caiDat().then((c) => setCongTac(c.congTac)),
      ]).then(() => undefined),
    [],
  )

  useEffect(() => {
    void dv.danhSach().then(setDs)
    void lamMoiGiamSat(he)
  }, [dv, he, lamMoiGiamSat])

  // Kho báo có thay đổi (đồng bộ kéo bản mới về...): đọc lại danh sách từ bản đệm.
  const docLai = useCallback(() => {
    void dv.danhSach().then(setDs)
    void lamMoiGiamSat(he)
  }, [dv, he, lamMoiGiamSat])
  const trangThaiDongBo = useTrangThaiDongBo(kn, docLai)

  const chayThaoTac = useCallback(
    async (viec: () => Promise<unknown>, xong: string): Promise<boolean> => {
      try {
        await viec()
        setLoi('')
        setTin(xong)
        setDs(await he.phieu.danhSach())
        await lamMoiGiamSat(he)
        return true
      } catch (e) {
        setTin('')
        setLoi(thongBaoLoi(e))
        return false
      }
    },
    [he, lamMoiGiamSat],
  )

  const hanhDong: HanhDongPhieu = {
    suaSai: he.suaSai,
    congTac,
    bangGia,
    chay: (viec) => chayThaoTac(viec, 'Đã lưu thay đổi.'),
    onChot: (id, tien, chiTiet, moTa) =>
      chayThaoTac(() => dv.chotTien(id, tien, chiTiet, moTa), 'Đã chốt tiền, phiếu chuyển sang Chờ trả khách.'),
    onTra: (id, tien, ngay, pt) =>
      chayThaoTac(() => dv.traKhach(id, { ngayTra: ngay, phuongThuc: pt }), tinDaTra(tien, ngay, pt)),
    onChotVaTra: (id, tien, chiTiet, moTa, ngay, pt) =>
      chayThaoTac(async () => {
        await dv.chotTien(id, tien, chiTiet, moTa)
        await dv.traKhach(id, { ngayTra: ngay, phuongThuc: pt })
      }, tinDaTra(tien, ngay, pt)),
    onDong: (id, lyDo) => chayThaoTac(() => he.suaSai.huy(id, lyDo), 'Đã đóng phiếu.'),
  }

  const soDungDichVu = useMemo(() => mucDungDichVu(ds, bangGia), [ds, bangGia])

  const soDoChuaLay = useMemo(
    () => ds.filter((p) => p.nhan === 'Chưa tính tiền' || p.nhan === 'Chờ trả khách').length,
    [ds],
  )
  const doiDs = () => void dv.danhSach().then(setDs)
  const doiGiamSat = () => void lamMoiGiamSat(he)

  const hienMan = useCallback((m: Man) => {
    setMan(m)
    setLoi('')
    setTin('')
    setMoKhac(false)
    window.scrollTo(0, 0)
  }, [])

  // Địa chỉ đổi (bấm menu, nút Back, sửa tay) thì hiện màn tương ứng.
  useEffect(() => {
    const doi = () => hienMan(manTuDiaChi(window.location.hash))
    window.addEventListener('hashchange', doi)
    return () => window.removeEventListener('hashchange', doi)
  }, [hienMan])

  function chonMan(m: Man) {
    if (window.location.hash !== diaChiMan(m)) window.location.hash = diaChiMan(m)
    hienMan(m)
  }

  function soCua(m: Man) {
    const dem = m === 'do-chua-lay' ? soDoChuaLay : m === 'xem-lai' ? chuaXem : 0
    return (
      dem > 0 && (
        <span className={m === 'xem-lai' ? 'so-chua-xem' : 'so-dem'} aria-label={`${dem} mục`}>
          {dem}
        </span>
      )
    )
  }

  /** Menu trên máy tính là liên kết thật: chuột phải, Ctrl + bấm, chuột giữa đều mở được tab mới. */
  function lienKetMan([m, ten]: [Man, string]) {
    return (
      <a
        key={m}
        href={diaChiMan(m)}
        aria-current={man === m ? 'page' : undefined}
        onClick={(e) => {
          if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return
          e.preventDefault()
          chonMan(m)
        }}
      >
        {ten}
        {soCua(m)}
      </a>
    )
  }

  function nutMan([m, ten]: [Man, string]) {
    return (
      <button
        key={m}
        type="button"
        aria-pressed={man === m}
        aria-current={man === m ? 'page' : undefined}
        onClick={() => chonMan(m)}
      >
        {ten}
        {soCua(m)}
      </button>
    )
  }

  return (
    <MucDungDichVu.Provider value={soDungDichVu}>
    <div className="khung">
      <header className="khung-dau">
        <h1>
          <span className="khung-logo" aria-hidden="true">
            GĐ
          </span>
          Giặt Là Đại Phát
        </h1>
        <ChiBaoDongBo trangThai={trangThaiDongBo} onMoCaiDat={() => chonMan('cai-dat')} />
      </header>
      <nav className="khung-nav" aria-label="Màn hình">
        {MENU.map(lienKetMan)}
      </nav>
      <main className="khung-noi-dung">
        {(man === 'phieu' || man === 'do-chua-lay') && (
          <ThongBaoNoi
            loi={loi}
            tin={tin}
            onDong={() => {
              setLoi('')
              setTin('')
            }}
          />
        )}
        {man === 'phieu' && (
          <ManPhieu
            phieus={ds}
            khach={he.khach}
            hanhDong={hanhDong}
            onNhan={(tao) => chayThaoTac(async () => dv.nhanDo(await tao()), 'Đã nhận đồ.')}
          />
        )}
        {man === 'do-chua-lay' && <ManDoChuaLay phieus={ds} homNay={homNayIso()} hanhDong={hanhDong} />}
        {man === 'khach' && <ManHinhKhach khach={he.khach} phieus={ds} onDoi={doiDs} />}
        {man === 'bao-cao' && <ManBaoCao phieus={ds} bangGia={bangGia} homNay={homNayIso()} />}
        {man === 'nhap-lo' && <ManNhapLo nhapLo={he.nhapLo} bangGia={bangGia} onDoi={docLai} />}
        {man === 'nhap-lich-su' && <ManNhapLichSu nhapLichSu={he.nhapLichSu} bangGia={bangGia} onDoi={doiDs} />}
        {man === 'nhom-khach' && (
          <ManNhomKhach nhomKhach={he.nhomKhach} luuNguong={luuNguongNhom} homNay={homNayIso()} />
        )}
        {man === 'xem-lai' && <ManXemLai suaSai={he.suaSai} onDoi={doiGiamSat} />}
        {man === 'bang-gia' && (
          <ManBangGia
            bangGia={he.bangGia}
            dongBoNgay={() => kn.dongBo.dongBo()}
            daCaiDongBo={kn.luu.doc() !== null}
          />
        )}
        {man === 'cai-dat' && (
          <>
            <ManCaiDat ketNoi={kn} />
            <ManCaiDatSuaSai suaSai={he.suaSai} onDoi={doiGiamSat} />
          </>
        )}
      </main>
      <nav className="khung-tab" aria-label="Màn hình trên điện thoại">
        {MENU.filter(([m]) => TAB_DIEN_THOAI.includes(m)).map(([m, ten]) => (
          <button key={m} type="button" aria-pressed={man === m} onClick={() => chonMan(m)}>
            {ten}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={!TAB_DIEN_THOAI.includes(man)}
          aria-expanded={moKhac}
          onClick={() => setMoKhac(!moKhac)}
        >
          Khác
        </button>
      </nav>
      {moKhac && (
        <div className="khung-khac" onClick={() => setMoKhac(false)}>
          <div role="group" aria-label="Khác" onClick={(e) => e.stopPropagation()}>
            {MENU.filter(([m]) => !TAB_DIEN_THOAI.includes(m)).map(nutMan)}
          </div>
        </div>
      )}
      <button
        type="button"
        className="len-dau"
        aria-label="Lên đầu trang"
        title="Lên đầu trang"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        ↑
      </button>
      <div className="xoay-doc">Xoay dọc điện thoại để sử dụng</div>
    </div>
    </MucDungDichVu.Provider>
  )
}
