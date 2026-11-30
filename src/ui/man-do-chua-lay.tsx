import { useMemo, useState } from 'react'
import { doChuaLay, docNguong, timPhieu, type NguongCanhBao } from '../core/danh-sach-phieu.ts'
import type { Phieu } from '../core/types.ts'
import { DongPhieu, type HanhDongPhieu } from './dong-phieu-ui.tsx'

import { useTrang } from './dung-trang.ts'
import { PhanTrang } from './phan-trang.tsx'
import { KhungDinh } from './khung-dinh.tsx'
import './man-danh-sach.css'

const KHOA_NGUONG = 'giat-la.nguong-canh-bao'

function docNguongDaLuu(): NguongCanhBao {
  try {
    return docNguong(localStorage.getItem(KHOA_NGUONG))
  } catch {
    return docNguong(null)
  }
}

function luuNguong(n: NguongCanhBao): void {
  try {
    localStorage.setItem(KHOA_NGUONG, JSON.stringify(n))
  } catch {
    // không lưu được thì thôi, vẫn dùng trong phiên này
  }
}

/**
 * Đồ chưa lấy: phiếu còn đồ ở tiệm, lâu nhất trước, tô đỏ khi quá ngưỡng.
 * Dùng cùng dòng phiếu với màn Phiếu nên chốt tiền, trả khách, đóng phiếu làm ngay tại đây.
 * `homNay` dạng ISO, truyền vào để dễ kiểm thử.
 */
export function ManDoChuaLay(props: { phieus: Phieu[]; homNay: string; hanhDong: HanhDongPhieu }) {
  const [nguong, setNguong] = useState<NguongCanhBao>(docNguongDaLuu)
  const [tim, setTim] = useState('')
  const chuaLay = useMemo(
    () => doChuaLay(timPhieu(props.phieus, { tuKhoa: tim }), props.homNay, nguong),
    [props.phieus, props.homNay, nguong, tim],
  )

  const phanTrang = useTrang()
  const t = phanTrang.tinh(chuaLay.length)

  function doiNguong(khoa: keyof NguongCanhBao, v: string) {
    const so = Number(v)
    if (v.trim() === '' || !Number.isInteger(so) || so < 0) return
    const moi = { ...nguong, [khoa]: so }
    setNguong(moi)
    luuNguong(moi)
  }

  return (
    <section className="mds" aria-label="Đồ chưa lấy">
      <KhungDinh moc={tim}>
        <h2>Đồ chưa lấy ({chuaLay.length})</h2>
        <label className="o-tim">
          Tìm tên, số điện thoại, vị trí, dịch vụ
          <input
            type="search"
            value={tim}
            autoComplete="off"
            onChange={(e) => {
              setTim(e.target.value)
              phanTrang.veDau()
            }}
          />
        </label>
      </KhungDinh>
      <div className="mds-nguong">
        <label>
          Cảnh báo chưa tính tiền quá (ngày)
          <input
            type="number"
            min={0}
            step={1}
            value={nguong.chuaTinhTien}
            onChange={(e) => doiNguong('chuaTinhTien', e.target.value)}
          />
        </label>
        <label>
          Cảnh báo chưa trả khách quá (ngày)
          <input
            type="number"
            min={0}
            step={1}
            value={nguong.chuaTraKhach}
            onChange={(e) => doiNguong('chuaTraKhach', e.target.value)}
          />
        </label>
      </div>
      {chuaLay.length === 0 ? (
        <p>{tim.trim() ? 'Không có phiếu nào khớp.' : 'Không có đồ nào còn ở tiệm.'}</p>
      ) : (
        <ul className="ds">
          {chuaLay.slice(t.tu, t.den).map(({ phieu, soNgay, quaNguong }) => (
            <DongPhieu key={phieu.id} phieu={phieu} hanhDong={props.hanhDong} ton={{ soNgay, quaNguong }} />
          ))}
        </ul>
      )}
      <PhanTrang t={t} tong={chuaLay.length} donVi="phiếu" />
    </section>
  )
}
