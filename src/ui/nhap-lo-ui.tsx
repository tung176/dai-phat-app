import { OTien } from './o-tien.tsx'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { DichVu } from '../core/bang-gia.ts'
import {
  docBangDoiChieu,
  xuatBangDoiChieu,
  type BangDoiChieu,
  type DongSo,
  type TruongO,
} from '../core/nhap-lo.ts'
import type {
  DichVuNhapLo,
  KetQuaGhiPhieu,
  KetQuaXemTruoc,
  LoaiPhieuDuKien,
  PhieuDuKien,
  QuyetDinhNhapLo,
} from '../core/nhap-lo-service.ts'
import { LoiNghiepVu } from '../core/types.ts'
import { NutDong } from './co-ban.tsx'
import { khongCanDichVu, kiemTraThe, useBanNhap } from './dung-ban-nhap.ts'
import { useDangGhi } from './dung-co-ban.ts'
import { TheDichVu } from './the-dich-vu.tsx'
import { SoSanhTrung } from './so-sanh-trung.tsx'
import { laDoiSoKhach } from '../core/goi-y-nhan-do.ts'
import { khachChonSan } from '../core/khach-chon-san.ts'
import { useAnhSo } from './dung-anh-so.ts'
import { KhungAnhSo } from './khung-anh-so.tsx'
import { docNgay, hienNgay, hienTien, homNayIso } from './dinh-dang.ts'
import { vietHoaDau } from '../core/khach.ts'
import { ONgay } from './o-ngay.tsx'
import './nhap-lo.css'

const TEN_LOAI: Record<LoaiPhieuDuKien, string> = {
  tam: 'Phiếu tạm (chưa tính tiền)',
  'cho-tra': 'Chờ trả khách',
  'da-tra': 'Đã trả',
  'can-hoi': 'Cần hỏi, chưa ghi',
  'bo-qua': 'Bỏ qua (đã có trong KiotViet)',
  'da-nhap': 'Đã nhập trước đó',
  trung: 'Đã xác nhận trùng, không ghi',
}

function bangTrong(): BangDoiChieu {
  return { lo: `so-${homNayIso()}`, dong: [] }
}

function maMoi(dong: DongSo[]): string {
  const so = dong.map((d) => /^d(\d+)$/.exec(d.ma)?.[1]).filter(Boolean).map(Number)
  return `d${Math.max(0, ...so) + 1}`
}

/** Ô nhập có bản nháp: chỉ ghi vào bảng khi đọc được; sai thì viền đỏ. Sửa ô là bỏ tô vàng của ô đó. */
function O(props: {
  nhan: string
  gia: string
  vang: boolean
  doc: (chuoi: string) => boolean
  onDoi: (chuoi: string) => void
  inputMode?: 'numeric'
  rong?: boolean
  /** Ô ngày dd/mm/yyyy: chọn theo từng cụm. */
  ngay?: boolean
  /** Ô tiền: gõ tắt theo nghìn. */
  tien?: boolean
}) {
  const [nhap, setNhap] = useState(props.gia)
  const [dangSua, setDangSua] = useState(false)
  const hienGia = dangSua ? nhap : props.gia
  const sai = dangSua && !props.doc(nhap)
  const chung = {
    value: hienGia,
    inputMode: props.inputMode,
    className: `${props.vang ? 'nl-vang' : ''} ${sai ? 'nl-sai' : ''}`,
    'aria-invalid': sai,
    onFocus: () => {
      setNhap(props.gia)
      setDangSua(true)
    },
    onBlur: () => setDangSua(false),
  }
  const doi = (v: string) => {
    setNhap(v)
    if (props.doc(v)) props.onDoi(v)
  }
  return (
    <label className={props.rong ? 'nl-rong' : undefined}>
      <span className="nl-nhan">{props.nhan}</span>
      {props.ngay ? (
        <ONgay {...chung} onDoi={doi} />
      ) : props.tien ? (
        <OTien {...chung} onDoi={doi} />
      ) : (
        <input {...chung} onChange={(e) => doi(e.target.value)} />
      )}
    </label>
  )
}

function DongBang(props: {
  d: DongSo
  capNhat: (moi: DongSo) => void
  xoa: () => void
}) {
  const { d } = props
  const vang = (t: TruongO) => d.khongChac?.includes(t) === true
  /** Sửa một ô thì ô đó hết "không chắc". */
  const sua = (t: TruongO | undefined, thay: Partial<DongSo>) => {
    const conLai = (d.khongChac ?? []).filter((x) => x !== t)
    const moi = Object.fromEntries(
      Object.entries({ ...d, ...thay }).filter(([, v]) => v !== undefined),
    ) as unknown as DongSo
    if (conLai.length > 0) moi.khongChac = conLai
    else delete moi.khongChac
    props.capNhat(moi)
  }
  const chuoiNgay = (n?: string) => hienNgay(n)
  const suaNgay = (t: 'ngayNhan' | 'ngayTra', chuoi: string) => {
    const iso = docNgay(chuoi)
    if (iso) sua(t, { [t]: iso })
    else if (chuoi.trim() === '') sua(t, { [t]: undefined })
  }
  return (
    <li className="nl-dong">
      <O nhan="Khách" gia={d.khach} vang={vang('khach')} doc={() => true} onDoi={(v) => sua('khach', { khach: v.trim() })} />
      <O nhan="Ghi chú vị trí" gia={d.viTri ?? ''} vang={vang('viTri')} doc={() => true} onDoi={(v) => sua('viTri', { viTri: v.trim() || undefined })} />
      <O nhan="Số điện thoại" gia={d.soDienThoai ?? ''} vang={vang('soDienThoai')} doc={() => true} onDoi={(v) => sua('soDienThoai', { soDienThoai: v.trim() || undefined })} />
      <O nhan="Mô tả" gia={d.moTa} vang={vang('moTa')} doc={() => true} onDoi={(v) => sua('moTa', { moTa: v.trim() })} rong />
      <O
        nhan="Tiền (đ)"
        gia={d.tien === undefined ? '' : String(d.tien)}
        vang={vang('tien')}
        tien
        doc={(v) => v.trim() === '' || /^[\d.\s]+$/.test(v)}
        onDoi={(v) => {
          const so = Number(v.replace(/[.\s]/g, ''))
          sua('tien', { tien: v.trim() === '' || !(so > 0) ? undefined : so })
        }}
      />
      <O nhan="Ngày nhận (dd/mm/yyyy)" gia={chuoiNgay(d.ngayNhan)} vang={vang('ngayNhan')} ngay doc={(v) => v.trim() === '' || docNgay(v) !== undefined} onDoi={(v) => suaNgay('ngayNhan', v)} />
      <O nhan="Ngày trả (dd/mm/yyyy)" gia={chuoiNgay(d.ngayTra)} vang={vang('ngayTra')} ngay doc={(v) => v.trim() === '' || docNgay(v) !== undefined} onDoi={(v) => suaNgay('ngayTra', v)} />
      <O nhan="Nhóm (ngoặc nhọn)" gia={d.nhom ?? ''} vang={false} doc={() => true} onDoi={(v) => sua(undefined, { nhom: v.trim() || undefined })} />
      <div className="nl-dau">
        <label className={vang('tienMat') ? 'nl-vang' : undefined}>
          <input type="checkbox" checked={d.tienMat === true} onChange={(e) => sua('tienMat', { tienMat: e.target.checked || undefined })} />
          Tiền mặt
        </label>
        <label className={vang('chuyenKhoan') ? 'nl-vang' : undefined}>
          <input type="checkbox" checked={d.chuyenKhoan === true} onChange={(e) => sua('chuyenKhoan', { chuyenKhoan: e.target.checked || undefined })} />
          Chuyển khoản
        </label>
        <button type="button" className="nl-xoa" onClick={props.xoa} aria-label={`Xóa dòng ${d.ma}`}>
          Xóa dòng
        </button>
      </div>
      {(d.khongChac?.length ?? 0) > 0 && <p className="nl-ghi-vang">Ô tô vàng chưa chắc, để trống: điền lại hoặc sửa ô đó.</p>}
    </li>
  )
}

function PhieuXemTruoc(props: {
  p: PhieuDuKien
  quyetDinh: QuyetDinhNhapLo
  datQuyetDinh: (f: (q: QuyetDinhNhapLo) => QuyetDinhNhapLo) => void
  /** Ô tick OK; undefined khi thẻ không thuộc loại sẽ ghi. */
  tick?: { dat: boolean; duocTick: boolean; doi: (v: boolean) => void }
  dongKhac?: PhieuDuKien
  /** Lý do chưa tick được (ngoài các lý do dữ liệu sổ đã hiện). */
  chan: string[]
  dichVu?: ReactNode
  dongSo: ReactNode
}) {
  const { p } = props
  const chonKhach = p.khach.chon === undefined ? '' : p.khach.chon === 'moi' ? 'moi' : p.khach.chon.khachId
  const chonGhep = p.ghep?.chon === undefined ? '' : p.ghep.chon === 'tao-moi' ? 'tao-moi' : p.ghep.chon.phieuId
  const khachCan = p.khach.goiY.length > 0
  const tr = p.trung
  const choChonTrung = tr !== undefined && tr.chon === undefined
  // Đang chờ chọn, bỏ qua hoặc cập nhật phiếu cũ thì không cần hỏi về khách.
  const taoMoiDuoc = !tr || tr.chon === 'van-nhap'
  return (
    <li className={`nl-pk nl-loai-${p.loai} ${props.tick?.duocTick ? 'nl-san-sang' : ''}${props.tick?.dat ? ' nl-da-tick' : ''}`}>
      <div className="nl-pk-dau">
        {props.tick && (
          <label className="the-ok">
            <input
              type="checkbox"
              checked={props.tick.dat}
              disabled={!props.tick.duocTick}
              aria-label={`OK dòng ${p.maDong.join(', ')}`}
              onChange={(e) => props.tick!.doi(e.target.checked)}
            />
            OK
          </label>
        )}
        <strong>
          {vietHoaDau(p.khach.ten) || '(thiếu tên)'}
          {p.khach.viTri ? ` (${p.khach.viTri})` : ''}
        </strong>
        <span className="nl-the">
          {choChonTrung ? 'Nghi trùng, chờ anh xác nhận' : p.capNhatPhieu ? 'Cập nhật phiếu cũ' : TEN_LOAI[p.loai]}
        </span>
      </div>
      <div className="nl-pk-phu">
        Dòng {p.maDong.join(', ')} · {p.moTa || '(thiếu mô tả)'} · nhận {hienNgay(p.ngayNhan) || '?'}
        {p.khach.soDienThoai && ` · ${p.khach.soDienThoai}`}
        {p.tien !== undefined && ` · ${hienTien(p.tien)}`}
        {p.ngayTra && p.phuongThuc && ` · trả ${hienNgay(p.ngayTra)} (${p.phuongThuc === 'tien-mat' ? 'tiền mặt' : 'chuyển khoản'})`}
      </div>
      {p.lyDoHoi.map((l) => (
        <p key={l} className="nl-hoi" role="alert">
          {l}
        </p>
      ))}
      {p.canhBao.map((l) => (
        <p key={l} className="nl-canh-bao">
          {l}
        </p>
      ))}
      <SoSanhTrung
        p={p}
        dongKhac={props.dongKhac}
        onChon={(chon) =>
          props.datQuyetDinh((q) => {
            const trung = { ...q.trung }
            if (chon) trung[p.khoa] = chon
            else delete trung[p.khoa]
            return { ...q, trung }
          })
        }
      />
      {p.loai === 'bo-qua' && <p className="nl-canh-bao">{p.trungVoi ? `Trùng phiếu ${p.trungVoi} đã có trong kho.` : 'Không ghi, dữ liệu này đã có trong KiotViet.'}</p>}
      {p.loai === 'da-nhap' && <p className="nl-canh-bao">Đã tạo phiếu {p.phieuDaCo} từ lần nhập trước, không tạo lại.</p>}
      {p.ghep && !p.ghep.tiepTuc && (
        <label>
          <span className="nl-nhan">Nhận trước 30/10: khớp phiếu tạm KiotViet nào?</span>
          <select
            value={chonGhep}
            onChange={(e) =>
              props.datQuyetDinh((q) => {
                const ghep = { ...q.ghep }
                if (e.target.value === '') delete ghep[p.khoa]
                else ghep[p.khoa] = e.target.value === 'tao-moi' ? 'tao-moi' : { phieuId: e.target.value }
                return { ...q, ghep }
              })
            }
          >
            <option value="">— chọn —</option>
            {p.ghep.ungVien.map((u) => (
              <option key={u.phieuId} value={u.phieuId}>
                Hoàn thành phiếu {u.phieuId}: {u.tenKhach}, nhận {hienNgay(u.ngayNhan)}
                {u.tongTien !== undefined ? `, ${hienTien(u.tongTien)}` : ', chưa có tiền'}
                {u.lechTien ? ` (lệch ${hienTien(u.lechTien)})` : ''}
              </option>
            ))}
            <option value="tao-moi">Không khớp phiếu nào: tạo phiếu mới</option>
          </select>
        </label>
      )}
      {p.ghep?.tiepTuc && <p className="nl-canh-bao">Phiếu {p.ghep.ungVien[0]?.phieuId} nhập dở từ lần trước, sẽ làm nốt.</p>}
      {taoMoiDuoc && khachCan && (p.loai === 'tam' || p.loai === 'cho-tra' || p.loai === 'da-tra') && !(typeof p.ghep?.chon === 'object') && (
        <label>
          <span className="nl-nhan">Khách này là ai? (xác nhận từng tên)</span>
          <select
            value={chonKhach}
            onChange={(e) =>
              props.datQuyetDinh((q) => {
                const khach = { ...q.khach }
                if (e.target.value === '') delete khach[p.khach.khoa]
                else khach[p.khach.khoa] = e.target.value === 'moi' ? 'moi' : { khachId: e.target.value }
                return { ...q, khach }
              })
            }
          >
            <option value="">— chọn —</option>
            {p.khach.goiY.map((k) => (
              <option key={k.id} value={k.id}>
                Khách cũ: {k.tenHienThi}
                {k.soDienThoai ? ` · ${k.soDienThoai}` : ' · chưa có số'}
              </option>
            ))}
            <option value="moi">Khách mới (không số điện thoại)</option>
          </select>
        </label>
      )}
      {taoMoiDuoc && p.loai !== 'bo-qua' && p.loai !== 'da-nhap' && p.loai !== 'trung' && !khachCan && p.loai !== 'can-hoi' && !p.ghep && (
        <p className="nl-canh-bao">Khách mới, chưa trùng ai.</p>
      )}
      {(() => {
        const chonId = typeof p.khach.chon === 'object' ? p.khach.chon.khachId : undefined
        const cu = p.khach.goiY.find((k) => k.id === chonId)
        if (!cu || !p.khach.soDienThoai || !laDoiSoKhach(cu, p.khach.soDienThoai)) return null
        return (
          <label className="nl-duyet">
            <input
              type="checkbox"
              checked={props.quyetDinh.capNhatSo?.[p.khoa] === true}
              onChange={(e) =>
                props.datQuyetDinh((q) => ({ ...q, capNhatSo: { ...q.capNhatSo, [p.khoa]: e.target.checked } }))
              }
            />
            Cập nhật số cho khách (đang lưu {cu.soDienThoai})
          </label>
        )
      })()}
      {props.dichVu}
      {props.chan.map((l) => (
        <p key={l} className="nl-hoi">
          {l}
        </p>
      ))}
      {props.dongSo}
    </li>
  )
}

function SuaDuLieuSo(props: { moSan: boolean; children: ReactNode }) {
  const [mo, setMo] = useState(props.moSan)
  return (
    <div className="the-so">
      <button type="button" className="nl-phu" aria-expanded={mo} onClick={() => setMo(!mo)}>
        {mo ? 'Đóng dữ liệu sổ' : 'Sửa dữ liệu sổ'}
      </button>
      {mo && <ul className="nl-bang">{props.children}</ul>}
    </div>
  )
}

type LocThe = 'tat-ca' | 'nghi-trung' | 'can-xu-ly' | 'co-the-tick' | 'da-tick' | 'khong-ghi'

const KHONG_GHI: LoaiPhieuDuKien[] = ['bo-qua', 'da-nhap', 'trung']

let nhapDaGiu: { bang: BangDoiChieu; quyetDinh: QuyetDinhNhapLo } | undefined

function thongBaoLoi(e: unknown): string {
  return e instanceof LoiNghiepVu ? e.message : 'Có lỗi xảy ra, thử lại.'
}

/** Màn nhập lô từ sổ: dán hoặc chọn bảng đối chiếu (hoặc gõ tay), xem trước, xác nhận, rồi mới ghi. */
export function ManNhapLo(props: { nhapLo: DichVuNhapLo; bangGia: DichVu[]; onDoi?: () => void }) {
  const { nhapLo, bangGia } = props
  const [nguon, setNguon] = useState('')
  const [bang, setBang] = useState<BangDoiChieu>(() => nhapDaGiu?.bang ?? bangTrong())
  const [quyetDinh, setQuyetDinh] = useState<QuyetDinhNhapLo>(() => nhapDaGiu?.quyetDinh ?? {})
  useEffect(() => {
    nhapDaGiu = { bang, quyetDinh }
  }, [bang, quyetDinh])
  const nhap = useBanNhap(bangGia)
  const [loc, setLoc] = useState<LocThe>('tat-ca')
  const [dangGhi, ghiMotLan] = useDangGhi()
  const khachDaChonSan = useRef(new Set<string>())
  const [kq, setKq] = useState<KetQuaXemTruoc>()
  const [canhBaoDoc, setCanhBaoDoc] = useState<string[]>([])
  const [loi, setLoi] = useState('')
  const [ketQuaGhi, setKetQuaGhi] = useState<KetQuaGhiPhieu[]>()
  const [xuat, setXuat] = useState('')
  const anh = useAnhSo()
  const [anKhungAnh, setAnKhungAnh] = useState(false)
  const [dangTha, setDangTha] = useState(false)
  const coAnhMo = anh.ds.length > 0 && !anKhungAnh
  const themAnh = anh.them

  const nhanAnh = useCallback(
    (files: Iterable<File>) => {
      themAnh(files)
      setAnKhungAnh(false)
    },
    [themAnh],
  )

  // Dán ảnh bằng Ctrl+V; dán chữ vào ô nhập vẫn như thường.
  useEffect(() => {
    const dan = (e: ClipboardEvent) => {
      const ds = [...(e.clipboardData?.files ?? [])].filter((x) => x.type.startsWith('image/'))
      if (ds.length === 0) return
      e.preventDefault()
      nhanAnh(ds)
    }
    window.addEventListener('paste', dan)
    return () => window.removeEventListener('paste', dan)
  }, [nhanAnh])

  useEffect(() => {
    let huy = false
    nhapLo
      .xemTruoc(bang, quyetDinh)
      .then((r) => {
        if (huy) return
        setKq(r)
        // Tên khớp đúng một khách cũ thì chọn sẵn (một lần; người duyệt đổi thì giữ theo người duyệt).
        const them: NonNullable<QuyetDinhNhapLo['khach']> = {}
        for (const p of r.phieu) {
          if (khachDaChonSan.current.has(p.khach.khoa) || p.khach.trangThai !== 'can-chon') continue
          const chon = khachChonSan(p)
          if (!chon) continue
          khachDaChonSan.current.add(p.khach.khoa)
          them[p.khach.khoa] = chon
        }
        if (Object.keys(them).length > 0) setQuyetDinh((q) => ({ ...q, khach: { ...them, ...q.khach } }))
      })
      .catch((e: unknown) => {
        if (!huy) setLoi(thongBaoLoi(e))
      })
    return () => {
      huy = true
    }
  }, [nhapLo, bang, quyetDinh])

  const napTu = (chuoi: string) => {
    try {
      const { bang: moi, canhBao } = docBangDoiChieu(chuoi)
      setBang(moi)
      setQuyetDinh({})
      nhap.xoaHet()
      khachDaChonSan.current.clear()
      setLoc('tat-ca')
      setCanhBaoDoc(canhBao)
      setLoi('')
      setKetQuaGhi(undefined)
    } catch (e) {
      setLoi(thongBaoLoi(e))
    }
  }

  const datQuyetDinh = useCallback((f: (q: QuyetDinhNhapLo) => QuyetDinhNhapLo) => {
    setQuyetDinh(f)
  }, [])

  const capNhatBang = (f: (d: DongSo[]) => DongSo[]) => {
    setBang((b) => ({ ...b, dong: f(b.dong) }))
  }

  const cacThe = (kq?.phieu ?? []).map((p) => {
    const khongGhi = KHONG_GHI.includes(p.loai)
    const dv = nhap.layDichVu(p)
    const kiem = khongGhi ? { loi: [] } : kiemTraThe(p, dv)
    const duocTick = !khongGhi && p.sanSang && kiem.loi.length === 0
    // Chữ ký gồm mọi thứ sẽ được ghi: đổi bất kỳ chỗ nào thì phải tick lại.
    const ky = JSON.stringify([p.khoa, p.loai, p.khach.ten, p.khach.viTri, p.khach.soDienThoai, p.khach.chon, p.ngayNhan, p.moTa, p.tien, p.ngayTra, p.phuongThuc, p.ghep?.chon, p.capNhatPhieu, quyetDinh.capNhatSo?.[p.khoa], kiem.duyet])
    return { p, dv, kiem, khongGhi, duocTick, ky, daTick: duocTick && nhap.tick[p.khoa] === ky }
  })
  const daTick = cacThe.filter((t) => t.daTick)
  const tickDuocHet = cacThe.filter((t) => t.duocTick && !t.daTick && t.p.canhBao.length === 0 && !t.p.trung)
  const THUOC: Record<LocThe, (t: (typeof cacThe)[number]) => boolean> = {
    'tat-ca': () => true,
    'nghi-trung': (t) => t.p.trung !== undefined,
    'can-xu-ly': (t) => !t.khongGhi && !t.duocTick,
    'co-the-tick': (t) => t.duocTick && !t.daTick,
    'da-tick': (t) => t.daTick,
    'khong-ghi': (t) => t.khongGhi,
  }
  const CAC_LOC: Array<[LocThe, string]> = [
    ['tat-ca', 'Tất cả'],
    ['nghi-trung', 'Nghi trùng'],
    ['can-xu-ly', 'Cần xử lý'],
    ['co-the-tick', 'Chờ tick'],
    ['da-tick', 'Đã tick'],
    ['khong-ghi', 'Không ghi'],
  ]

  const choXacNhan = cacThe.filter((t) => t.p.trung && !t.p.trung.chon)
  const khopHet = choXacNhan.filter((t) => t.p.trung!.muc === 'khop-hoan-toan')

  function ghi() {
    void ghiMotLan(async () => {
      try {
        const chiKhoa = daTick.map((t) => t.p.khoa)
        const dichVu = Object.fromEntries(daTick.map((t) => [t.p.khoa, t.kiem.duyet ?? {}]))
        const r = await nhapLo.ghi(bang, { ...quyetDinh, dichVu }, { duyet: true, chiKhoa })
        setKetQuaGhi(r.ketQua)
        setLoi('')
        nhap.datTick(Object.fromEntries(chiKhoa.map((k) => [k, undefined])))
        setKq(await nhapLo.xemTruoc(bang, quyetDinh))
        props.onDoi?.()
      } catch (e) {
        setLoi(thongBaoLoi(e))
      }
    })
  }

  const dongSoCua = (p: PhieuDuKien) => bang.dong.filter((d) => p.maDong.includes(d.ma))
  const dongBang = (d: DongSo) => (
    <DongBang
      key={d.ma}
      d={d}
      capNhat={(moi) => {
        const khoa = kq?.phieu.find((p) => p.maDong.includes(d.ma))?.khoa
        if (khoa !== undefined && quyetDinh.trung?.[khoa] !== undefined) {
          datQuyetDinh((q) => {
            const trung = { ...q.trung }
            delete trung[khoa]
            return { ...q, trung }
          })
        }
        capNhatBang((ds) => ds.map((x) => (x.ma === d.ma ? moi : x)))
      }}
      xoa={() => capNhatBang((ds) => ds.filter((x) => x.ma !== d.ma))}
    />
  )

  const chuaChonGhep = kq?.phieu.filter((p) => p.ghep && !p.ghep.tiepTuc && p.ghep.chon === undefined && p.ghep.ungVien.length === 0) ?? []

  return (
    <section
      className={dangTha ? 'nl nl-dang-tha' : 'nl'}
      aria-label="Nhập lô từ sổ"
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return
        // Chặn trình duyệt tự mở file khi thả vào trang.
        e.preventDefault()
        setDangTha(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDangTha(false)
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return
        e.preventDefault()
        setDangTha(false)
        nhanAnh(e.dataTransfer.files)
      }}
    >
      <h2>Nhập lô từ sổ</h2>
      <div className="nl-thanh-anh">
        <label className="nl-file">
          + Thêm ảnh sổ
          <input
            type="file"
            accept="image/*"
            multiple
            aria-label="Thêm ảnh sổ"
            onChange={(e) => {
              if (e.target.files) nhanAnh([...e.target.files])
              e.target.value = ''
            }}
          />
        </label>
        <span className="phu">Chọn file, kéo thả hoặc dán Ctrl+V</span>
        {anh.ds.length > 0 && anKhungAnh && (
          <button type="button" className="nl-phu" onClick={() => setAnKhungAnh(false)}>
            Hiện ảnh sổ ({anh.ds.length})
          </button>
        )}
      </div>
      {anh.loi && (
        <p role="alert" className="loi">
          {anh.loi}
        </p>
      )}
      <div className={coAnhMo ? 'nl-than co-anh' : 'nl-than'}>
      {coAnhMo && <KhungAnhSo anh={anh} onAn={() => setAnKhungAnh(true)} />}
      <div className="nl-cot-nhap">
      <div className="nl-khung">
        <h3>1. Bảng đối chiếu</h3>
        <p className="nl-ghi">
          Dán nội dung bảng đối chiếu (JSON do Claude xuất từ ảnh sổ) hoặc chọn file, hoặc gõ từng dòng bên dưới.
        </p>
        <textarea
          aria-label="Dán bảng đối chiếu"
          rows={4}
          value={nguon}
          onChange={(e) => setNguon(e.target.value)}
          placeholder='{"dinhDang":"bang-doi-chieu-so","phienBan":1,"lo":"...","dong":[...]}'
        />
        <div className="nl-hang">
          <button type="button" onClick={() => napTu(nguon)} disabled={nguon.trim() === ''}>
            Đọc bảng đã dán
          </button>
          <label className="nl-file">
            Chọn file
            <input
              type="file"
              accept=".json,application/json,text/plain"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void f.text().then((t) => (setNguon(t), napTu(t)))
                e.target.value = ''
              }}
            />
          </label>
          <button
            type="button"
            className="nl-phu"
            onClick={() => {
              setBang(bangTrong())
              setQuyetDinh({})
              setCanhBaoDoc([])
              setKetQuaGhi(undefined)
              nhap.xoaHet()
              khachDaChonSan.current.clear()
            }}
          >
            Bảng trống
          </button>
        </div>
        {loi && (
          <p role="alert" className="loi">
            {loi}
          </p>
        )}
        {canhBaoDoc.map((c) => (
          <p key={c} className="nl-canh-bao">
            {c}
          </p>
        ))}
      </div>

      <div className="nl-khung">
        <h3>2. Phiếu nháp ({bang.dong.length} dòng sổ)</h3>
        <label className="nl-lo">
          <span className="nl-nhan">Mã lô</span>
          <input value={bang.lo} onChange={(e) => setBang((b) => ({ ...b, lo: e.target.value.trim() }))} />
        </label>
        {cacThe.length === 0 ? (
          <p>Chưa có dòng nào.</p>
        ) : (
          <>
            <p className="nl-tong" aria-live="polite">
              Đã tick {daTick.length} / {cacThe.filter((t) => !t.khongGhi).length} phiếu sẽ ghi
            </p>
            <nav className="loc" aria-label="Lọc thẻ nháp">
              {CAC_LOC.map(([ma, chu]) => (
                <button key={ma} type="button" aria-pressed={loc === ma} onClick={() => setLoc(ma)}>
                  {chu} ({cacThe.filter(THUOC[ma]).length}
                  {ma === 'nghi-trung' && choXacNhan.length > 0 ? `, chờ ${choXacNhan.length}` : ''})
                </button>
              ))}
            </nav>
            <div className="nl-hang">
              {khopHet.length > 0 && (
                <button
                  type="button"
                  className="nl-phu"
                  onClick={() => {
                    if (loc !== 'nghi-trung') {
                      // Phải thấy danh sách trước rồi mới xác nhận được.
                      setLoc('nghi-trung')
                      return
                    }
                    datQuyetDinh((q) => ({
                      ...q,
                      trung: { ...q.trung, ...Object.fromEntries(khopHet.map((t) => [t.p.khoa, 'bo-qua' as const])) },
                    }))
                  }}
                >
                  {loc === 'nghi-trung'
                    ? `Xác nhận trùng các dòng khớp hoàn toàn (${khopHet.length})`
                    : `Xem ${khopHet.length} dòng khớp hoàn toàn`}
                </button>
              )}
              <button
                type="button"
                className="nl-phu"
                disabled={tickDuocHet.length === 0}
                onClick={() => nhap.datTick(Object.fromEntries(tickDuocHet.map((t) => [t.p.khoa, t.ky])))}
              >
                OK tất cả thẻ không cảnh báo ({tickDuocHet.length})
              </button>
              {chuaChonGhep.length > 0 && (
                <button
                  type="button"
                  className="nl-phu"
                  onClick={() =>
                    datQuyetDinh((q) => ({
                      ...q,
                      ghep: { ...q.ghep, ...Object.fromEntries(chuaChonGhep.map((p) => [p.khoa, 'tao-moi' as const])) },
                    }))
                  }
                >
                  Tạo mới cho {chuaChonGhep.length} dòng không có phiếu tạm nào khớp
                </button>
              )}
            </div>
            <ul className="nl-ds">
              {cacThe.filter(THUOC[loc]).map((t) => (
                <PhieuXemTruoc
                  key={t.p.khoa}
                  p={t.p}
                  dongKhac={
                    t.p.trung?.dongTrongBang &&
                    kq?.phieu.find((x) => x.khoa !== t.p.khoa && x.maDong.join() === t.p.trung!.dongTrongBang!.join())
                  }
                  quyetDinh={quyetDinh}
                  datQuyetDinh={datQuyetDinh}
                  tick={
                    t.khongGhi
                      ? undefined
                      : { dat: t.daTick, duocTick: t.duocTick, doi: (v) => nhap.datTick({ [t.p.khoa]: v ? t.ky : undefined }) }
                  }
                  chan={t.kiem.loi.filter((l) => !t.p.lyDoHoi.includes(l))}
                  dichVu={
                    !t.khongGhi && !khongCanDichVu(t.p) && !(t.p.trung && !t.p.trung.chon) ? (
                      <TheDichVu bangGia={bangGia} the={t.dv} tienSo={t.p.tien} onDoi={(the) => nhap.datDichVu(t.p.khoa, the)} />
                    ) : undefined
                  }
                  dongSo={
                    t.p.loai === 'da-nhap' ? null : (
                      <SuaDuLieuSo moSan={t.p.lyDoHoi.length > 0}>{dongSoCua(t.p).map(dongBang)}</SuaDuLieuSo>
                    )
                  }
                />
              ))}
            </ul>
            <button type="button" className="the-luu" disabled={dangGhi || daTick.length === 0} onClick={ghi}>
              {dangGhi ? 'Đang lưu…' : `Lưu ${daTick.length} phiếu đã tick`}
            </button>
          </>
        )}
        <div className="nl-hang">
          <button
            type="button"
            className="nl-phu"
            onClick={() => {
              setLoc('tat-ca')
              capNhatBang((ds) => {
                const truoc = ds.at(-1)
                return [...ds, { ma: maMoi(ds), khach: '', moTa: '', ...(truoc?.ngayNhan ? { ngayNhan: truoc.ngayNhan } : {}) }]
              })
            }}
          >
            Thêm dòng sổ
          </button>
          <button type="button" className="nl-phu" onClick={() => setXuat(xuatBangDoiChieu(bang))}>
            Xuất bảng ra JSON
          </button>
        </div>
        {xuat && (
          <div className="khung-dong nl-xuat">
            <NutDong nhan="Đóng bản JSON" onDong={() => setXuat('')} />
            <textarea aria-label="Bảng đối chiếu dạng JSON" rows={6} readOnly value={xuat} />
          </div>
        )}
        {ketQuaGhi && (
          <div className="nl-ket-qua khung-dong" role="status">
            <NutDong nhan="Đóng kết quả ghi" onDong={() => setKetQuaGhi(undefined)} />
            <strong>Kết quả ghi</strong>
            <ul>
              {ketQuaGhi.length === 0 && <li>Không có phiếu nào được ghi.</li>}
              {ketQuaGhi.map((r) => (
                <li key={r.khoa}>
                  Dòng {r.maDong.join(', ')}:{' '}
                  {r.ket === 'loi'
                    ? `lỗi, ${r.loi ?? ''}`
                    : r.ket === 'da-tao'
                      ? `đã tạo/làm nốt phiếu ${r.phieuId}`
                      : `đã hoàn thành phiếu cũ ${r.phieuId}`}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      </div>
      </div>
    </section>
  )
}
