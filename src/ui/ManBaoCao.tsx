import { useMemo, useState } from 'react'
import { baoCaoKy, khoangCuaThang } from '../core/bao-cao.ts'
import { cacNamBaoCao, chuaThuTheoKy, khoangCuaNam } from '../core/bao-cao-nam.ts'
import type { Phieu } from '../core/types.ts'
import { BaoCaoTheoNam } from './bao-cao-nam.tsx'
import { hienNgay, hienTien } from './dinh-dang.ts'
import './bao-cao.css'

type KieuKy = 'thang' | 'nam'

function dichThang(thang: string, buoc: number): string {
  const d = new Date(Date.UTC(Number(thang.slice(0, 4)), Number(thang.slice(5, 7)) - 1 + buoc, 1))
  return d.toISOString().slice(0, 7)
}

/** Báo cáo theo tháng hoặc theo năm. `homNay` dạng ISO, truyền vào để dễ kiểm thử. */
export default function ManBaoCao(props: { phieus: Phieu[]; homNay: string }) {
  const thangNay = props.homNay.slice(0, 7)
  const [kieu, setKieu] = useState<KieuKy>('thang')
  const [thang, setThang] = useState(thangNay)
  const [nam, setNam] = useState(Number(props.homNay.slice(0, 4)))

  const khoang = useMemo(() => (kieu === 'thang' ? khoangCuaThang(thang) : khoangCuaNam(nam)), [kieu, thang, nam])
  const bc = useMemo(() => baoCaoKy(props.phieus, khoang), [props.phieus, khoang])
  const chua = useMemo(() => chuaThuTheoKy(props.phieus, khoang), [props.phieus, khoang])
  const cacNam = useMemo(() => cacNamBaoCao(props.phieus, props.homNay), [props.phieus, props.homNay])

  const the = (ten: string, so: string, phu?: string, lop = '') => (
    <div className={`bc-the ${lop}`}>
      <span>{ten}</span>
      <strong>{so}</strong>
      {phu && <span>{phu}</span>}
    </div>
  )

  return (
    <section className="bc" aria-label="Báo cáo">
      <h2>Báo cáo</h2>
      <div className="bc-chon">
        <div className="bc-kieu" role="group" aria-label="Kiểu kỳ">
          <button type="button" aria-pressed={kieu === 'thang'} onClick={() => setKieu('thang')}>
            Theo tháng
          </button>
          <button type="button" aria-pressed={kieu === 'nam'} onClick={() => setKieu('nam')}>
            Theo năm
          </button>
        </div>
        {kieu === 'thang' ? (
          <div className="bc-kieu">
            <button type="button" aria-label="Tháng trước" onClick={() => setThang(dichThang(thang, -1))}>
              ‹
            </button>
            <input
              type="month"
              aria-label="Tháng"
              value={thang}
              max={thangNay}
              onChange={(e) => e.target.value && setThang(e.target.value)}
            />
            <button
              type="button"
              aria-label="Tháng sau"
              disabled={thang >= thangNay}
              onClick={() => setThang(dichThang(thang, 1))}
            >
              ›
            </button>
            <button type="button" disabled={thang === thangNay} onClick={() => setThang(thangNay)}>
              Tháng này
            </button>
          </div>
        ) : (
          <div className="bc-kieu" role="group" aria-label="Năm">
            {cacNam.map((n) => (
              <button key={n} type="button" aria-pressed={n === nam} onClick={() => setNam(n)}>
                {n}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="bc-cac-the" role="group" aria-label="Tổng của kỳ">
        {the('Đã thu', hienTien(bc.tong.tongTien), `${bc.tong.soPhieu} phiếu`)}
        {the('Tiền mặt', hienTien(bc.tong.tienMat))}
        {the('Chuyển khoản', hienTien(bc.tong.chuyenKhoan))}
        {the(
          'Chưa thu',
          hienTien(chua.tongTien),
          `${chua.soPhieu} phiếu · ${chua.chuaTinhTien} phiếu chưa tính tiền`,
          'bc-chua-thu',
        )}
      </div>

      {kieu === 'nam' ? (
        <BaoCaoTheoNam phieus={props.phieus} nam={nam} homNay={props.homNay} />
      ) : (
        <>
          <h3>Từng ngày trong tháng</h3>
          {bc.theoNgay.length === 0 ? (
            <p>Không có phiếu trả trong kỳ này.</p>
          ) : (
            <div className="bc-cuon">
              <table className="bc-bang bc-ngay">
                <thead>
                  <tr>
                    <th>Ngày</th>
                    <th>Phiếu</th>
                    <th>Tiền mặt</th>
                    <th>Chuyển khoản</th>
                    <th>Tổng</th>
                  </tr>
                </thead>
                <tbody>
                  {bc.theoNgay.map((n) => (
                    <tr key={n.ngay}>
                      <td>{hienNgay(n.ngay)}</td>
                      <td>{n.soPhieu}</td>
                      <td>{hienTien(n.tienMat)}</td>
                      <td>{hienTien(n.chuyenKhoan)}</td>
                      <td>{hienTien(n.tongTien)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h3>Top dịch vụ</h3>
          {bc.topDichVu.length === 0 ? (
            <p>Chưa có phiếu nào có dòng dịch vụ trong kỳ này.</p>
          ) : (
            <div className="bc-cuon">
              <table className="bc-bang">
                <thead>
                  <tr>
                    <th>Dịch vụ</th>
                    <th>Phiếu</th>
                    <th>Doanh thu</th>
                  </tr>
                </thead>
                <tbody>
                  {bc.topDichVu.map((d) => (
                    <tr key={d.ma}>
                      <td>{d.ten}</td>
                      <td>{d.soPhieu}</td>
                      <td>{hienTien(d.doanhThu)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="bc-ghi-chu">
            Top dịch vụ chỉ tính {bc.phieuCoDongDichVu.soPhieu} phiếu có dòng dịch vụ (
            {hienTien(bc.phieuCoDongDichVu.tongTien)}). {bc.phieuChiCoTongTien.soPhieu} phiếu chỉ có tổng tiền (
            {hienTien(bc.phieuChiCoTongTien.tongTien)}) vẫn nằm trong tổng thu nhưng không có trong top này.
          </p>
        </>
      )}
    </section>
  )
}
