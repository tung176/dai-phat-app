import { useState } from 'react'
import { bamCotNhom, nhomKhachSangCsv, SAP_NHOM_MAC_DINH, sapNhomKhach, type CotNhom, type SapNhom } from '../core/nhom-khach-sap.ts'
import type { KhachTheoNhom } from '../core/nhom-khach.ts'
import { chuanHoaTen } from '../core/khach.ts'
import { hienNgay, hienTien } from './dinh-dang.ts'
import { useTrang } from './dung-trang.ts'
import { KhungDinh } from './khung-dinh.tsx'
import { PhanTrang } from './phan-trang.tsx'
import { taiCsv } from './tai-file.ts'

const COT: Array<[CotNhom, string, string, [string, string]]> = [
  ['ten', 'Khách', 'nk-ten', ['A đến Z', 'Z đến A']],
  ['sdt', 'Số điện thoại', 'nk-sdt', ['thiếu hoặc sai số trước', 'có số đúng trước']],
  ['soLan', 'Số lần', 'nk-lan', ['nhiều nhất trước', 'ít nhất trước']],
  ['gan', 'Mua gần nhất', 'nk-gan', ['mới nhất trước', 'lâu nhất trước']],
  ['tien', 'Tổng tiền', 'nk-tien', ['lớn nhất trước', 'nhỏ nhất trước']],
]

function locTheoTu(ds: KhachTheoNhom[], tim: string): KhachTheoNhom[] {
  if (tim.trim() === '') return ds
  const ten = chuanHoaTen(tim)
  const so = tim.replace(/[\s.-]/g, '')
  return ds.filter(
    (k) => (ten !== '' && chuanHoaTen(k.tenHienThi).includes(ten)) || (k.soDienThoai ?? '').includes(so),
  )
}

/**
 * Danh sách khách của nhóm đang chọn: chia cột, bấm tiêu đề để sắp xếp, khung tìm dính khi cuộn.
 * Cách xếp giữ nguyên khi đổi nhóm; rời màn thì về tổng tiền lớn nhất trước.
 */
export function DanhSachNhom(props: {
  maNhom: string
  tenNhom: string
  khach: KhachTheoNhom[]
  homNay: string
  onDongY: (khachId: string, dongY: boolean) => void
}) {
  const [tim, setTim] = useState('')
  const [sap, setSap] = useState<SapNhom>(SAP_NHOM_MAC_DINH)
  const phanTrang = useTrang()
  const hien = sapNhomKhach(locTheoTu(props.khach, tim), sap)
  const t = phanTrang.tinh(hien.length)

  const [nhomCu, setNhomCu] = useState(props.maNhom)
  if (nhomCu !== props.maNhom) {
    setNhomCu(props.maNhom)
    phanTrang.veDau()
  }

  function xuatExcel() {
    taiCsv(`nhom-khach-${props.maNhom}-${props.homNay}.csv`, nhomKhachSangCsv(hien))
  }

  return (
    <div className="nk-ds">
      <KhungDinh moc={[props.maNhom, sap.cot, sap.dao, tim].join('|')}>
        <div className="mds-dau">
          <h3>Nhóm {props.tenNhom}</h3>
          <button type="button" className="phu-nut nk-phu nut-xuat" disabled={hien.length === 0} onClick={xuatExcel}>
            Xuất Excel ({hien.length})
          </button>
        </div>
        <label className="o-tim">
          Tìm trong nhóm
          <input
            type="search"
            value={tim}
            autoComplete="off"
            placeholder="Tên hoặc số điện thoại"
            onChange={(e) => {
              setTim(e.target.value)
              phanTrang.veDau()
            }}
          />
        </label>
        {hien.length > 0 && (
          <div className="tieu-de-cot nk-tieu-de">
            {COT.map(([cot, ten, lop, chieu]) => {
              const dang = sap.cot === cot
              const nhan = dang
                ? `${ten}, đang xếp ${chieu[sap.dao ? 1 : 0]}. Bấm để đảo chiều.`
                : `Sắp xếp theo ${ten.toLowerCase()}`
              return (
                <button
                  key={cot}
                  type="button"
                  className={lop}
                  aria-pressed={dang}
                  aria-label={nhan}
                  title={nhan}
                  onClick={() => {
                    setSap(bamCotNhom(sap, cot))
                    phanTrang.veDau()
                  }}
                >
                  {/* ▼ là chiều bấm lần đầu, ▲ là chiều đảo. */}
                  {ten} <span aria-hidden="true">{dang ? (sap.dao ? '▲' : '▼') : '↕'}</span>
                </button>
              )
            })}
            <span className="td-chu nk-tin">Nhận tin</span>
          </div>
        )}
      </KhungDinh>
      {hien.length === 0 ? (
        <p>{props.khach.length === 0 ? 'Chưa có khách nào trong nhóm này.' : 'Không có khách nào khớp.'}</p>
      ) : (
        <ul className="ds nk-bang">
          {hien.slice(t.tu, t.den).map((k) => (
            <li key={k.khachId} className="phieu">
              <strong className="nk-ten">{k.tenHienThi}</strong>
              <div className={k.dungDuocSo ? 'nk-sdt' : 'nk-sdt nk-sdt-thieu'}>
                {k.soDienThoai ?? 'Chưa có số'}
                {k.soDienThoai && !k.dungDuocSo && <div className="phu">số chưa đúng</div>}
              </div>
              <div className="nk-lan">
                {k.soLanMua} lần
              </div>
              <div className="nk-gan">
                <span className="nk-nhan">Gần nhất </span>
                {hienNgay(k.ngayMuaGanNhat) || '—'}
                {k.soNgayChuaQuayLai !== undefined && <div className="phu">{k.soNgayChuaQuayLai} ngày trước</div>}
              </div>
              <div className="nk-tien">{hienTien(k.doanhThu)}</div>
              <label className="nk-tick nk-tin">
                <input
                  type="checkbox"
                  checked={k.dongYNhanTin}
                  aria-label={`Đồng ý nhận tin ${k.tenHienThi}`}
                  onChange={(e) => props.onDongY(k.khachId, e.target.checked)}
                />
                Đồng ý
              </label>
            </li>
          ))}
        </ul>
      )}
      <PhanTrang t={t} tong={hien.length} donVi="khách" />
    </div>
  )
}
