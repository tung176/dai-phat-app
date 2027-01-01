import type { CotSap, SapXep } from '../core/danh-sach-phieu.ts'
import type { BoLoc } from './dung-bo-loc.ts'
import { LocCot } from './loc-cot.tsx'
import { hienTien } from './dinh-dang.ts'

/**
 * Hàng tiêu đề dùng chung của danh sách phiếu; bấm cột có mũi tên để sắp xếp.
 * Màn Đồ chưa lấy (`chuaLay`) thay cột "Ngày trả" bằng "Tồn" và cho xếp theo số tiền.
 */
export function TieuDeCot(props: {
  sap: SapXep
  onBam: (cot: CotSap) => void
  chuaLay?: boolean
  /** Có thì hai cột ngày mở khung sắp xếp và lọc. */
  boLoc?: BoLoc
  /** Tổng tiền của danh sách đang lọc (màn Phiếu). */
  tong?: number
}) {
  function cotNgay(cot: 'ngayNhan' | 'ngayTra', ten: string, lop: string) {
    const boLoc = props.boLoc
    if (!boLoc) return nut(cot, ten, lop)
    const [tu, den] = cot === 'ngayNhan' ? (['tuNgay', 'denNgay'] as const) : (['traTu', 'traDen'] as const)
    const dang = props.sap.cot === cot ? props.sap : undefined
    return (
      <LocCot
        ten={ten}
        lop={lop}
        sap={dang}
        // Đổi cột thì xếp mới trước; đang ở cột này thì bấm chiều kia mới đảo.
        onSap={(moiTruoc) => {
          if (!dang) props.onBam(cot)
          if ((dang?.moiTruoc ?? true) !== moiTruoc) props.onBam(cot)
        }}
        tu={boLoc[tu]}
        den={boLoc[den]}
        onLoc={(a, b) => {
          boLoc.dat(tu, a)
          boLoc.dat(den, b)
        }}
      />
    )
  }

  function nut(cot: CotSap, ten: string, lop: string) {
    const dang = props.sap.cot === cot
    const [truoc, sau] = cot === 'tongTien' ? ['lớn nhất trước', 'nhỏ nhất trước'] : ['mới nhất trước', 'cũ nhất trước']
    const nhan = dang
      ? `${ten}, đang xếp ${props.sap.moiTruoc ? truoc : sau}. Bấm để đảo chiều.`
      : `Sắp xếp theo ${ten.toLowerCase()}`
    return (
      <button type="button" className={lop} aria-pressed={dang} aria-label={nhan} title={nhan} onClick={() => props.onBam(cot)}>
        {ten} <span aria-hidden="true">{dang ? (props.sap.moiTruoc ? '▼' : '▲') : '↕'}</span>
      </button>
    )
  }
  return (
    <div className={props.boLoc ? 'tieu-de-cot co-stt' : 'tieu-de-cot'}>
      {props.boLoc && <span className="td-chu">STT</span>}
      <span className="td-chu">Khách</span>
      <span className="td-chu">Dịch vụ</span>
      {cotNgay('ngayNhan', 'Ngày nhận', 'o-ngay-nhan')}
      {props.chuaLay ? <span className="td-chu o-ngay-tra">Tồn</span> : cotNgay('ngayTra', 'Ngày trả', 'o-ngay-tra')}
      {props.chuaLay ? nut('tongTien', 'Số tiền', 'o-tien') : props.tong === undefined ? (
        <span className="td-chu o-tien">Số tiền</span>
      ) : (
        <span className="o-tien td-tong">
          <span className="tong">Tổng {hienTien(props.tong)}</span>
          <span className="td-chu">Số tiền</span>
        </span>
      )}
      <span className="td-chu td-thao-tac">Thao tác</span>
    </div>
  )
}
