import type { BaoCaoTon } from '../core/danh-sach-phieu.ts'
import { hienTien } from './dinh-dang.ts'

/** Tiền còn tồn đọng của đồ chưa lấy, tính trên phiếu khớp từ khóa và khoảng ngày đang lọc. */
export function BaoCaoTonKho({ baoCao: b }: { baoCao: BaoCaoTon }) {
  const the = (ten: string, so: string, phu: string, lop = '') => (
    <div className={`ton-the ${lop}`}>
      <span className="ton-ten">{ten}</span>
      <strong>{so}</strong>
      <span className="phu">{phu}</span>
    </div>
  )
  return (
    <div className="bao-cao-ton" aria-label="Báo cáo tiền còn tồn" role="group">
      <div className="ton-cac-the">
        {the('Tiền chưa thu', hienTien(b.chuaThu.tien), `${b.chuaThu.so} phiếu`)}
        {the('Trong đó quá hạn', hienTien(b.quaHan.tien), `${b.quaHan.so} phiếu`, 'ton-qua-han')}
        {the('Chưa tính tiền', `${b.chuaTinhTien} phiếu`, 'chưa có số tiền')}
      </div>
      <dl className="ton-theo-tuoi">
        <dt>Theo thời gian tồn:</dt>
        {b.theoTuoi.map((t) => (
          <dd key={t.ten}>
            {t.ten}: <strong>{hienTien(t.tien)}</strong> ({t.so})
          </dd>
        ))}
      </dl>
    </div>
  )
}
