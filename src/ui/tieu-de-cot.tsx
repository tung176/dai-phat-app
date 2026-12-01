import type { CotSap, SapXep } from '../core/danh-sach-phieu.ts'

/**
 * Hàng tiêu đề dùng chung của danh sách phiếu; bấm cột có mũi tên để sắp xếp.
 * Màn Đồ chưa lấy (`chuaLay`) thay cột "Ngày trả" bằng "Tồn" và cho xếp theo số tiền.
 */
export function TieuDeCot(props: { sap: SapXep; onBam: (cot: CotSap) => void; chuaLay?: boolean }) {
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
    <div className="tieu-de-cot">
      <span className="td-chu">Khách</span>
      <span className="td-chu">Dịch vụ</span>
      {nut('ngayNhan', 'Ngày nhận', 'o-ngay-nhan')}
      {props.chuaLay ? <span className="td-chu o-ngay-tra">Tồn</span> : nut('ngayTra', 'Ngày trả', 'o-ngay-tra')}
      {props.chuaLay ? nut('tongTien', 'Số tiền', 'o-tien') : <span className="td-chu o-tien">Số tiền</span>}
      <span className="td-chu td-thao-tac">Thao tác</span>
    </div>
  )
}
