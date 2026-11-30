import type { CotSap, SapXep } from '../core/danh-sach-phieu.ts'

/** Hàng tiêu đề của danh sách phiếu. Bấm "Ngày nhận" hoặc "Ngày trả" để sắp xếp theo cột đó. */
export function TieuDeCot(props: { sap: SapXep; onBam: (cot: CotSap) => void }) {
  function nut(cot: CotSap, ten: string, lop: string) {
    const dang = props.sap.cot === cot
    const chieu = props.sap.moiTruoc ? 'mới nhất trước' : 'cũ nhất trước'
    const nhan = dang ? `${ten}, đang xếp ${chieu}. Bấm để đảo chiều.` : `Sắp xếp theo ${ten.toLowerCase()}`
    return (
      <button type="button" className={lop} aria-pressed={dang} aria-label={nhan} title={nhan} onClick={() => props.onBam(cot)}>
        {ten} <span aria-hidden="true">{dang ? (props.sap.moiTruoc ? '▼' : '▲') : '↕'}</span>
      </button>
    )
  }
  return (
    <div className="tieu-de-cot">
      <span className="td-chu">Khách</span>
      <span className="td-chu">Dịch vụ</span>
      {nut('ngayNhan', 'Ngày nhận', 'o-ngay-nhan')}
      {nut('ngayTra', 'Ngày trả', 'o-ngay-tra')}
      <span className="td-chu o-tien">Số tiền</span>
      <span className="td-chu td-thao-tac">Thao tác</span>
    </div>
  )
}
