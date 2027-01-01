import { OTien } from './o-tien.tsx'
import type { DichVu } from '../core/bang-gia.ts'
import { kgSuyRa } from '../core/phieu-nhap.ts'
import { OTimDichVu } from './chon-dich-vu.tsx'
import { NutDong } from './co-ban.tsx'
import { hienTien } from './dinh-dang.ts'
import { capNhatDongThe, dongTrong, type DichVuThe, type DongThe } from './dung-ban-nhap.ts'
import { docKg, docSo } from './form-tien.ts'

/** Các món của một thẻ nháp: chọn dịch vụ từ Bảng giá, chia tiền cho khớp tổng trong sổ. */
export function TheDichVu(props: {
  bangGia: DichVu[]
  the: DichVuThe
  tienSo?: number
  onDoi: (the: DichVuThe) => void
}) {
  const { the, tienSo, onDoi } = props
  const doiDong = (i: number, phan: Partial<DongThe>) =>
    onDoi({ ...the, dong: the.dong.map((x, j) => (j === i ? capNhatDongThe(x, phan) : x)) })

  if (the.khongPhan) {
    return (
      <div className="the-dv">
        <p className="phu">Lưu không phân dịch vụ: phiếu giữ chữ trong sổ và tổng tiền.</p>
        <button type="button" className="nl-phu" onClick={() => onDoi({ ...the, khongPhan: false })}>
          Chọn dịch vụ
        </button>
      </div>
    )
  }

  const daChia = the.dong.reduce((s, d) => s + (docSo(d.tien) || 0), 0)
  const conLai = tienSo === undefined ? 0 : tienSo - daChia

  return (
    <div className="the-dv">
      {the.dong.map((d, i) => {
        const dv = d.dichVu
        const kgUoc = dv && !docKg(d.kg) ? kgSuyRa(dv, docSo(d.tien) ?? Number.NaN) : undefined
        return (
          <div className="the-dong khung-dong" key={d.id}>
            <span className="the-chu">{d.chu || 'Món thêm'}</span>
            {dv ? (
              <div className="the-ten">
                <strong>{dv.ten}</strong>
                <button type="button" className="nl-phu" onClick={() => doiDong(i, { dichVu: undefined })}>
                  Đổi
                </button>
              </div>
            ) : (
              <div className="the-chon nl-vang">
                {d.goiY.map((g) => (
                  <button key={g.ma} type="button" className="nl-phu" onClick={() => doiDong(i, { dichVu: g })}>
                    {g.ten} ({hienTien(g.donGia)})
                  </button>
                ))}
                <OTimDichVu bangGia={props.bangGia} nhan="Tìm dịch vụ khác" onChon={(g) => doiDong(i, { dichVu: g })} />
              </div>
            )}
            <label>
              {dv?.kieu === 'kg' ? 'Số kg' : 'Số lượng'}
              <input
                inputMode="decimal"
                value={dv?.kieu === 'kg' ? d.kg : d.soLuong}
                placeholder={kgUoc !== undefined ? `≈ ${String(kgUoc).replace('.', ',')}` : ''}
                onChange={(e) => doiDong(i, dv?.kieu === 'kg' ? { kg: e.target.value } : { soLuong: e.target.value })}
              />
            </label>
            {tienSo !== undefined && (
              <label>
                Thành tiền (đ)
                <OTien value={d.tien} onDoi={(v) => doiDong(i, { tien: v })} />
              </label>
            )}
            <NutDong nhan={`Bỏ món ${d.chu || i + 1}`} onDong={() => onDoi({ ...the, dong: the.dong.filter((_, j) => j !== i) })} />
          </div>
        )
      })}
      <div className="nl-hang">
        <button type="button" className="nl-phu" onClick={() => onDoi({ ...the, dong: [...the.dong, dongTrong('')] })}>
          Thêm món
        </button>
        {tienSo !== undefined && conLai !== 0 && (
          <span className="the-lech">
            Sổ {hienTien(tienSo)} · {conLai > 0 ? 'còn thiếu' : 'đang dư'} {hienTien(Math.abs(conLai))}
          </span>
        )}
        <button type="button" className="nl-phu" onClick={() => onDoi({ ...the, khongPhan: true })}>
          Lưu không phân dịch vụ
        </button>
      </div>
    </div>
  )
}
