import { OTien } from './o-tien.tsx'
import { useContext, useState } from 'react'
import type { DichVu } from '../core/bang-gia.ts'
import { goiYTienTuKg } from '../core/dong-nhan-do.ts'
import { goiYDichVu } from '../core/goi-y-nhan-do.ts'
import { useNguongChenh } from './bang-gia-dung.ts'
import { NutDong } from './co-ban.tsx'
import { MucDungDichVu } from './dung-muc-dung.ts'
import { giuTrongCuaSo } from './dung-co-ban.ts'
import { hienTien } from './dinh-dang.ts'
import { docKg, docSo, doiDong, dongMoi, tinhFormTien, type DongNhan, type DongTien, type FormTien } from './form-tien.ts'
import './chon-dich-vu.css'

const moTaGia = (d: DichVu) => `${hienTien(d.donGia)}${d.kieu === 'kg' ? '/kg' : ''}`

/** Gõ từ khóa để gợi ý, chỉ chọn được dịch vụ có trong Bảng giá. */
export function OTimDichVu(props: { bangGia: DichVu[]; nhan: string; onChon: (d: DichVu) => void }) {
  const [tu, setTu] = useState('')
  const [mo, setMo] = useState(false)
  const soDung = useContext(MucDungDichVu)
  const khop = goiYDichVu(props.bangGia, tu, soDung)

  function chon(d: DichVu) {
    props.onChon(d)
    setTu('')
    setMo(false)
  }

  if (props.bangGia.length === 0) return <p className="loi">Chưa có bảng giá dịch vụ. Vào mục Bảng giá để thêm.</p>

  return (
    <div
      className="tim-dv"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setMo(false)
      }}
    >
      <input
        type="search"
        aria-label={props.nhan}
        placeholder={props.nhan}
        value={tu}
        autoComplete="off"
        onFocus={() => setMo(true)}
        onClick={() => setMo(true)}
        onChange={(e) => {
          setTu(e.target.value)
          setMo(true)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && mo) {
            e.preventDefault()
            setMo(false)
          }
          if (e.key !== 'Enter') return
          e.preventDefault()
          if (tu.trim() !== '' && khop[0]) chon(khop[0])
        }}
      />
      {mo && (
        <ul className="tim-dv-ds" aria-label="Dịch vụ trong bảng giá" ref={giuTrongCuaSo}>
          <li className="tim-dv-dong">
            <span className="phu">Dùng nhiều xếp trước</span>
            <NutDong nhan="Đóng danh sách dịch vụ" onDong={() => setMo(false)} />
          </li>
          {khop.map((d) => (
            <li key={d.ma}>
              <button type="button" onClick={() => chon(d)}>
                <span>{d.ten}</span>
                <span className="phu">
                  {moTaGia(d)}
                  {soDung.get(d.ma) ? ` · ${soDung.get(d.ma)} phiếu` : ''}
                </span>
              </button>
            </li>
          ))}
          {khop.length === 0 && <li className="phu">Không có dịch vụ này trong Bảng giá.</li>}
        </ul>
      )}
    </div>
  )
}

/** Lúc nhận đồ: chọn dịch vụ, số chiếc để trống được. */
export function ChonDichVuNhan(props: { bangGia: DichVu[]; dong: DongNhan[]; onDoi: (d: DongNhan[]) => void }) {
  const { dong } = props
  return (
    <div className="chon-dv">
      {dong.map((d, i) => (
        <div className="chon-dv-dong" key={d.dichVu.ma}>
          <span>{d.dichVu.ten}</span>
          <input
            aria-label={`Số chiếc ${d.dichVu.ten}`}
            placeholder="Số chiếc"
            inputMode="numeric"
            value={d.soLuong}
            onChange={(e) => props.onDoi(dong.map((x, j) => (j === i ? { ...x, soLuong: e.target.value } : x)))}
          />
          <button type="button" className="phu-nut" onClick={() => props.onDoi(dong.filter((_, j) => j !== i))}>
            Bỏ
          </button>
        </div>
      ))}
      <OTimDichVu
        bangGia={props.bangGia}
        nhan="Tìm và chọn dịch vụ"
        onChon={(dv) => {
          if (!dong.some((x) => x.dichVu.ma === dv.ma)) props.onDoi([...dong, { dichVu: dv, soLuong: '' }])
        }}
      />
    </div>
  )
}

/** Xác nhận kg hoặc số lượng và thành tiền từng dòng, phụ thu, giảm giá. */
export function BangDongTien(props: { bangGia: DichVu[]; form: FormTien; onDoi: (f: FormTien) => void }) {
  const { form, onDoi } = props
  const [nguong] = useNguongChenh()
  const kq = tinhFormTien(form)

  const doiMot = (i: number, d: DongTien) => onDoi({ ...form, dong: form.dong.map((x, j) => (j === i ? d : x)) })
  const doiPhuThu = (i: number, phan: Partial<FormTien['phuThu'][number]>) =>
    onDoi({ ...form, phuThu: form.phuThu.map((x, j) => (j === i ? { ...x, ...phan } : x)) })

  return (
    <div className="chon-dv">
      {form.dong.map((d, i) => {
        const ten = `${d.dichVu.ten} dòng ${i + 1}`
        const sl = docKg(d.soLuong)
        const theoBang =
          d.dichVu.kieu === 'kg'
            ? goiYTienTuKg(d.dichVu, docKg(d.kg) ?? Number.NaN)
            : sl !== undefined && sl > 0
              ? Math.round(sl * d.dichVu.donGia)
              : undefined
        const tien = docSo(d.tien)
        const lech = theoBang !== undefined && tien !== undefined && Math.abs(tien - theoBang) > nguong
        return (
          <div className="dong-tien" key={d.khoa}>
            <span>{d.dichVu.ten}</span>
            <label>
              {d.dichVu.kieu === 'kg' ? 'Số kg' : 'Số lượng'}
              <input
                aria-label={`${d.dichVu.kieu === 'kg' ? 'Số kg' : 'Số lượng'} ${ten}`}
                inputMode="decimal"
                value={d.dichVu.kieu === 'kg' ? d.kg : d.soLuong}
                onChange={(e) => doiMot(i, doiDong(d, d.dichVu.kieu === 'kg' ? 'kg' : 'soLuong', e.target.value))}
              />
            </label>
            <label>
              Thành tiền (đ)
              <OTien aria-label={`Thành tiền ${ten}`} value={d.tien} onDoi={(v) => doiMot(i, doiDong(d, 'tien', v))} />
            </label>
            <button
              type="button"
              className="phu-nut"
              aria-label={`Bỏ ${ten}`}
              onClick={() => onDoi({ ...form, dong: form.dong.filter((_, j) => j !== i) })}
            >
              Bỏ
            </button>
            {lech && <p className="dong-tien-lech">Theo bảng giá: {hienTien(theoBang)}</p>}
          </div>
        )
      })}
      <OTimDichVu
        bangGia={props.bangGia}
        nhan="Thêm dịch vụ"
        onChon={(dv) => onDoi({ ...form, dong: [...form.dong, dongMoi(dv)] })}
      />

      {form.phuThu.map((p, i) => (
        <div className="phu-thu" key={i}>
          <OTien
            aria-label={`Số tiền phụ thu ${i + 1}`}
            value={p.soTien}
            placeholder="Phụ thu (đ)"
            onDoi={(v) => doiPhuThu(i, { soTien: v })}
          />
          <input
            aria-label={`Ghi chú phụ thu ${i + 1}`}
            value={p.ghiChu}
            placeholder="Ghi chú phụ thu"
            onChange={(e) => doiPhuThu(i, { ghiChu: e.target.value })}
          />
          <button
            type="button"
            className="phu-nut"
            onClick={() => onDoi({ ...form, phuThu: form.phuThu.filter((_, j) => j !== i) })}
          >
            Bỏ
          </button>
        </div>
      ))}

      <div className="giam-gia">
        <button
          type="button"
          className="phu-nut"
          onClick={() => onDoi({ ...form, phuThu: [...form.phuThu, { soTien: '', ghiChu: '' }] })}
        >
          Thêm phụ thu
        </button>
        <select
          aria-label="Loại giảm giá"
          value={form.loaiGiam}
          onChange={(e) => onDoi({ ...form, loaiGiam: e.target.value as FormTien['loaiGiam'] })}
        >
          <option value="">Không giảm giá</option>
          <option value="tien">Giảm theo số tiền</option>
          <option value="phan-tram">Giảm theo phần trăm</option>
        </select>
        {form.loaiGiam && (
          <>
            {form.loaiGiam === 'tien' ? (
              <OTien
                aria-label="Giá trị giảm giá"
                value={form.giaTriGiam}
                placeholder="Số tiền (đ)"
                onDoi={(v) => onDoi({ ...form, giaTriGiam: v })}
              />
            ) : (
              <input
                aria-label="Giá trị giảm giá"
                value={form.giaTriGiam}
                inputMode="decimal"
                placeholder="Phần trăm (%)"
                onChange={(e) => onDoi({ ...form, giaTriGiam: e.target.value })}
              />
            )}
            <input
              aria-label="Lý do giảm giá"
              value={form.lyDoGiam}
              placeholder="Lý do giảm"
              onChange={(e) => onDoi({ ...form, lyDoGiam: e.target.value })}
            />
          </>
        )}
      </div>

      {kq.chiTiet && (
        <div aria-live="polite">
          {kq.canhBao.map((c) => (
            <p key={c} role="alert" className="loi">
              {c}
            </p>
          ))}
          <p>
            <strong>Tổng: {hienTien(kq.tong)}</strong>
          </p>
        </div>
      )}
    </div>
  )
}
