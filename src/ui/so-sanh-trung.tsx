import type { PhieuDuKien, ThongTinTrung, TrungChon } from '../core/nhap-lo-service.ts'
import type { PhuongThuc } from '../core/types.ts'
import { hienNgay, hienTien } from './dinh-dang.ts'

const TEN_MUC: Record<ThongTinTrung['muc'], string> = {
  'khop-hoan-toan': 'Khớp hoàn toàn',
  'khac-vai-o': 'Khớp, khác vài ô',
  'gan-giong': 'Gần giống',
  'khac-ten': 'Khác tên',
  'ma-lech': 'Mã dòng đã nhập nhưng nội dung lệch',
  'trong-bang': 'Hai dòng giống nhau trong bảng',
}

const cachTra = (p?: PhuongThuc) => (p === 'tien-mat' ? 'Tiền mặt' : p === 'chuyen-khoan' ? 'Chuyển khoản' : '—')
const tien = (n?: number) => (n === undefined ? '—' : hienTien(n))
const ngay = (n?: string) => (n ? hienNgay(n) : '—')
const tenCua = (p: PhieuDuKien) => (p.khach.viTri ? `${p.khach.ten} (${p.khach.viTri})` : p.khach.ten || '(thiếu tên)')

/** Đặt dòng đọc từ sổ cạnh phiếu đã có để chủ tiệm dò sổ rồi kết luận. App không tự chọn hộ. */
export function SoSanhTrung(props: {
  p: PhieuDuKien
  /** Dòng còn lại khi hai dòng trong bảng giống nhau. */
  dongKhac?: PhieuDuKien
  onChon: (chon: TrungChon | undefined) => void
}) {
  const { p, dongKhac } = props
  const tr = p.trung
  if (!tr) return null
  const cu = tr.phieu
  const phai = cu
    ? {
        khach: cu.viTriHienThi,
        ngayNhan: cu.ngayNhan,
        moTa: cu.ghiChu ? `${cu.moTa} (${cu.ghiChu})` : cu.moTa,
        tien: cu.tongTien,
        ngayTra: cu.ngayTra,
        phuongThuc: cu.phuongThuc,
      }
    : dongKhac
      ? {
          khach: tenCua(dongKhac),
          ngayNhan: dongKhac.ngayNhan,
          moTa: dongKhac.moTa,
          tien: dongKhac.tien,
          ngayTra: dongKhac.ngayTra,
          phuongThuc: dongKhac.phuongThuc,
        }
      : undefined
  const khac = (o: string) => (tr.khacNhau as string[]).includes(o)
  const hang: Array<[string, string, string, boolean]> = phai
    ? [
        ['Khách', tenCua(p), phai.khach, khac('khách')],
        ['Ngày nhận', ngay(p.ngayNhan), ngay(phai.ngayNhan), p.ngayNhan !== phai.ngayNhan],
        // Mô tả chỉ để xem: phiếu đã lưu có thể ghi tên dịch vụ thay cho chữ trong sổ.
        ['Mô tả', p.moTa || '—', phai.moTa || '—', false],
        ['Tiền', tien(p.tien), tien(phai.tien), khac('tiền')],
        ['Ngày trả', ngay(p.ngayTra), ngay(phai.ngayTra), khac('ngày trả')],
        ['Cách trả', cachTra(p.phuongThuc), cachTra(phai.phuongThuc), khac('cách trả')],
      ]
    : []
  const nut = (gia: TrungChon, chu: string) => (
    <button
      type="button"
      className="nl-phu"
      aria-pressed={tr.chon === gia}
      onClick={() => props.onChon(tr.chon === gia ? undefined : gia)}
    >
      {chu}
    </button>
  )

  return (
    <div className={tr.chon ? 'nl-trung' : 'nl-trung nl-trung-cho'}>
      <p>
        <strong>{TEN_MUC[tr.muc]}</strong>
        {cu ? ` · phiếu đã có: ${cu.nhan}` : ` · giống dòng ${tr.dongTrongBang?.join(', ')}`}
      </p>
      <table className="so-sanh">
        <thead>
          <tr>
            <th />
            <th>Đọc từ sổ · dòng {p.maDong.join(', ')}</th>
            <th>{cu ? 'Phiếu đã có trên app' : `Dòng ${tr.dongTrongBang?.join(', ')}`}</th>
          </tr>
        </thead>
        <tbody>
          {hang.map(([o, trai, phaiO, lech]) => (
            <tr key={o} className={lech ? 'so-lech' : undefined}>
              <th scope="row">
                {o}
                {lech && ' ⚠'}
              </th>
              <td>{trai}</td>
              <td>{phaiO}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="nl-hang" role="group" aria-label={`Kết luận dòng ${p.maDong.join(', ')}`}>
        {nut('bo-qua', 'Đúng trùng, bỏ qua')}
        {tr.capNhatDuoc && nut('cap-nhat', 'Bổ sung vào phiếu cũ')}
        {nut('van-nhap', 'Không trùng, tạo mới')}
      </div>
    </div>
  )
}
